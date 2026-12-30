import { describe, expect, it } from "vitest";
import { linesOf, LOBBY } from "@jm/content/couples";
import { parseText } from "@jm/merge/text";
import type { Pair } from "@jm/merge/wedding";
import type { FinishView } from "@jm/shared/api";
import { ceremonyFor, type CeremonyView } from "@jm/shared/ceremony";
import { stockScript } from "@jm/shared/dot";
import { answersOf, begin, type CeremonyAction, currentObjection, lineFor, reduce } from "../src/data/ceremony.ts";

const viewOf = (pair: Pair): CeremonyView => {
  const ceremony = ceremonyFor("x", pair);
  return { ...ceremony, script: stockScript(ceremony) };
};
const lobbyView = (id: string): CeremonyView => {
  const couple = LOBBY.find((c) => c.id === id);
  if (!couple) throw new Error(id);
  return viewOf({ title: couple.title, names: { older: couple.olderName, newer: couple.newerName }, ...linesOf(couple) });
};
const run = (view: CeremonyView, ...actions: CeremonyAction[]) => actions.reduce(reduce, begin(view));
const NEXT = { type: "next" } as const;
const choose = (objection: number, choice: "older" | "newer" | "both" = "newer") => ({ type: "answer", objection, choice }) as const;

describe("a ceremony", () => {
  it("goes from blood test to pronounced, holding at each objection until it is answered", () => {
    const view = lobbyView("potluck");
    let state = run(view, NEXT, NEXT);
    expect([state.step, currentObjection(state)?.id, lineFor(state)?.slot]).toEqual(["objections", 1, "objection-1"]);
    state = reduce(state, NEXT);
    expect(currentObjection(state)?.id).toBe(1);
    state = reduce(state, choose(1));
    expect(lineFor(state)?.slot).toBe("reply-1-newer");
    state = [NEXT, choose(2, "both"), NEXT, choose(3, "older"), NEXT].reduce(reduce, state);
    expect([state.step, lineFor(state)?.slot]).toEqual(["pronounced", "pronounced"]);
    expect(answersOf(state)).toEqual([
      { objection: 1, choice: "newer" },
      { objection: 2, choice: "both" },
      { objection: 3, choice: "older" },
    ]);
  });

  it("goes straight to pronounced when nothing conflicts, and to a refusal when there is no wedding", () => {
    const calm = viewOf({
      title: "Soup",
      names: { older: "a", newer: "b" },
      older: parseText("Soup\nBring bowls"),
      newer: parseText("Soup\nSpoons are clean"),
    });
    expect(run(calm, NEXT, NEXT).step).toBe("pronounced");
    const twins = run(lobbyView("mirror"), NEXT);
    expect([twins.step, lineFor(twins)?.slot]).toEqual(["refused", "refusal"]);
  });

  it("puts objections past the third in the tap list", () => {
    const many = viewOf({
      title: "Trip",
      names: { older: "a", newer: "b" },
      older: parseText("Trip\nMeet at 5\nRoom 12\nCode 4471\nBudget 20"),
      newer: parseText("Trip\nMeet at 6\nRoom 14\nCode 4417\nBudget 30"),
    });
    let state = run(many, NEXT, NEXT, choose(1), NEXT, choose(2), NEXT, choose(3), NEXT);
    expect(state.step).toBe("tap-list");
    expect(reduce(state, NEXT).step).toBe("tap-list");
    state = [choose(4), NEXT].reduce(reduce, state);
    expect(state.step).toBe("pronounced");
  });

  it("takes a spoken answer, asks again when it isn't clear, and ignores one that arrives late", () => {
    const asked = run(lobbyView("potluck"), NEXT, NEXT, { type: "listening" });
    expect(asked.hearing).toBe("working");
    const unclear = reduce(asked, { type: "heard", objection: 1, heard: { heard: "mumble", choice: null } });
    expect([unclear.answers, unclear.hearing]).toEqual([{}, { heard: "mumble", choice: null }]);
    const clear = reduce(unclear, { type: "heard", objection: 1, heard: { heard: "seven thirty", choice: "newer" } });
    expect(clear.answers).toEqual({ 1: "newer" });
    const moved = reduce(clear, NEXT);
    expect(reduce(moved, { type: "heard", objection: 1, heard: { heard: "six", choice: "older" } })).toBe(moved);
  });

  it("lets an answer change until the wedding is pronounced, and not after", () => {
    const answered = run(lobbyView("cabin"), NEXT, NEXT, choose(1), NEXT);
    const back = reduce(answered, { type: "revisit", objection: 1 });
    expect(back.step).toBe("objections");
    expect(reduce(back, choose(1, "both")).answers).toEqual({ 1: "both" });
    const finish = { certificate: {}, downloads: { merged: "m", certificate: "c" } } as unknown as FinishView;
    const done = [{ type: "finishing" } as const, { type: "finished", finish } as const].reduce(reduce, answered);
    expect(reduce(done, choose(1, "both")).answers).toEqual({ 1: "newer" });
    expect(reduce(done, { type: "revisit", objection: 1 })).toBe(done);
  });
});
