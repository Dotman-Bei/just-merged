import { describe, expect, it } from "vitest";
import { finishMerge } from "@jm/merge/finish";
import { planMerge } from "@jm/merge/plan";
import { recount } from "@jm/merge/recount";
import { parseText } from "@jm/merge/text";
import type { Choice, Choices, DocLine } from "@jm/merge/types";
import { marry } from "@jm/merge/wedding";

const NAMES = { older: "Plan.docx", newer: "Plan (1).docx" };

describe("finishing a wedding", () => {
  const older = parseText("# Potluck\nDinner at 6:00\nDana brings ham\nNo nuts, please");
  const newer = parseText("# Potluck\nDinner at 7:30\nMarcus brings ham\nLena brings pies");
  const pair = { title: "Potluck", names: NAMES, older, newer };

  it("builds the merged file only from the originals and the answers", () => {
    const wedding = marry(pair, { 1: "newer", 2: "both" });
    if (!wedding.ok) throw new Error(wedding.problem);
    expect(wedding.merged.map((line) => line.text)).toEqual([
      "Potluck",
      "Dinner at 7:30",
      "Dana brings ham",
      "Marcus brings ham",
      "No nuts, please",
      "Lena brings pies",
    ]);
    expect(wedding.certificate.totals).toEqual({
      olderLines: 4,
      newerLines: 4,
      mergedLines: 6,
      shared: 1,
      reworded: 0,
      settled: 2,
      olderOnly: 1,
      newerOnly: 1,
    });
  });

  it("won't go ahead with an unanswered objection or a couple that shouldn't marry", () => {
    expect(marry(pair, { 1: "newer" })).toEqual({ ok: false, problem: "objection 2 has no answer" });
    expect(marry({ ...pair, newer: older }, {})).toEqual({ ok: false, problem: "no wedding: identical" });
  });
});

/** Small seeded generator, so a failure can be repeated. */
function seeded(seed: number): (below: number) => number {
  let state = seed;
  return (below) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % below;
  };
}

const VOCABULARY =
  "dana marcus theo priya brings ham rolls pie dinner at 6 7:30 12 $1.50 $150 code 4471 not van the park nuts noon ? list .".split(
    " ",
  );

describe("the recount", () => {
  it("accounts for every line of 20,000 random couples and catches every tampered copy", () => {
    const pick = seeded(20261230);
    const word = (): string => VOCABULARY[pick(VOCABULARY.length)] ?? "ham";
    const line = (): DocLine => ({
      kind: (["paragraph", "item", "heading"] as const)[pick(3)] ?? "paragraph",
      level: 1,
      text: Array.from({ length: 1 + pick(6) }, word).join(" "),
    });
    let objections = 0;

    for (let run = 0; run < 20_000; run += 1) {
      const older = Array.from({ length: pick(13) }, line);
      const newer: DocLine[] = [];
      for (const original of older) {
        const fate = pick(10);
        if (fate < 5) newer.push({ ...original });
        else if (fate < 7) {
          const parts = original.text.split(" ");
          parts[pick(parts.length)] = word();
          newer.push({ ...original, text: parts.join(" ") });
        } else if (fate < 8) newer.push(line());
      }
      while (pick(3) === 0) newer.splice(pick(newer.length + 1), 0, line());
      if (newer.length > 2 && pick(4) === 0) {
        newer.splice(pick(newer.length), 0, ...newer.splice(pick(newer.length), 1));
      }

      const plan = planMerge(older, newer);
      const choices: Choices = {};
      for (const { id } of plan.objections) {
        choices[id] = (["older", "newer", "both"] as const satisfies Choice[])[pick(3)] ?? "both";
      }
      objections += plan.objections.length;
      const { merged, certificate } = finishMerge(older, newer, plan, choices, "Random", NAMES);
      const honest = recount(older, newer, merged, certificate);
      if (!honest.ok) throw new Error(`run ${run}: ${honest.problem}`);
      if (merged.length === 0) continue;

      const file = merged.map((l) => ({ ...l }));
      const paper = structuredClone(certificate);
      const at = pick(file.length);
      const entry = paper.entries[pick(paper.entries.length)];
      const target = file[at];
      if (!entry || !target) throw new Error("nothing to tamper with");
      switch (pick(6)) {
        case 0:
          file.splice(at, 1);
          break;
        case 1:
          file.splice(at, 0, { kind: "paragraph", level: 0, text: "a line nobody wrote" });
          break;
        case 2:
          target.text += " really";
          break;
        case 3:
          paper.entries.splice(paper.entries.indexOf(entry), 1);
          break;
        case 4:
          if (entry.olderText !== null) entry.olderText += " really";
          else entry.newerText += " really";
          break;
        default:
          paper.totals.shared += 1;
      }
      if (recount(older, newer, file, paper).ok) throw new Error(`run ${run}: tampering went unnoticed`);
    }
    expect(objections).toBeGreaterThan(5_000);
  });
});
