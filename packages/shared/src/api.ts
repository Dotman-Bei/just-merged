import type { Certificate, Choice, FileNames } from "@jm/merge/types";
import type { CeremonyView } from "./ceremony.ts";

export interface Answer {
  objection: number;
  choice: Choice;
}

/** Everything the chapel can send to be filed. There is no field that could carry a visitor's text. */
export interface FileRequest {
  coupleId: string;
  choices: Answer[];
}

export interface Links {
  merged: string;
  certificate: string;
}

export interface Hashes {
  merged: string;
  certificate: string;
}

export interface Filed {
  status: "filed" | "already_on_file";
  number: string;
  filedAt: string;
  links: Links;
  hashes: Hashes;
}

export type RefusedReason = "bad_request" | "unknown_couple" | "bad_choices" | "original_changed" | "called_off";
export type ClerkAnswer = Filed | { status: "refused"; reason: RefusedReason };

/** What the page gets. "unavailable" and "limit" mean the wedding stands but isn't on file. */
export type FileAnswer = ClerkAnswer | { status: "unavailable" } | { status: "limit" } | { status: "mismatch" };

export interface FinishedWedding {
  id: string;
  title: string;
  names: FileNames;
  /** The wedding day, Pacific. */
  date: string;
  settledBy: "agent" | "owner";
  number: string;
  filedAt: string;
  certificate: Certificate;
  links: Links;
  /** The wedding column. Null when no announcement was written. */
  announcement: string | null;
}

export interface WaitingCouple {
  id: string;
  title: string;
  names: FileNames;
  since: string;
  objections: number;
}

export interface TurnedAway {
  id: string;
  title: string;
  date: string;
  reason: string;
}

export interface WeddingList {
  finished: FinishedWedding[];
  waiting: WaitingCouple[];
  turnedAway: TurnedAway[];
  visitorsToday: number;
  folderLink: string;
  asOf: string;
}

/** The public page's copy of the list. "stale" means the registry didn't answer just now. */
export interface PublicList {
  list: WeddingList | null;
  stale: boolean;
}

export interface Heard {
  /** What Deepgram heard, or null when it couldn't be reached. */
  heard: string | null;
  choice: Choice | null;
}

export interface FinishView {
  certificate: Certificate;
  downloads: Links;
}

export interface CoupleCard {
  id: string;
  title: string;
  names: FileNames;
}

export type DriveThruOpening =
  | { status: "open"; view: CeremonyView }
  | { status: "problem"; problem: "empty" | "too_long" };

export interface DriveThruFinish {
  certificate: Certificate;
  mergedText: string;
  certificateText: string;
}
