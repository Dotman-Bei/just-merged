import { describe, expect, it } from "vitest";
import { numbersIn, overlap, sameWords, words } from "@jm/merge/words";

const same = (a: string, b: string): boolean => sameWords(words(a), words(b));

describe("comparing two lines", () => {
  it.each([
    ["Theo brings rolls", "Theo brings the rolls"],
    ["Bring a chair", "bring chair"],
    ["The ham: Dana's job", "ham Dana\u2019s job"],
    ["Dinner at 6 pm", "Dinner at 6pm"],
    ["Dinner at 6.", "Dinner at 6"],
    ["Dinner at 6,", "Dinner at 6"],
    ["Bring rolls, plates", "Bring rolls plates"],
  ])("treats %j and %j as the same words", (a, b) => {
    expect(same(a, b)).toBe(true);
  });

  it.each([
    ["Dana drives Marcus to the airport", "Marcus drives Dana to the airport"],
    ["It costs $1.50", "It costs $150"],
    ["Budget: 1,200", "Budget: 1200"],
    ["Doors open at 7:30", "Doors open at 730"],
    ["Pay Theo $50", "Pay Theo 50%"],
    ["Dana brings the ham?", "Dana brings the ham"],
    ["Bring nuts", "Do not bring nuts"],
    ["The ham is ready", "The ham ready"],
    ["Dinner at six", "Dinner at 6"],
    ["Table (6)", "Table 6"],
  ])("treats %j and %j as different", (a, b) => {
    expect(same(a, b)).toBe(false);
  });

  it("scores shared words", () => {
    expect(overlap(words("Dana brings ham"), words("Marcus brings ham"))).toBeCloseTo(2 / 3);
    expect(overlap(words("---"), words("***"))).toBe(0);
  });

  it("finds numbers and times, written either way", () => {
    expect(numbersIn(words("We eat at six on Sunday"))).toEqual(["six", "sunday"]);
    expect(numbersIn(words("Supper starts 7:30"))).toEqual(["7:30"]);
    expect(numbersIn(words("Bring towels"))).toEqual([]);
  });
});
