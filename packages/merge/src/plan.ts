import type { BloodTest, DocLine, Entry, MergePlan, Objection } from "./types.ts";
import { numbersIn, overlap, sameWords, words } from "./words.ts";

const SIMILAR = 0.5;
const STAGED = 3;

type PairKind = "shared" | "reworded" | "similar" | "same-spot";

interface Pairing {
  /** For each older line, the newer line it is paired with, or -1. */
  toNewer: number[];
  /** For each newer line, the older line it is paired with, or -1. */
  toOlder: number[];
  /** Keyed by newer line. */
  kind: Map<number, PairKind>;
}

function pairLines(older: readonly DocLine[], newer: readonly DocLine[]): Pairing {
  const n = older.length;
  const m = newer.length;
  const toNewer: number[] = Array.from({ length: n }, () => -1);
  const toOlder: number[] = Array.from({ length: m }, () => -1);
  const kind = new Map<number, PairKind>();
  const link = (i: number, j: number, k: PairKind): void => {
    toNewer[i] = j;
    toOlder[j] = i;
    kind.set(j, k);
  };
  const sameText = (i: number, j: number): boolean => older[i]?.text === newer[j]?.text;

  // 1. Identical lines in order: longest common subsequence.
  const best: number[][] = Array.from({ length: n + 1 }, () =>
    Array.from({ length: m + 1 }, () => 0),
  );
  const at = (i: number, j: number): number => best[i]?.[j] ?? 0;
  for (let i = n - 1; i >= 0; i -= 1) {
    const row = best[i] ?? [];
    for (let j = m - 1; j >= 0; j -= 1) {
      row[j] = sameText(i, j) ? 1 + at(i + 1, j + 1) : Math.max(at(i + 1, j), at(i, j + 1));
    }
  }
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (sameText(i, j)) {
      link(i, j, "shared");
      i += 1;
      j += 1;
    } else if (at(i + 1, j) >= at(i, j + 1)) {
      i += 1;
    } else {
      j += 1;
    }
  }

  // Identical lines that moved.
  for (let i = 0; i < n; i += 1) {
    if (toNewer[i] !== -1) continue;
    const j = toOlder.findIndex((o, k) => o === -1 && sameText(i, k));
    if (j !== -1) link(i, j, "shared");
  }

  // 2 and 3. Lines with the same words first, then the best score, the nearest position, document order.
  const olderWords = older.map((line) => words(line.text));
  const newerWords = newer.map((line) => words(line.text));
  const wordsOf = (all: readonly string[][], i: number): string[] => all[i] ?? [];
  const candidates: { i: number; j: number; same: boolean; score: number; gap: number }[] = [];
  for (let i = 0; i < n; i += 1) {
    if (toNewer[i] !== -1) continue;
    for (let j = 0; j < m; j += 1) {
      if (toOlder[j] !== -1) continue;
      const a = wordsOf(olderWords, i);
      const b = wordsOf(newerWords, j);
      // Two lines with no words at all, such as "---" and "***", count as different lines.
      const score = overlap(a, b);
      if (score >= SIMILAR) candidates.push({ i, j, same: sameWords(a, b), score, gap: Math.abs(i * m - j * n) });
    }
  }
  candidates.sort(
    (x, y) => Number(y.same) - Number(x.same) || y.score - x.score || x.gap - y.gap || x.i - y.i || x.j - y.j,
  );
  for (const { i, j, same } of candidates) {
    if (toNewer[i] !== -1 || toOlder[j] !== -1) continue;
    link(i, j, same ? "reworded" : "similar");
  }

  // 4. Same spot: unpaired lines under the same paired line, both holding a number or time.
  const pairedAbove = (pairs: readonly number[], from: number): number => {
    for (let k = from - 1; k >= 0; k -= 1) if (pairs[k] !== -1) return k;
    return -1;
  };
  const waiting = new Map<number, number[]>();
  for (let i = 0; i < n; i += 1) {
    if (toNewer[i] !== -1 || numbersIn(wordsOf(olderWords, i)).length === 0) continue;
    const above = pairedAbove(toNewer, i);
    const spot = above === -1 ? -1 : (toNewer[above] ?? -1);
    waiting.set(spot, [...(waiting.get(spot) ?? []), i]);
  }
  const spotPairs: [number, number][] = [];
  for (let j = 0; j < m; j += 1) {
    if (toOlder[j] !== -1 || numbersIn(wordsOf(newerWords, j)).length === 0) continue;
    const i = waiting.get(pairedAbove(toOlder, j))?.shift();
    if (i !== undefined) spotPairs.push([i, j]);
  }
  for (const [i, j] of spotPairs) link(i, j, "same-spot");

  return { toNewer, toOlder, kind };
}

