import { useCallback, useReducer } from "react";
import type { Choice } from "@jm/merge/types";
import type { CeremonyView, DotScript } from "@jm/shared/ceremony";
import type { CeremonyHost } from "./api.ts";
import { answersOf, begin, type CeremonyState, currentObjection, reduce, unanswered } from "./ceremony.ts";

export interface CeremonyControls {
  state: CeremonyState;
  /** Next step, or skip. Does nothing while an objection has no answer. */
  next(): void;
  /** Tap an answer. */
  choose(objection: number, choice: Choice): void;
  /** Go back and change an answer, until the wedding is pronounced. */
  revisit(objection: number): void;
  /** Send a recording for the current objection. */
  speak(clip: Blob): Promise<void>;
  /** Pronounce, then file if this ceremony files. */
  pronounce(): Promise<void>;
  retryFiling(): Promise<void>;
  setScript(script: DotScript): void;
}

/** Runs one ceremony. Give the component a key with the couple's ID, so a new couple starts afresh. */
export function useCeremony(view: CeremonyView, host: CeremonyHost): CeremonyControls {
  const [state, dispatch] = useReducer(reduce, view, begin);

  const file = useCallback(async (): Promise<void> => {
    if (!host.file) return;
    dispatch({ type: "filing" });
    const filing = await host.file(answersOf(state)).catch(() => ({ status: "unavailable" }) as const);
    dispatch({ type: "filed", filing });
  }, [host, state]);

  const pronounce = useCallback(async (): Promise<void> => {
    if (state.finish === "working" || typeof state.finish === "object" || unanswered(state).length > 0) return;
    dispatch({ type: "finishing" });
    try {
      const finish = await host.finish(answersOf(state));
      dispatch({ type: "finished", finish: finish ?? "called-off" });
      if (finish) await file();
    } catch {
      dispatch({ type: "finished", finish: "failed" });
    }
  }, [host, state, file]);

  const speak = useCallback(
    async (clip: Blob): Promise<void> => {
      const objection = currentObjection(state)?.id;
      if (objection === undefined) return;
      dispatch({ type: "listening" });
      const heard = await host.listen(objection, clip).catch(() => ({ heard: null, choice: null }));
      dispatch({ type: "heard", objection, heard });
    },
    [host, state],
  );

  return {
    state,
    next: useCallback(() => dispatch({ type: "next" }), []),
    choose: useCallback((objection, choice) => dispatch({ type: "answer", objection, choice }), []),
    revisit: useCallback((objection) => dispatch({ type: "revisit", objection }), []),
    speak,
    pronounce,
    retryFiling: file,
    setScript: useCallback((script) => dispatch({ type: "script", script }), []),
  };
}
