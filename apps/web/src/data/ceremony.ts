import type { Choice, Objection } from "@jm/merge/types";
import type { Answer, FileAnswer, FinishView, Heard } from "@jm/shared/api";
import type { CeremonyView, DotLine, DotScript } from "@jm/shared/ceremony";

export type Step = "blood-test" | "vows" | "objections" | "tap-list" | "pronounced" | "refused";

export interface CeremonyState {
  view: CeremonyView;
  step: Step;
  /** Position among the staged objections. */
  current: number;
  answers: Record<number, Choice>;
  /** The last recording for the current objection. */
  hearing: "idle" | "working" | Heard;
  finish: "idle" | "working" | "called-off" | "failed" | FinishView;
  filing: "idle" | "working" | FileAnswer;
}

export type CeremonyAction =
  | { type: "next" }
  | { type: "answer"; objection: number; choice: Choice }
  | { type: "revisit"; objection: number }
  | { type: "listening" }
  | { type: "heard"; objection: number; heard: Heard }
  | { type: "script"; script: DotScript }
  | { type: "finishing" }
  | { type: "finished"; finish: FinishView | "called-off" | "failed" }
  | { type: "filing" }
  | { type: "filed"; filing: FileAnswer };

export const staged = (state: CeremonyState): Objection[] => state.view.objections.filter((o) => o.staged);
export const tapList = (state: CeremonyState): Objection[] => state.view.objections.filter((o) => !o.staged);

export const currentObjection = (state: CeremonyState): Objection | null =>
  state.step === "objections" ? (staged(state)[state.current] ?? null) : null;

export const unanswered = (state: CeremonyState): Objection[] => state.view.objections.filter((o) => !state.answers[o.id]);

export const answersOf = (state: CeremonyState): Answer[] =>
  state.view.objections.flatMap(({ id }) => {
    const choice = state.answers[id];
    return choice ? [{ objection: id, choice }] : [];
  });

/** Dot's line for this moment. After an answer it is her reply. */
export function lineFor(state: CeremonyState): (DotLine & { slot: string }) | null {
  const objection = currentObjection(state);
  const answer = objection && state.answers[objection.id];
  const slot =
    state.step === "refused"
      ? "refusal"
      : objection
        ? answer
          ? `reply-${objection.id}-${answer}`
          : `objection-${objection.id}`
        : state.step;
  const line = state.view.script.lines[slot];
  return line ? { ...line, slot } : null;
}

export const begin = (view: CeremonyView): CeremonyState => ({
  view,
  step: "blood-test",
  current: 0,
  answers: {},
  hearing: "idle",
  finish: "idle",
  filing: "idle",
});

function after(state: CeremonyState): CeremonyState {
  const move = (step: Step, current = 0): CeremonyState => ({ ...state, step, current, hearing: "idle" });
  const afterStaged = (): CeremonyState => move(tapList(state).length > 0 ? "tap-list" : "pronounced");
  switch (state.step) {
    case "blood-test":
      return move(state.view.bloodTest.verdict === "related" ? "vows" : "refused");
    case "vows":
      return staged(state).length > 0 ? move("objections") : move("pronounced");
    case "objections": {
      const objection = currentObjection(state);
      // An objection can't be skipped without an answer.
      if (objection && !state.answers[objection.id]) return state;
      return state.current + 1 < staged(state).length ? move("objections", state.current + 1) : afterStaged();
    }
    case "tap-list":
      return unanswered(state).length === 0 ? move("pronounced") : state;
    case "pronounced":
    case "refused":
      return state;
  }
}

/** Answers are final once the wedding is being pronounced. A failed try can be changed. */
const locked = (state: CeremonyState): boolean => state.finish === "working" || typeof state.finish === "object";

const answer = (state: CeremonyState, objection: number, choice: Choice): CeremonyState =>
  locked(state) || !state.view.objections.some((o) => o.id === objection)
    ? state
    : { ...state, answers: { ...state.answers, [objection]: choice }, finish: "idle" };

export function reduce(state: CeremonyState, action: CeremonyAction): CeremonyState {
  switch (action.type) {
    case "next":
      return after(state);
    case "answer":
      return { ...answer(state, action.objection, action.choice), hearing: "idle" };
    case "revisit": {
      if (locked(state)) return state;
      const position = staged(state).findIndex((o) => o.id === action.objection);
      return position === -1
        ? { ...state, step: "tap-list", hearing: "idle" }
        : { ...state, step: "objections", current: position, hearing: "idle" };
    }
    case "listening":
      return { ...state, hearing: "working" };
    case "heard": {
      // A late answer is ignored when the visitor has left the objection, or has already tapped.
      if (currentObjection(state)?.id !== action.objection || state.hearing === "idle") return state;
      const next = action.heard.choice ? answer(state, action.objection, action.heard.choice) : state;
      return { ...next, hearing: action.heard };
    }
    case "script":
      return { ...state, view: { ...state.view, script: action.script } };
    case "finishing":
      return { ...state, finish: "working" };
    case "finished":
      return { ...state, finish: action.finish };
    case "filing":
      return { ...state, filing: "working" };
    case "filed":
      return { ...state, filing: action.filing };
  }
}