function bloodTest(entries: readonly Entry[], olderCount: number, newerCount: number): BloodTest {
  const count = (kind: Entry["kind"]): number => entries.filter((e) => e.kind === kind).length;
  const alike = count("shared") + count("reworded");
  const total = olderCount + newerCount;
  const percent = total === 0 ? 0 : Math.floor((200 * alike) / total);
  const objections = count("objection");
  const olderOnly = count("older-only");
  const newerOnly = count("newer-only");
  if (olderCount === 0 || newerCount === 0) return { verdict: "unrelated", keep: null, percent };
  if (objections === 0 && olderOnly === 0 && newerOnly === 0) {
    return { verdict: "identical", keep: null, percent };
  }
  if (3 * (alike + objections) < Math.min(olderCount, newerCount)) {
    return { verdict: "unrelated", keep: null, percent };
  }
  if (objections === 0 && olderOnly === 0) return { verdict: "contains", keep: "newer", percent };
  if (objections === 0 && newerOnly === 0) return { verdict: "contains", keep: "older", percent };
  return { verdict: "related", keep: null, percent };
}

/** Sorts every line of both files into a group. Nothing here writes a line or decides an objection. */
export function planMerge(older: readonly DocLine[], newer: readonly DocLine[]): MergePlan {
  const { toNewer, toOlder, kind } = pairLines(older, newer);
  const entries: Entry[] = [];
  const objections: Objection[] = [];

  // The newer file's order. Older-only lines follow the paired line they used to follow.
  const followers = new Map<number, number[]>();
  let anchor = -1;
  for (let i = 0; i < older.length; i += 1) {
    const j = toNewer[i] ?? -1;
    if (j !== -1) anchor = j;
    else followers.set(anchor, [...(followers.get(anchor) ?? []), i]);
  }
  const placeFollowers = (j: number): void => {
    for (const i of followers.get(j) ?? []) {
      entries.push({ kind: "older-only", older: i, newer: null, objection: null });
    }
  };

  placeFollowers(-1);
  for (let j = 0; j < newer.length; j += 1) {
    const i = toOlder[j] ?? -1;
    const pair = kind.get(j);
    if (i === -1 || pair === undefined) {
      entries.push({ kind: "newer-only", older: null, newer: j, objection: null });
    } else if (pair === "shared" || pair === "reworded") {
      entries.push({ kind: pair, older: i, newer: j, objection: null });
    } else {
      const id = objections.length + 1;
      const olderText = older[i]?.text ?? "";
      const newerText = newer[j]?.text ?? "";
      const a = numbersIn(words(olderText)).sort();
      const b = numbersIn(words(newerText)).sort();
      objections.push({
        id,
        olderText,
        newerText,
        reason: pair,
        numbersDiffer: !sameWords(a, b),
        staged: false,
      });
      entries.push({ kind: "objection", older: i, newer: j, objection: id });
    }
    placeFollowers(j);
  }

  objections.sort((x, y) => Number(y.numbersDiffer) - Number(x.numbersDiffer) || x.id - y.id);
  objections.forEach((objection, k) => {
    objection.staged = k < STAGED;
  });
  return { bloodTest: bloodTest(entries, older.length, newer.length), entries, objections };
}
