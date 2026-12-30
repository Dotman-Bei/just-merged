import { numbersIn, words } from "@jm/merge/words";
import type { Choice } from "@jm/merge/types";
import { digitsOf, isSpokenNumber, spokenNumbers } from "./spoken.ts";

export interface TwoLines {
  olderText: string;
  newerText: string;
}

const REFUSALS = new Set(["not", "no", "don't", "isn't", "never", "except", "neither", "nor"]);

/** "the newer one" and "that one" point at a line. They don't say the number 1. */
const POINTING = /\b(the|that|this|which|newer|older|new|old|first|second|last|other|latter|former)\s+one\b/g;

interface Marks {
  words: Set<string>;
  numbers: Set<string>;
}

/** What a line says that the other line does not. */
function marks(line: readonly string[], other: readonly string[]): Marks {
  const own = line.filter((word) => !other.includes(word));
  const numeric = own.filter((word) => /\d/.test(word) || isSpokenNumber(word));
  const numbers = new Set(spokenNumbers(numeric));
  for (const word of numeric) {
    const digits = digitsOf(word);
    if (digits !== "") numbers.add(digits);
    // People say "six" for 6:00.
    const hour = /(\d{1,2}):00/.exec(word)?.[1];
    if (hour) numbers.add(hour);
  }
  return { words: new Set(own.filter((word) => !numeric.includes(word))), numbers };
}

/** One letter off counts as heard in longer words, so "Markus" is Marcus. */
function close(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

const heard = (mark: Marks, said: readonly string[], numbers: readonly string[]): boolean =>
  numbers.some((number) => mark.numbers.has(number)) ||
  said.some((word) => [...mark.words].some((own) => close(word, own)));

/** Matches speech to an answer, or null when it isn't clear. It never guesses. */
export function matchAnswer(transcript: string, lines: TwoLines): Choice | null {
  const said = words(transcript.toLowerCase().replace(POINTING, "$1"));
  const older = words(lines.olderText);
  const newer = words(lines.newerText);
  const inLines = new Set([...older, ...newer]);
  if (said.some((word) => REFUSALS.has(word) && !inLines.has(word))) return null;
  if (said.includes("both") && !inLines.has("both")) return "both";
  const numbers = spokenNumbers(said);
  const fitsOlder = heard(marks(older, newer), said, numbers);
  const fitsNewer = heard(marks(newer, older), said, numbers);
  if (fitsOlder === fitsNewer) return null;
  return fitsOlder ? "older" : "newer";
}

/** True when a sentence says something particular to each of the two lines. */
export function namesBothSides(sentence: string, lines: TwoLines): boolean {
  const said = words(sentence);
  const numbers = spokenNumbers(said);
  const older = words(lines.olderText);
  const newer = words(lines.newerText);
  const says = (mark: Marks): boolean => (mark.words.size === 0 && mark.numbers.size === 0) || heard(mark, said, numbers);
  return says(marks(older, newer)) && says(marks(newer, older));
}

/** The words that decide between two lines, to help Deepgram hear them. */
export function hintsFor(lines: TwoLines): string[] {
  const older = words(lines.olderText);
  const newer = words(lines.newerText);
  const deciding = [...older.filter((w) => !newer.includes(w)), ...newer.filter((w) => !older.includes(w))];
  const plain = deciding.filter((word) => numbersIn([word]).length === 0 && word.length > 2);
  return [...new Set([...plain, "both"])].slice(0, 12);
}
