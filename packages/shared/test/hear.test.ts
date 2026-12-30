import { describe, expect, it } from "vitest";
import { hintsFor, matchAnswer } from "@jm/shared/hear";
import { spokenNumbers } from "@jm/shared/spoken";

const DINNER = { olderText: "Dinner is at 6:00 pm", newerText: "Dinner is at 7:30 pm" };
const HAM = { olderText: "Dana brings the ham", newerText: "Marcus brings the ham" };
const DOOR = { olderText: "Door code: 4471", newerText: "Door code: 4417" };

describe("numbers as people say them", () => {
  it.each([
    ["seven thirty", ["730"]],
    ["7:30 pm", ["730"]],
    ["forty four seventeen", ["4417"]],
    ["four four one seven", ["4417"]],
    ["four thousand four hundred seventeen", ["4417"]],
    ["two hundred and six", ["200", "6"]],
    ["oh nine", ["09"]],
    ["two thousand", ["2000"]],
    ["fourteen people", ["14"]],
    ["six or seven thirty", ["6", "730"]],
  ])("reads %j", (said, expected) => {
    expect(spokenNumbers(said.split(" "))).toEqual(expected);
  });
});

describe("matching an answer", () => {
  it.each([
    ["Seven thirty.", DINNER, "newer"],
    ["7:30", DINNER, "newer"],
    ["Dinner is at six", DINNER, "older"],
    ["six o'clock", DINNER, "older"],
    ["I say Markus", HAM, "newer"],
    ["Dana brings the ham", HAM, "older"],
    ["four four one seven", DOOR, "newer"],
    ["Keep both of them", HAM, "both"],
    ["one pie", { olderText: "Bring 1 pie", newerText: "Bring 2 pies" }, "older"],
    ["fourteen", { olderText: "Headcount: 12", newerText: "Headcount: 14" }, "newer"],
    ["thirty five", { olderText: "Spend $20 at most", newerText: "Spend $35 at most" }, "newer"],
  ] as const)("hears %j", (said, lines, choice) => {
    expect(matchAnswer(said, lines)).toBe(choice);
  });

  it.each([
    ["", DINNER],
    ["the ham", HAM],
    ["Dana or Marcus", HAM],
    ["not six", DINNER],
    ["eight", DINNER],
    ["six seven thirty", DINNER],
    ["the newer one", { olderText: "Bring 1 pie", newerText: "Bring 2 pies" }],
    ["I'll take the second one", { olderText: "Room 1", newerText: "Room 2" }],
  ])("asks again when %j isn't clear", (said, lines) => {
    expect(matchAnswer(said, lines)).toBeNull();
  });

  it("sends Deepgram the deciding words", () => {
    expect(hintsFor(HAM)).toEqual(["dana", "marcus", "both"]);
    expect(hintsFor(DINNER)).toEqual(["both"]);
  });
});
