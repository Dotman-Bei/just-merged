import { describe, expect, it } from "vitest";
import { planMerge } from "@jm/merge/plan";
import { parseText } from "@jm/merge/text";

const plan = (older: string[], newer: string[]) =>
  planMerge(parseText(older.join("\n")), parseText(newer.join("\n")));
const kinds = (older: string[], newer: string[]) => plan(older, newer).entries.map((e) => e.kind);

const POTLUCK = [
  "# Holiday Potluck",
  "Dinner is at 6:00 pm",
  "Headcount: 12",
  "Dana brings the ham",
  "Theo brings rolls",
  "One guest has a nut allergy, so please bring nothing with nuts",
  "Park on the street",
];
const POTLUCK_1 = [
  "# Holiday Potluck",
  "Dinner is at 7:30 pm",
  "Headcount: 14",
  "Marcus brings the ham",
  "Theo brings the rolls",
  "Lena brings pies",
  "Park on the street",
];

describe("sorting lines into groups", () => {
  it("finds every planted conflict and keeps the lines only one file has", () => {
    const result = plan(POTLUCK, POTLUCK_1);
    expect(result.bloodTest.verdict).toBe("related");
    expect(result.objections.map((o) => o.newerText)).toEqual([
      "Dinner is at 7:30 pm",
      "Headcount: 14",
      "Marcus brings the ham",
    ]);
    expect(result.entries.map((e) => e.kind)).toEqual([
      "shared",
      "objection",
      "objection",
      "objection",
      "reworded",
      "older-only",
      "newer-only",
      "shared",
    ]);
  });

  it("keeps a moved line once", () => {
    expect(kinds(["A one", "B two", "C three"], ["C three", "A one", "B two"])).toEqual([
      "shared",
      "shared",
      "shared",
    ]);
  });

  it("pairs a reworded line before one with the same words in another order", () => {
    const older = ["Trip plan", "Dana drives Marcus", "Pack light"];
    const newer = ["Trip plan", "Marcus drives Dana", "Pack light", "Dana drives Marcus."];
    expect(kinds(older, newer)).toEqual(["shared", "newer-only", "shared", "reworded"]);
  });

  it("asks when two lines in the same spot both hold a number, even with few shared words", () => {
    const result = plan(["Plan", "We eat at six", "Bye"], ["Plan", "Supper starts 7:30", "Bye"]);
    expect(result.objections).toHaveLength(1);
    expect(result.objections[0]).toMatchObject({ reason: "same-spot", numbersDiffer: true });
    expect(plan(["Plan", "Water the fern Sundays", "Bye"], ["Plan", "Trash goes out Tuesdays", "Bye"]).objections).toHaveLength(1);
  });

  it("does not ask about unrelated lines without numbers, or in different spots", () => {
    expect(kinds(["Plan", "Bring towels", "Bye"], ["Plan", "Firewood is outside", "Bye"])).not.toContain(
      "objection",
    );
    expect(kinds(["Plan", "We eat at six", "Bye"], ["Plan", "Bye", "Supper starts 7:30"])).not.toContain(
      "objection",
    );
  });

  it("stages three at most, differing numbers first, then document order", () => {
    const older = ["Trip", "Dana drives there", "Meet at 5 pm", "Lena cooks dinner", "Room 12", "Code: 4471"];
    const newer = ["Trip", "Theo drives there", "Meet at 6 pm", "Priya cooks dinner", "Room 14", "Code: 4417"];
    const { objections } = plan(older, newer);
    expect(objections.map((o) => o.id)).toEqual([2, 4, 5, 1, 3]);
    expect(objections.map((o) => o.staged)).toEqual([true, true, true, false, false]);
  });

  it("puts older-only lines after the line they used to follow, in the newer file's order", () => {
    const result = plan(["Start", "Bring towels", "End"], ["End", "Start"]);
    expect(result.entries).toEqual([
      { kind: "shared", older: 2, newer: 0, objection: null },
      { kind: "shared", older: 0, newer: 1, objection: null },
      { kind: "older-only", older: 1, newer: null, objection: null },
    ]);
  });
});

describe("blood test", () => {
  it("refuses identical files, even reordered or lightly reworded", () => {
    expect(plan(POTLUCK, POTLUCK).bloodTest).toEqual({ verdict: "identical", keep: null, percent: 100 });
    expect(plan(["Bring the rolls", "Park here"], ["Park here", "Bring rolls"]).bloodTest.verdict).toBe(
      "identical",
    );
  });

  it("names the file to keep when one contains the other", () => {
    expect(plan(POTLUCK, [...POTLUCK, "Bring a chair"]).bloodTest).toMatchObject({
      verdict: "contains",
      keep: "newer",
    });
    expect(plan([...POTLUCK, "Bring a chair"], POTLUCK).bloodTest).toMatchObject({
      verdict: "contains",
      keep: "older",
    });
  });

  it("refuses files that aren't the same document, and empty ones", () => {
    expect(plan(["Cookies", "Butter", "Sugar", "Flour"], ["Cabin", "Towels", "Firewood", "Keys"]).bloodTest.verdict).toBe(
      "unrelated",
    );
    expect(planMerge([], parseText("Hello")).bloodTest.verdict).toBe("unrelated");
  });

  it("rounds the percentage down", () => {
    expect(plan(POTLUCK, POTLUCK_1).bloodTest.percent).toBe(42);
  });
});
