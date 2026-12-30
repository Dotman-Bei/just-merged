import { planMerge } from "@jm/merge/plan";
import type { BloodTest, FileNames, Objection } from "@jm/merge/types";
import type { Pair } from "@jm/merge/wedding";

/** What the page needs to run a ceremony, without Dot's words. */
export interface Ceremony {
  id: string;
  title: string;
  names: FileNames;
  bloodTest: BloodTest;
  /** What each file has that the other lacks. */
  vows: { older: string[]; newer: string[] };
  /** In the order they are asked. */
  objections: Objection[];
}

export interface DotLine {
  text: string;
  /** A URL or data URL of an MP3, or null when only the caption is available. */
  audio: string | null;
}

export interface DotScript {
  /** "recorded": written and recorded by the agent beforehand. "live": for this wedding. "stock": the fallback. */
  source: "recorded" | "live" | "stock";
  lines: Record<string, DotLine>;
}

export interface CeremonyView extends Ceremony {
  script: DotScript;
}

export function ceremonyFor(id: string, pair: Pair): Ceremony {
  const plan = planMerge(pair.older, pair.newer);
  const only = (kind: "older-only" | "newer-only"): string[] =>
    plan.entries
      .filter((entry) => entry.kind === kind)
      .map((entry) => (kind === "older-only" ? pair.older[entry.older ?? -1] : pair.newer[entry.newer ?? -1])?.text ?? "");
  return {
    id,
    title: pair.title,
    names: pair.names,
    bloodTest: plan.bloodTest,
    vows: { older: only("older-only"), newer: only("newer-only") },
    objections: plan.objections,
  };
}

/** The lines Dot needs for a ceremony, in the order she says them. */
export function slotsFor(ceremony: Ceremony): string[] {
  if (ceremony.bloodTest.verdict !== "related") return ["blood-test", "refusal"];
  return [
    "blood-test",
    "vows",
    ...ceremony.objections
      .filter((objection) => objection.staged)
      .flatMap(({ id }) => [`objection-${id}`, `reply-${id}-older`, `reply-${id}-newer`, `reply-${id}-both`]),
    "pronounced",
  ];
}

/** "Potluck FINAL (1).docx" is said as "Potluck FINAL (1)". */
export const spokenName = (name: string): string => name.replace(/\.docx$/i, "");
