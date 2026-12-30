import { type Ceremony, slotsFor, spokenName } from "./ceremony.ts";

const clip = (text: string): string => (text.length <= 70 ? text : `${text.slice(0, 67).trimEnd()}...`);
/** Ends a quoted line with a full stop, unless it already ends a sentence. */
const ended = (text: string): string => (/[.!?…]["'”’)]*$/.test(text) ? text : `${text}.`);
const lines = (count: number): string => (count === 1 ? "1 line" : `${count} lines`);

function stockLine(ceremony: Ceremony, slot: string): string {
  const { bloodTest, names, vows } = ceremony;
  const older = spokenName(names.older);
  const newer = spokenName(names.newer);
  const [step, id, answer] = slot.split("-");
  if (slot === "blood-test") {
    if (bloodTest.verdict === "identical") return "Honey, that's not a couple. That's a mirror.";
    if (bloodTest.verdict === "unrelated") return "These two have never met.";
    if (bloodTest.verdict === "contains") {
      return `${bloodTest.keep === "older" ? older : newer} already has everything the other one has.`;
    }
    return `${bloodTest.percent} percent identical. In this chapel, that's a requirement.`;
  }
  if (slot === "refusal") {
    if (bloodTest.verdict === "identical") return "No wedding today. You can't marry yourself.";
    if (bloodTest.verdict === "unrelated") return "Come back with two versions of the same document.";
    return `No wedding needed. Keep ${bloodTest.keep === "older" ? older : newer}.`;
  }
  if (slot === "vows") {
    return `${older} brings ${lines(vows.older.length)} of its own. ${newer} brings ${lines(vows.newer.length)}.`;
  }
  if (step === "objection") {
    const objection = ceremony.objections.find((o) => o.id === Number(id));
    return `Speak now. The older file says: ${ended(clip(objection?.olderText ?? ""))} The newer one says: ${ended(clip(objection?.newerText ?? ""))}`;
  }
  if (step === "reply") {
    if (answer === "both") return "Both of them? Fine. This chapel has a big couch.";
    return `The witness has spoken. The ${answer} line stays.`;
  }
  return "I now pronounce you one file. You may kiss the printer.";
}

/** Lines that are always true, for when Gemini can't or shouldn't write one. */
export const stockLines = (ceremony: Ceremony): Record<string, string> =>
  Object.fromEntries(slotsFor(ceremony).map((slot) => [slot, stockLine(ceremony, slot)]));
