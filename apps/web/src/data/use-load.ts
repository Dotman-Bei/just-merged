import { useCallback, useEffect, useState } from "react";

export type Load<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "failed" };

/** Loads once, and again on reload(). "load" must be stable: a module function or useCallback. */
export function useLoad<T>(load: () => Promise<T>): Load<T> & { reload: () => void } {
  const [state, setState] = useState<Load<T>>({ status: "loading" });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    load().then(
      (data) => current && setState({ status: "ready", data }),
      () => current && setState({ status: "failed" }),
    );
    return () => {
      current = false;
    };
  }, [load, turn]);
  return { ...state, reload: useCallback(() => setTurn((t) => t + 1), []) };
}
