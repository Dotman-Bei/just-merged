const IGNORED = new Set(["a", "an", "the"]);

const NUMBER_WORDS = new Set(
  (
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen " +
    "sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety " +
    "hundred thousand million dozen half quarter once twice first second third fourth fifth sixth " +
    "seventh eighth ninth tenth noon midnight monday tuesday wednesday thursday friday saturday " +
    "sunday mondays tuesdays wednesdays thursdays fridays saturdays sundays january february march april may june july august september october november december"
  ).split(" "),
);

// Alternative 1: a number together with all punctuation inside it or touching it, so "$1.50",
// "$150", "1,200" and "1200" are four different words. Alternative 2: a word. Alternative 3: a sign
// that carries meaning on its own. All other punctuation is dropped.
const WORD =
  /[^\p{L}\d\s]*\d(?:[^\p{L}\s]*\d)*[^\p{L}\d\s]*|\p{L}+(?:'\p{L}+)*|[?$€£¥₦%+#@&]/gu;

/** The words two lines are compared by. */
export function words(line: string): string[] {
  const text = line
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[.,\s]+$/u, "");
  return (text.match(WORD) ?? []).filter((word) => !IGNORED.has(word));
}

export function sameWords(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((word, i) => word === b[i]);
}

/** Dice score: 0 for nothing in common, 1 for the same words in any order. */
export function overlap(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const left = new Map<string, number>();
  for (const word of a) left.set(word, (left.get(word) ?? 0) + 1);
  let common = 0;
  for (const word of b) {
    const count = left.get(word) ?? 0;
    if (count > 0) {
      common += 1;
      left.set(word, count - 1);
    }
  }
  return (2 * common) / (a.length + b.length);
}

/** The words that are numbers or times: digits, number words, weekdays, months. */
export function numbersIn(line: readonly string[]): string[] {
  return line.filter((word) => /\d/.test(word) || NUMBER_WORDS.has(word));
}
