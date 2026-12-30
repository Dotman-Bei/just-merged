import { createHmac, randomBytes } from "node:crypto";
import { DiskStore } from "./disk.ts";
import { pacificDay } from "./pacific.ts";

interface Day {
  day: string;
  /** Changes every day, so yesterday's visitors can't be matched to today's. */
  key: string;
  used: Record<string, number>;
}

export interface Charge {
  name: string;
  limit: number;
  amount?: number;
}

/** Counters that survive a cold stop and reset at midnight Pacific. */
export class DailyLimits {
  readonly #store: DiskStore<Day>;
  readonly #now: () => Date;

  constructor(path: string, now: () => Date = () => new Date()) {
    this.#store = new DiskStore<Day>(path, () => ({ day: "", key: "", used: {} }));
    this.#now = now;
  }

  #today(value: Day): Day {
    const day = pacificDay(this.#now());
    if (value.day !== day) {
      value.day = day;
      value.key = randomBytes(32).toString("hex");
      value.used = {};
    }
    return value;
  }

  /** Takes every charge, or none if any would go over its limit. */
  take(charges: readonly Charge[]): boolean {
    return this.#store.update((value) => {
      const { used } = this.#today(value);
      const fits = charges.every(({ name, limit, amount = 1 }) => (used[name] ?? 0) + amount <= limit);
      if (fits) for (const { name, amount = 1 } of charges) used[name] = (used[name] ?? 0) + amount;
      return fits;
    });
  }

  used(name: string): number {
    return this.#today(this.#store.read()).used[name] ?? 0;
  }

  /** A scrambled form of a visitor's address that is different every day. */
  visitor(address: string): string {
    const key = this.#store.update((value) => this.#today(value).key);
    return createHmac("sha256", key).update(address).digest("hex").slice(0, 16);
  }
}
