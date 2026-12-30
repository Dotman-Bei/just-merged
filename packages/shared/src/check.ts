import { words } from "@jm/merge/words";
import { digitsOf, isSpokenNumber, spokenNumbers } from "./spoken.ts";

export const MAX_LINE = 240;

const HOUSE_RULES = new Set(
  (
    "elvis presley god gods jesus christ lord bible scripture church holy sacred priest pope rabbi imam " +
    "allah pray prayer prayers praying amen hallelujah heaven hell devil satan sin sins bless blessed blessing gospel"
  ).split(" "),
);

/** Always fine to say, whatever the files hold. */
const ALWAYS = "i i'm i'll i've i'd reverend dot docx vegas box word one two both".split(" ");

/**
 * A capital inside a sentence marks a name, but a sentence's first word always has one. There, common
 * first names and stage names are refused unless they come from the files. Names that are also
 * ordinary words, such as Will or Rose, are left out.
 */
const FIRST_NAMES = new Set(
  (
    "aaron adam adrian aisha alan albert alex alexander alexis alice alicia allison amanda amber amy ana " +
    "andrea andrew angela anita ann anna anne anthony antonio ashley austin barbara ben benjamin beth " +
    "betty beyonce bob bobby brandon brenda brian britney bruce bryan carl carla carlos caroline " +
    "catherine celine charles charlie charlotte cher chloe chris christian christina christine " +
    "christopher cindy claire connor craig crystal cynthia dan daniel danielle danny dave david deborah " +
    "denise dennis derek diana diane diego dolly donald donna doris dorothy doug douglas dylan ed eddie " +
    "edward elena eli elijah elizabeth ella ellen emily emma eric erica erin ethan eva evan evelyn fatima " +
    "fiona florence fred gabriel gary george gina gloria greg gregory hannah harold harry heather hector " +
    "helen henry howard ian isaac isabel isabella jack jackie jacob jade jake james jamie jan jane janet " +
    "jason jay jeff jeffrey jen jennifer jenny jeremy jerry jesse jessica jill jim jimmy joan joanna joe " +
    "joel john johnny jon jonathan jordan jorge jose joseph josh joshua juan judith judy julia julian " +
    "julie justin kanye karen kate katherine kathleen kathy katie keith kelly ken kevin kim kimberly kyle " +
    "larry laura lauren leah leo leon leonard leslie liam liberace linda lisa liz logan lori louis lucas " +
    "lucy luis luke madonna maria marie marilyn mario martha martin mary mason matt matthew megan melissa " +
    "mia michael michelle miguel mike mohammed molly monica nancy natalie nathan neil nicholas nicole " +
    "noah nora oliver olivia omar oprah oscar pablo pamela patricia patrick paul paula pedro peter phil " +
    "philip phillip rachel ralph raymond rebecca ricardo richard rick ricky rihanna rita robert roger ron " +
    "ronald rosa ross roy russell ruth ryan sally sam samantha samuel sandra sara sarah scott sean sharon " +
    "shawn sheila shirley simon sinatra sofia sophia sophie stacy stanley stephanie stephen steve steven " +
    "susan tammy tanya tara taylor ted teresa terry thomas tiffany tim timothy tina todd tom tommy tony " +
    "tracy travis tyler vanessa veronica victor victoria vincent virginia walter wanda wayne wendy " +
    "william zach zoe"
  ).split(" "),
);

export interface Known {
  /** Everything Dot may quote: the lines of both files, their names, and facts code worked out. */
  texts: readonly string[];
}

export type LineCheck = { ok: true } | { ok: false; why: string };

function knownNumbers(texts: readonly string[]): Set<string> {
  const known = new Set<string>();
  for (const text of texts) {
    const all = words(text);
    for (const number of spokenNumbers(all)) known.add(number);
    for (const word of all) {
      const digits = digitsOf(word);
      if (digits !== "") known.add(digits);
      for (const part of word.match(/\d+/g) ?? []) known.add(part);
      const hour = /(\d{1,2}):00/.exec(word)?.[1];
      if (hour) known.add(hour);
    }
  }
  return known;
}

/** Numbers written in digits, as they are read: "$1.50" is 1.50, never 150. */
const figures = (text: string): string[] => text.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) ?? [];

/** The figures a line may show: those in the files, and digits for numbers the files spell out. */
function knownFigures(texts: readonly string[]): Set<string> {
  const spelled = (text: string): string[] => spokenNumbers(words(text).map((word) => (/\d/.test(word) ? "." : word)));
  return new Set(texts.flatMap((text) => [...figures(text), ...spelled(text)]));
}

/** Every number and name in a line must come from the files or from facts code worked out. */
export function checkLine(line: string, known: Known): LineCheck {
  if (line.trim() === "") return { ok: false, why: "it is empty" };
  if (line.length > MAX_LINE) return { ok: false, why: `it is longer than ${MAX_LINE} characters` };
  const said = words(line);
  const banned = said.find((word) => HOUSE_RULES.has(word.replace(/'s$/, "")));
  if (banned) return { ok: false, why: `it breaks the house rules with "${banned}"` };

  // Every wedding joins two files into one, so those two numbers are always true.
  const numbers = knownNumbers(known.texts).add("1").add("2");
  const shown = knownFigures(known.texts).add("1").add("2");
  const stray = spokenNumbers(said).find((number) => !numbers.has(number)) ?? figures(line).find((figure) => !shown.has(figure));
  if (stray) return { ok: false, why: `it says the number ${stray}, which isn't in the files or facts` };

  const allowed = new Set([...ALWAYS, ...known.texts.flatMap((text) => words(text))]);
  for (const sentence of line.split(/(?<=[.!?:])\s+/u)) {
    const tokens = sentence.match(/\p{L}+(?:['\u2019]\p{L}+)*/gu) ?? [];
    for (const [i, token] of tokens.entries()) {
      if (!/^\p{Lu}/u.test(token)) continue;
      const word = token.toLowerCase().replace(/\u2019/g, "'");
      const plain = word.replace(/'s$/, "");
      if (allowed.has(word) || allowed.has(plain) || isSpokenNumber(word)) continue;
      if (i === 0 && !FIRST_NAMES.has(plain)) continue;
      return { ok: false, why: `it uses "${token}", which looks like a name that isn't in the files` };
    }
  }
  return { ok: true };
}
