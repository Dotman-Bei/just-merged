const UNITS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

const unit = (word: string): number => (word === "oh" ? 0 : UNITS.indexOf(word));
const ten = (word: string): number => {
  const i = TENS.indexOf(word);
  return i === -1 ? -1 : (i + 2) * 10;
};

export const isSpokenNumber = (word: string): boolean =>
  unit(word) !== -1 || ten(word) !== -1 || word === "hundred" || word === "thousand";

/** "7:30" becomes "730". Only the digits matter when matching speech. */
export const digitsOf = (word: string): string => word.replace(/\D/g, "");

/**
 * The numbers said in a list of words, as digit strings, one per unbroken run: "seven thirty" is
 * "730", "forty four seventeen" and "four four one seven" are "4417", "two hundred" is "200".
 */
export function spokenNumbers(words: readonly string[]): string[] {
  const runs: string[] = [];
  let run = "";
  let thousands = 0;
  let value: number | null = null;
  let open: "ten" | "hundred" | null = null;
  const flush = (): void => {
    if (value !== null || thousands > 0) run += String(thousands + (value ?? 0));
    thousands = 0;
    value = null;
    open = null;
  };
  const start = (next: number): void => {
    if (value !== null) flush();
    value = next;
  };
  for (const word of words) {
    const u = unit(word);
    const t = ten(word);
    if (/\d/.test(word)) {
      flush();
      run += digitsOf(word);
    } else if (word === "thousand") {
      thousands = (value ?? 1) * 1000;
      value = null;
      open = null;
    } else if (word === "hundred") {
      value = (value ?? 1) * 100;
      open = "hundred";
    } else if (u !== -1) {
      const joins = open === "hundred" || (open === "ten" && u > 0 && u < 10);
      if (value !== null && joins) value += u;
      else start(u);
      open = null;
    } else if (t !== -1) {
      if (value !== null && open === "hundred") value += t;
      else start(t);
      open = "ten";
    } else {
      flush();
      if (run !== "") runs.push(run);
      run = "";
    }
  }
  flush();
  if (run !== "") runs.push(run);
  return runs;
}
