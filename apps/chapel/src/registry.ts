import type { ClerkAnswer, FileAnswer, FileRequest, Hashes, PublicList, WeddingList } from "@jm/shared/api";
import { DiskStore } from "@jm/shared/disk";
import { type Gateway, ServiceError } from "@jm/shared/gateway";
import type { DailyLimits } from "@jm/shared/limits";

export interface RegistryLimits {
  /** List refreshes and wake-ups together, a day. */
  wakes: number;
  filingsPerVisitor: number;
  filings: number;
}

const FRESH_MS = 5 * 60_000;

/** The chapel's side of the clerk. It rations calls, because every call can wake the registry. */
export class Registry {
  readonly #clerk: Gateway;
  readonly #limits: DailyLimits;
  readonly #allowed: RegistryLimits;
  readonly #copy: DiskStore<{ list: WeddingList | null; at: number }>;
  readonly #now: () => Date;
  #lastWake = 0;
  #lastTry = -Infinity;
  #refreshing: Promise<PublicList> | null = null;

  constructor(clerk: Gateway, limits: DailyLimits, allowed: RegistryLimits, copyPath: string, now: () => Date) {
    this.#clerk = clerk;
    this.#limits = limits;
    this.#allowed = allowed;
    this.#copy = new DiskStore(copyPath, () => ({ list: null, at: 0 }));
    this.#now = now;
  }

  #mayWake(): boolean {
    return this.#limits.take([{ name: "wakes", limit: this.#allowed.wakes }]);
  }

  /** The wedding list, at most five minutes old when the registry answers, else the last copy. */
  async list(): Promise<PublicList> {
    const copy = this.#copy.read();
    if (copy.list && this.#now().getTime() - copy.at < FRESH_MS) return { list: copy.list, stale: false };
    if (this.#refreshing) return this.#refreshing;
    // A registry that is down is asked again after five minutes, not on every page view.
    const now = this.#now().getTime();
    if (now - this.#lastTry < FRESH_MS) return { list: copy.list, stale: true };
    this.#lastTry = now;
    this.#refreshing = this.#refresh(copy.list).finally(() => {
      this.#refreshing = null;
    });
    return this.#refreshing;
  }

  async #refresh(last: WeddingList | null): Promise<PublicList> {
    if (!this.#mayWake()) return { list: last, stale: true };
    try {
      const list = (await (await this.#clerk.ok("weddings", {}, 60_000)).json()) as WeddingList;
      this.#copy.write({ list, at: this.#now().getTime() });
      return { list, stale: false };
    } catch {
      return { list: last, stale: true };
    }
  }

  /** Called when a lobby ceremony starts, so the registry is up by the time the bells ring. */
  wake(): void {
    const now = this.#now().getTime();
    if (now - this.#lastWake < FRESH_MS || !this.#mayWake()) return;
    this.#lastWake = now;
    void this.#clerk.ok("health", {}, 60_000).catch(() => undefined);
  }

  /** Files a lobby wedding. The stamp counts only if the registry built exactly what the visitor saw. */
  async file(request: FileRequest, seen: Hashes, visitor: string | null): Promise<FileAnswer> {
    const charges = [{ name: "filings", limit: this.#allowed.filings }];
    if (visitor) charges.push({ name: `filings ${visitor}`, limit: this.#allowed.filingsPerVisitor });
    if (!this.#limits.take(charges)) return { status: "limit" };
    try {
      const response = await this.#clerk.send(
        "file",
        { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(request) },
        90_000,
      );
      if (!response.ok && response.status !== 400) throw new ServiceError("clerk", response.status);
      const answer = (await response.json()) as ClerkAnswer;
      if (answer.status === "refused") return answer;
      const same = answer.hashes.merged === seen.merged && answer.hashes.certificate === seen.certificate;
      return same ? answer : { status: "mismatch" };
    } catch {
      return { status: "unavailable" };
    }
  }
}
