import type { Choices, DocLine, FileNames } from "@jm/merge/types";
import type { FinishedWedding, Hashes, WaitingCouple } from "@jm/shared/api";
import { DiskStore } from "@jm/shared/disk";

/** Taken before anything is uploaded, so a filing that stops halfway is repeated with the same stamp. */
export interface Ticket {
  number: string;
  filedAt: string;
}

export interface StoredPair {
  title: string;
  names: FileNames;
  older: DocLine[];
  newer: DocLine[];
  olderModified: string;
  newerModified: string;
}

export interface CoupleRecord {
  /** The booking's Box folder ID. */
  id: string;
  title: string;
  date: string;
  names: FileNames | null;
  status: "filing" | "filed" | "waiting" | "turned-away" | "skipped";
  reason: string | null;
  pair: StoredPair | null;
  choices: Choices | null;
  settledBy: "agent" | "owner";
  ticket: Ticket | null;
  wedding: FinishedWedding | null;
}

export interface VisitorRecord {
  key: string;
  day: string;
  ticket: Ticket;
  mergedId: string | null;
  certificateId: string | null;
  hashes: Hashes;
}

export interface State {
  nextNumber: number;
  couples: Record<string, CoupleRecord>;
  visitors: VisitorRecord[];
}

/** Waiting for the owner, or settled by the owner and not in Box yet, so it can be tried again. */
export const isOpen = (couple: CoupleRecord): boolean =>
  couple.status === "waiting" || (couple.status === "filing" && couple.settledBy === "owner");

export class Records {
  readonly #store: DiskStore<State>;

  constructor(path: string) {
    this.#store = new DiskStore<State>(path, () => ({ nextNumber: 1, couples: {}, visitors: [] }));
  }

  read(): State {
    return this.#store.read();
  }

  update<R>(change: (state: State) => R): R {
    return this.#store.update(change);
  }

  saveCouple(couple: CoupleRecord): void {
    this.update((state) => {
      state.couples[couple.id] = couple;
    });
  }

  couple(id: string): CoupleRecord | null {
    return this.read().couples[id] ?? null;
  }

  takeTicket(filedAt: string): Ticket {
    return this.update((state) => {
      const number = String(state.nextNumber).padStart(4, "0");
      state.nextNumber += 1;
      return { number, filedAt };
    });
  }

  waiting(): CoupleRecord[] {
    return Object.values(this.read().couples)
      .filter(isOpen)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}

export const waitingView = (couple: CoupleRecord, objections: number): WaitingCouple => ({
  id: couple.id,
  title: couple.title,
  names: couple.names ?? { older: "", newer: "" },
  since: couple.date,
  objections,
});
