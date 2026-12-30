import { describe, expect, it } from "vitest";
import type { Objection } from "@jm/merge/types";
import { choicesFor, clipType, hearAnswer, readAnswers, readBody } from "@jm/shared/answers";
import { changeFacts } from "@jm/shared/facts";

const objection = (id: number): Objection => ({
  id,
  olderText: "Dinner is at 6:00 pm",
  newerText: "Dinner is at 7:30 pm",
  reason: "similar",
  numbersDiffer: true,
  staged: true,
});

describe("reading answers from the network", () => {
  it("takes known fields and choices only", () => {
    expect(readAnswers([{ objection: 1, choice: "both" }])).toEqual([{ objection: 1, choice: "both" }]);
    for (const bad of [
      null,
      "newer",
      {},
      [{ objection: 1 }],
      [{ objection: 1, choice: "seven thirty" }],
      [{ objection: "1", choice: "newer" }],
      [{ objection: 1.5, choice: "newer" }],
      [{ objection: 1, choice: "newer", note: "hello Box" }],
    ]) {
      expect(readAnswers(bad), JSON.stringify(bad)).toBeNull();
    }
    expect(readBody({ coupleId: "a", choices: [] }, ["coupleId", "choices"])).not.toBeNull();
    expect(readBody({ coupleId: "a", choices: [], extra: 1 }, ["coupleId", "choices"])).toBeNull();
  });

  it("needs exactly one answer for each objection", () => {
    const objections = [objection(1), objection(2)];
    const answer = (id: number) => ({ objection: id, choice: "newer" as const });
    expect(choicesFor(objections, [answer(2), answer(1)])).toEqual({ 1: "newer", 2: "newer" });
    expect(choicesFor(objections, [answer(1)])).toBeNull();
    expect(choicesFor(objections, [answer(1), answer(1)])).toBeNull();
    expect(choicesFor(objections, [answer(1), answer(3)])).toBeNull();
  });
});

describe("hearing an answer", () => {
  it("matches speech, and gives way to tapping when Deepgram is down", async () => {
    const clip = new Uint8Array([1]);
    expect(await hearAnswer({ listen: async () => "seven thirty" }, clip, "audio/webm", objection(1))).toEqual({
      heard: "seven thirty",
      choice: "newer",
    });
    const down = { listen: () => Promise.reject(new Error("down")) };
    expect(await hearAnswer(down, clip, "audio/webm", objection(1))).toEqual({ heard: null, choice: null });
  });

  it("takes the formats browsers record", () => {
    expect(clipType("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(clipType("text/html")).toBeNull();
    expect(clipType(undefined)).toBeNull();
  });
});

describe("facts", () => {
  it("says when each file was changed", () => {
    expect(
      changeFacts({ older: "Potluck FINAL.docx", newer: "Potluck FINAL (1).docx" }, "2026-12-12T18:04:00-08:00", "2026-12-14T23:51:00-08:00"),
    ).toEqual([
      "Potluck FINAL was last changed on Dec 12 at 6:04 PM.",
      "Potluck FINAL (1) was last changed on Dec 14 at 11:51 PM.",
    ]);
  });
});
