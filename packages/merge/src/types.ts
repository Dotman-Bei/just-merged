export type LineKind = "heading" | "paragraph" | "item";

export interface DocLine {
  kind: LineKind;
  /** Heading level 1-6, or list depth 1-9. Paragraphs are 0. */
  level: number;
  /** Trimmed, with runs of white space collapsed to one space. */
  text: string;
}

export type Side = "older" | "newer";
export type Choice = Side | "both";
export type EntryKind = "shared" | "reworded" | "objection" | "older-only" | "newer-only";

/** Indexes are 0-based positions in the older and newer files. */
export interface Entry {
  kind: EntryKind;
  older: number | null;
  newer: number | null;
  /** Set only when kind is "objection". 1-based, in document order. */
  objection: number | null;
}

export interface Objection {
  id: number;
  olderText: string;
  newerText: string;
  reason: "similar" | "same-spot";
  numbersDiffer: boolean;
  /** At most three objections are staged in the ceremony. The rest go in the tap list. */
  staged: boolean;
}

export interface BloodTest {
  verdict: "related" | "identical" | "contains" | "unrelated";
  /** Set only when verdict is "contains": the file that already has everything. */
  keep: Side | null;
  /** Shared plus reworded lines as a share of all lines in both files, rounded down. */
  percent: number;
}

export interface MergePlan {
  bloodTest: BloodTest;
  /** In the order of the merged file. */
  entries: Entry[];
  /** In the order they are asked: differing numbers first, then document order. */
  objections: Objection[];
}

export type Choices = Record<number, Choice>;

export interface FileNames {
  older: string;
  newer: string;
}

export interface CertificateEntry {
  kind: EntryKind;
  /** 1-based line numbers, or null when the line is not in that file. */
  olderLine: number | null;
  newerLine: number | null;
  olderText: string | null;
  newerText: string | null;
  kept: string[];
  choice: Choice | null;
}

export interface CertificateTotals {
  olderLines: number;
  newerLines: number;
  mergedLines: number;
  shared: number;
  reworded: number;
  settled: number;
  olderOnly: number;
  newerOnly: number;
}

export interface Certificate {
  title: string;
  names: FileNames;
  entries: CertificateEntry[];
  totals: CertificateTotals;
}

/** Added by the registry when it files. Never part of what the two Sprites compare. */
export interface Stamp {
  number: string;
  filedAt: string;
}
