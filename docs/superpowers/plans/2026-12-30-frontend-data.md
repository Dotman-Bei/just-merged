# Frontend Data Implementation Plan

**Goal:** Give the pages everything but their looks: data, ceremony state, recording, sound and the exact notices.
**Architecture:** Plain functions and hooks with no markup. `useCeremony` runs one ceremony against any `CeremonyHost`; the lobby and the owner's page each have one. Two bare entries prove that data arrives, and Step 1.5 replaces them.
**Tech Stack:** React 19.3.1, React Router 8.5.5, Vite 8.4.6, TypeScript 7.1.2, Vitest 5.1.2, happy-dom 21.0.4, @testing-library/react 16.3.3
**Source spec:** docs/superpowers/specs/2026-12-30-just-merged-design.md

Notes for whoever runs this plan:

- Spec §9. **No layout, colours, fonts or component looks here.** Step 1.5 (`frontend-taste`) decides them and writes the `frontend-ui` plan.
- For Step 1.5: page tasks can depend on Tasks 1 to 3 here, and on `release:2` to run every page locally with real data and no Fly account (`npm run local`). They replace `apps/web/src/public/main.tsx` and `apps/web/src/owner/main.tsx`. Static files go in `apps/web/assets/`.
- The recording notice must be visible beside hold-to-speak wherever that control appears, before the first press.
- Page tasks for the drive-thru must depend on `drive-thru:3` and be separate, so they can be cut with it. `FinishedWedding.announcement` is null whenever there is no wedding column; the Registry page then shows nothing in its place.

`Task N` means a task in this file. `Task merge:4` means Task 4 of the `merge` plan, by its manifest ID. All code below has been run: each task was built in order in an empty folder, and its test failed before the change and passed after it.

---

### Task 1: API clients and ceremony state

**Files:**
- Create: `apps/web/src/data/notices.ts`
- Create: `apps/web/src/data/api.ts`
- Create: `apps/web/src/data/ceremony.ts`
- Test:   `apps/web/test/ceremony.test.ts`

**Depends on:** Task merge:1, Task merge:4, Task merge:5, Task shared:3, Task shared:4
**Effort:** medium
**Provides:** `apps/web/src/data/notices: const RECORDING_NOTICE = "Your recording goes to Deepgram to be turned into text. We don't keep it. You can tap instead."`, `apps/web/src/data/notices: const DRIVE_THRU_NOTICE: string`, `apps/web/src/data/notices: const RECORDED_LABEL = "Recorded earlier"`, `apps/web/src/data/notices: const FICTION_NOTICE = "These files and people are made up."`, `apps/web/src/data/api: const sendJson: (body: unknown) => RequestInit`, `apps/web/src/data/api: const getCeremony: (id: string) => Promise<CeremonyView>`, `apps/web/src/data/api: const getRegistry: () => Promise<PublicList>`, `apps/web/src/data/api: const lobbyHost: (id: string) => CeremonyHost`, `apps/web/src/data/api: call<T>(path: string, init?: RequestInit, accept?: readonly number[]): Promise<T>`, `apps/web/src/data/api: class ApiError extends Error { readonly status: number; constructor(status: number) }`, `apps/web/src/data/api: const getWaiting: () => Promise<OwnerList>`, `apps/web/src/data/api: const getWaitingCeremony: (id: string) => Promise<CeremonyView>`, `apps/web/src/data/api: ownerHost(id: string): CeremonyHost`, `apps/web/src/data/api: const getCouples: () => Promise<CoupleCard[]>`, `apps/web/src/data/api: interface CeremonyHost { listen(objection: number, clip: Blob): Promise<Heard>; finish(answers: Answer[]): Promise<FinishView | null>; file: ((answers: Answer[]) => Promise<FileAnswer>) | null }`, `apps/web/src/data/api: interface OwnerList { waiting: WaitingCouple[]; settled: FinishedWedding[] }`, `apps/web/src/data/api: const listenAsOwner: (id: string, objection: number, clip: Blob) => Promise<Heard>`, `apps/web/src/data/api: const settle: (id: string, choices: Answer[]) => Promise<Settled>`, `apps/web/src/data/ceremony: interface CeremonyState { view: CeremonyView; step: Step; current: number; answers: Record<number, Choice>; hearing: "idle" | "working" | Heard; finish: "idle" | "working" | "called-off" | "failed" | FinishView; filing: "idle" | "working" | FileAnswer }`, `apps/web/src/data/ceremony: type Step = "blood-test" | "vows" | "objections" | "tap-list" | "pronounced" | "refused"`, `apps/web/src/data/ceremony: const staged: (state: CeremonyState) => Objection[]`, `apps/web/src/data/ceremony: const answersOf: (state: CeremonyState) => Answer[]`, `apps/web/src/data/ceremony: lineFor(state: CeremonyState): (DotLine & { slot: string }) | null`, `apps/web/src/data/ceremony: type CeremonyAction = { type: "next" } | { type: "answer"; objection: number; choice: Choice } | { type: "revisit"; objection: number } | { type: "listening" } | { type: "heard"; objection: number; heard: Heard } | { type: "script"; script: DotScript } | { type: "finishing" } | { type: "finished"; finish: FinishView | "called-off" | "failed" } | { type: "filing" } | { type: "filed"; filing: FileAnswer }`, `apps/web/src/data/ceremony: reduce(state: CeremonyState, action: CeremonyAction): CeremonyState`, `apps/web/src/data/ceremony: const unanswered: (state: CeremonyState) => Objection[]`, `apps/web/src/data/ceremony: const begin: (view: CeremonyView) => CeremonyState`, `apps/web/src/data/ceremony: const tapList: (state: CeremonyState) => Objection[]`, `apps/web/src/data/ceremony: const currentObjection: (state: CeremonyState) => Objection | null`
**Requires:** `@jm/content/couples: const LOBBY: readonly CoupleContent[]`, `@jm/content/couples: const linesOf: (couple: CoupleContent) => CoupleLines`, `@jm/merge/text: parseText(input: string): DocLine[]`, `@jm/merge/types: type Choice = Side | "both"`, `@jm/merge/types: interface Objection { id: number; olderText: string; newerText: string; reason: "similar" | "same-spot"; numbersDiffer: boolean; staged: boolean }`, `@jm/merge/wedding: interface Pair { title: string; names: FileNames; older: DocLine[]; newer: DocLine[] }`, `@jm/shared/api: interface Answer { objection: number; choice: Choice }`, `@jm/shared/api: interface CoupleCard { id: string; title: string; names: FileNames }`, `@jm/shared/api: type FileAnswer = ClerkAnswer | { status: "unavailable" } | { status: "limit" } | { status: "mismatch" }`, `@jm/shared/api: interface FinishView { certificate: Certificate; downloads: Links }`, `@jm/shared/api: interface FinishedWedding { id: string; title: string; names: FileNames; date: string; settledBy: "agent" | "owner"; number: string; filedAt: string; certificate: Certificate; links: Links; announcement: string | null }`, `@jm/shared/api: interface Heard { heard: string | null; choice: Choice | null }`, `@jm/shared/api: interface PublicList { list: WeddingList | null; stale: boolean }`, `@jm/shared/api: interface WaitingCouple { id: string; title: string; names: FileNames; since: string; objections: number }`, `@jm/shared/ceremony: interface CeremonyView extends Ceremony { script: DotScript }`, `@jm/shared/ceremony: interface DotLine { text: string; audio: string | null }`, `@jm/shared/ceremony: interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }`, `@jm/shared/ceremony: ceremonyFor(id: string, pair: Pair): Ceremony`, `@jm/shared/dot: const stockScript: (ceremony: Ceremony) => DotScript`

The ceremony is a plain reducer, so every state in spec §9.3 can be reached in a test.

From earlier tasks, exactly as they are:

```ts
// @jm/content/couples
const LOBBY: readonly CoupleContent[]
const linesOf: (couple: CoupleContent) => CoupleLines
// @jm/merge/text
parseText(input: string): DocLine[]
// @jm/merge/types
type Choice = Side | "both"
interface Objection { id: number; olderText: string; newerText: string; reason: "similar" | "same-spot"; numbersDiffer: boolean; staged: boolean }
// @jm/merge/wedding
interface Pair { title: string; names: FileNames; older: DocLine[]; newer: DocLine[] }
// @jm/shared/api
interface Answer { objection: number; choice: Choice }
interface CoupleCard { id: string; title: string; names: FileNames }
type FileAnswer = ClerkAnswer | { status: "unavailable" } | { status: "limit" } | { status: "mismatch" }
interface FinishView { certificate: Certificate; downloads: Links }
interface FinishedWedding { id: string; title: string; names: FileNames; date: string; settledBy: "agent" | "owner"; number: string; filedAt: string; certificate: Certificate; links: Links; announcement: string | null }
interface Heard { heard: string | null; choice: Choice | null }
interface PublicList { list: WeddingList | null; stale: boolean }
interface WaitingCouple { id: string; title: string; names: FileNames; since: string; objections: number }
// @jm/shared/ceremony
interface CeremonyView extends Ceremony { script: DotScript }
interface DotLine { text: string; audio: string | null }
interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }
ceremonyFor(id: string, pair: Pair): Ceremony
// @jm/shared/dot
const stockScript: (ceremony: Ceremony) => DotScript
```

- [ ] **Step 1: Write the failing test**

`apps/web/test/ceremony.test.ts`:

```ts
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
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/ceremony.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `apps/web/src/data/notices.ts`**

```ts
/** Wording from the spec, section 9.4. Pages show these as they are. */
export const RECORDING_NOTICE =
  "Your recording goes to Deepgram to be turned into text. We don't keep it. You can tap instead.";

export const DRIVE_THRU_NOTICE =
  "Your text goes to Google's Gemini on its free tier, and Google may use it to improve its products. " +
  "We don't keep it. Please don't paste anything private.";

export const FICTION_NOTICE = "These files and people are made up.";

export const RECORDED_LABEL = "Recorded earlier";
```

- [ ] **Step 4: Write `apps/web/src/data/api.ts`**

```ts
import type { Answer, CoupleCard, FileAnswer, FinishedWedding, FinishView, Heard, PublicList, WaitingCouple } from "@jm/shared/api";
import type { CeremonyView } from "@jm/shared/ceremony";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`request failed with ${status}`);
    this.status = status;
  }
}

/** Returns the body of any answer in "accept" as well as every 2xx. Everything else throws. */
export async function call<T>(path: string, init: RequestInit = {}, accept: readonly number[] = []): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new ApiError(0);
  }
  if (!response.ok && !accept.includes(response.status)) throw new ApiError(response.status);
  return (await response.json()) as T;
}

export const sendJson = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

const sendClip = (clip: Blob): RequestInit => ({ method: "POST", headers: { "content-type": clip.type }, body: clip });
const at = (id: string): string => encodeURIComponent(id);

/** What a ceremony needs from a server. The lobby, the owner page and the drive-thru each have one. */
export interface CeremonyHost {
  listen(objection: number, clip: Blob): Promise<Heard>;
  /** Null when the wedding is called off. */
  finish(answers: Answer[]): Promise<FinishView | null>;
  /** Null when this ceremony doesn't file anything. */
  file: ((answers: Answer[]) => Promise<FileAnswer>) | null;
}

export const getCouples = (): Promise<CoupleCard[]> => call("/api/couples");
export const getRegistry = (): Promise<PublicList> => call("/api/registry");
export const getCeremony = (id: string): Promise<CeremonyView> => call(`/api/couples/${at(id)}`);

export const lobbyHost = (id: string): CeremonyHost => ({
  listen: (objection, clip) => call(`/api/answer?couple=${at(id)}&objection=${objection}`, sendClip(clip)),
  finish: async (choices) => {
    const view = await call<FinishView | { error: string }>("/api/finish", sendJson({ coupleId: id, choices }), [400]);
    return "error" in view ? null : view;
  },
  file: (choices) => call("/api/file", sendJson({ coupleId: id, choices }), [400]),
});

export interface OwnerList {
  waiting: WaitingCouple[];
  settled: FinishedWedding[];
}

type Settled =
  | { status: "filed"; wedding: FinishedWedding }
  | { status: "refused"; reason: string }
  | { status: "unavailable" };

export const getWaiting = (): Promise<OwnerList> => call("/api/waiting");
export const getWaitingCeremony = (id: string): Promise<CeremonyView> => call(`/api/waiting/${at(id)}`);

/** On the owner page, pronouncing is filing: one request does both. */
export const settle = (id: string, choices: Answer[]): Promise<Settled> =>
  call(`/api/waiting/${at(id)}/settle`, sendJson({ choices }), [400, 503]);

export const listenAsOwner = (id: string, objection: number, clip: Blob): Promise<Heard> =>
  call(`/api/answer?couple=${at(id)}&objection=${objection}`, sendClip(clip));

export function ownerHost(id: string): CeremonyHost {
  let wedding: FinishedWedding | null = null;
  return {
    listen: (objection, clip) => listenAsOwner(id, objection, clip),
    finish: async (choices) => {
      const answer = await settle(id, choices);
      if (answer.status === "unavailable") throw new ApiError(503);
      if (answer.status === "refused") return null;
      wedding = answer.wedding;
      return { certificate: wedding.certificate, downloads: wedding.links };
    },
    file: async () => {
      if (!wedding) return { status: "unavailable" };
      const { number, filedAt, links } = wedding;
      return { status: "filed", number, filedAt, links, hashes: { merged: "", certificate: "" } };
    },
  };
}
```

- [ ] **Step 5: Write `apps/web/src/data/ceremony.ts`**

```ts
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
```

- [ ] **Step 6: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/ceremony.test.ts`
Expected: PASS

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): add API clients and the ceremony's state`


### Task 2: Hooks, recorder and sound

**Files:**
- Create: `apps/web/src/data/use-ceremony.ts`
- Create: `apps/web/src/data/use-load.ts`
- Create: `apps/web/src/data/use-recorder.ts`
- Create: `apps/web/src/data/sound.ts`
- Test:   `apps/web/test/hooks.test.tsx`

**Depends on:** Task merge:1, Task merge:5, Task shared:3, Task shared:4, Task 1
**Effort:** medium
**Provides:** `apps/web/src/data/use-ceremony: useCeremony(view: CeremonyView, host: CeremonyHost): CeremonyControls`, `apps/web/src/data/use-ceremony: interface CeremonyControls { state: CeremonyState; next(): void; choose(objection: number, choice: Choice): void; revisit(objection: number): void; speak(clip: Blob): Promise<void>; pronounce(): Promise<void>; retryFiling(): Promise<void>; setScript(script: DotScript): void }`, `apps/web/src/data/use-load: type Load<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "failed" }`, `apps/web/src/data/use-load: useLoad<T>(load: () => Promise<T>): Load<T> & { reload: () => void }`, `apps/web/src/data/use-recorder: interface Recorder { status: RecorderStatus; press(): void; release(): void }`, `apps/web/src/data/use-recorder: const MAX_RECORDING_MS = 6000`, `apps/web/src/data/use-recorder: type RecorderStatus = "ready" | "recording" | "blocked"`, `apps/web/src/data/use-recorder: useRecorder(onClip: (clip: Blob) => void): Recorder`, `apps/web/src/data/sound: interface ChapelSound { startOrgan(): void; stopOrgan(): void; ringBells(): void; say(url: string): Promise<void>; hush(): void; setMuted(muted: boolean): void }`, `apps/web/src/data/sound: createSound(context?: AudioContext): ChapelSound`
**Requires:** `apps/web/src/data/api: interface CeremonyHost { listen(objection: number, clip: Blob): Promise<Heard>; finish(answers: Answer[]): Promise<FinishView | null>; file: ((answers: Answer[]) => Promise<FileAnswer>) | null }`, `apps/web/src/data/api: const lobbyHost: (id: string) => CeremonyHost`, `apps/web/src/data/api: ownerHost(id: string): CeremonyHost`, `apps/web/src/data/ceremony: interface CeremonyState { view: CeremonyView; step: Step; current: number; answers: Record<number, Choice>; hearing: "idle" | "working" | Heard; finish: "idle" | "working" | "called-off" | "failed" | FinishView; filing: "idle" | "working" | FileAnswer }`, `apps/web/src/data/ceremony: const answersOf: (state: CeremonyState) => Answer[]`, `apps/web/src/data/ceremony: const begin: (view: CeremonyView) => CeremonyState`, `apps/web/src/data/ceremony: const currentObjection: (state: CeremonyState) => Objection | null`, `apps/web/src/data/ceremony: reduce(state: CeremonyState, action: CeremonyAction): CeremonyState`, `apps/web/src/data/ceremony: const unanswered: (state: CeremonyState) => Objection[]`, `@jm/content/couples: const LOBBY: readonly CoupleContent[]`, `@jm/content/couples: const linesOf: (couple: CoupleContent) => CoupleLines`, `@jm/merge/types: type Choice = Side | "both"`, `@jm/shared/api: type FileAnswer = ClerkAnswer | { status: "unavailable" } | { status: "limit" } | { status: "mismatch" }`, `@jm/shared/api: interface FinishView { certificate: Certificate; downloads: Links }`, `@jm/shared/ceremony: interface CeremonyView extends Ceremony { script: DotScript }`, `@jm/shared/ceremony: interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }`, `@jm/shared/ceremony: ceremonyFor(id: string, pair: Pair): Ceremony`, `@jm/shared/dot: const stockScript: (ceremony: Ceremony) => DotScript`

The organ and bells are made in the browser, so there are no sound files. Recording stops after six seconds and always frees the microphone.

From earlier tasks, exactly as they are:

```ts
// apps/web/src/data/api
interface CeremonyHost { listen(objection: number, clip: Blob): Promise<Heard>; finish(answers: Answer[]): Promise<FinishView | null>; file: ((answers: Answer[]) => Promise<FileAnswer>) | null }
const lobbyHost: (id: string) => CeremonyHost
ownerHost(id: string): CeremonyHost
// apps/web/src/data/ceremony
interface CeremonyState { view: CeremonyView; step: Step; current: number; answers: Record<number, Choice>; hearing: "idle" | "working" | Heard; finish: "idle" | "working" | "called-off" | "failed" | FinishView; filing: "idle" | "working" | FileAnswer }
const answersOf: (state: CeremonyState) => Answer[]
const begin: (view: CeremonyView) => CeremonyState
const currentObjection: (state: CeremonyState) => Objection | null
reduce(state: CeremonyState, action: CeremonyAction): CeremonyState
const unanswered: (state: CeremonyState) => Objection[]
// @jm/content/couples
const LOBBY: readonly CoupleContent[]
const linesOf: (couple: CoupleContent) => CoupleLines
// @jm/merge/types
type Choice = Side | "both"
// @jm/shared/api
type FileAnswer = ClerkAnswer | { status: "unavailable" } | { status: "limit" } | { status: "mismatch" }
interface FinishView { certificate: Certificate; downloads: Links }
// @jm/shared/ceremony
interface CeremonyView extends Ceremony { script: DotScript }
interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }
ceremonyFor(id: string, pair: Pair): Ceremony
// @jm/shared/dot
const stockScript: (ceremony: Ceremony) => DotScript
```

- [ ] **Step 1: Write the failing test**

`apps/web/test/hooks.test.tsx`:

```tsx
// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { linesOf, LOBBY } from "@jm/content/couples";
import type { FileAnswer, FinishView } from "@jm/shared/api";
import { ceremonyFor, type CeremonyView } from "@jm/shared/ceremony";
import { stockScript } from "@jm/shared/dot";
import { type CeremonyHost, lobbyHost, ownerHost } from "../src/data/api.ts";
import { createSound } from "../src/data/sound.ts";
import { useCeremony } from "../src/data/use-ceremony.ts";
import { useLoad } from "../src/data/use-load.ts";
import { useRecorder } from "../src/data/use-recorder.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const cabin = LOBBY.find((c) => c.id === "cabin");
if (!cabin) throw new Error("no cabin");
const ceremony = ceremonyFor("cabin", { title: cabin.title, names: { older: cabin.olderName, newer: cabin.newerName }, ...linesOf(cabin) });
const view: CeremonyView = { ...ceremony, script: stockScript(ceremony) };
const finished = { certificate: { title: "Cabin trip" }, downloads: { merged: "m", certificate: "c" } } as unknown as FinishView;
const filed: FileAnswer = { status: "filed", number: "0001", filedAt: "now", links: { merged: "m", certificate: "c" }, hashes: { merged: "", certificate: "" } };
const clip = new Blob(["x"], { type: "audio/webm" });

describe("useCeremony", () => {
  const start = (host: CeremonyHost) => {
    const { result } = renderHook(() => useCeremony(view, host));
    act(() => result.current.next());
    act(() => result.current.next());
    return result;
  };

  it("hears an answer, pronounces, files, and can retry filing", async () => {
    const file = vi.fn<NonNullable<CeremonyHost["file"]>>().mockRejectedValueOnce(new Error("down")).mockResolvedValue(filed);
    const result = start({ listen: async () => ({ heard: "4417", choice: "newer" }), finish: async () => finished, file });
    await act(() => result.current.speak(clip));
    act(() => result.current.next());
    await act(() => result.current.pronounce());
    expect(result.current.state.finish).toBe(finished);
    expect(result.current.state.filing).toEqual({ status: "unavailable" });
    await act(() => result.current.retryFiling());
    expect(result.current.state.filing).toEqual(filed);
    expect(file).toHaveBeenLastCalledWith([{ objection: 1, choice: "newer" }]);
  });

  it("falls back to tapping when listening fails, and won't pronounce without every answer", async () => {
    const finish = vi.fn(async () => null);
    const result = start({ listen: () => Promise.reject(new Error("down")), finish, file: null });
    await act(() => result.current.speak(clip));
    expect(result.current.state.hearing).toEqual({ heard: null, choice: null });
    await act(() => result.current.pronounce());
    expect(finish).not.toHaveBeenCalled();
    act(() => result.current.choose(1, "both"));
    await act(() => result.current.pronounce());
    expect(result.current.state.finish).toBe("called-off");
  });
});

describe("hosts", () => {
  it("sends only the couple and the answers from the lobby", async () => {
    const fetch = vi.fn(async (_path: string, _init: RequestInit) => Response.json(filed));
    vi.stubGlobal("fetch", fetch);
    expect(await lobbyHost("cabin").file?.([{ objection: 1, choice: "newer" }])).toEqual(filed);
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/file");
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1].body))).toEqual({ coupleId: "cabin", choices: [{ objection: 1, choice: "newer" }] });
  });

  it("settles and files in one request on the owner page", async () => {
    const wedding = { certificate: { title: "Gift swap" }, links: { merged: "m", certificate: "c" }, number: "0007", filedAt: "now" };
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ status: "unavailable" }, { status: 503 })).mockResolvedValueOnce(Response.json({ status: "filed", wedding }));
    vi.stubGlobal("fetch", fetch);
    const host = ownerHost("d9");
    await expect(host.finish([])).rejects.toThrow("503");
    expect(await host.finish([])).toEqual({ certificate: wedding.certificate, downloads: wedding.links });
    expect(await host.file?.([])).toMatchObject({ status: "filed", number: "0007" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("useLoad", () => {
  it("reports loading, failure and a successful reload", async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("down")).mockResolvedValue("here");
    const { result } = renderHook(() => useLoad(load));
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("failed"));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current).toMatchObject({ status: "ready", data: "here" }));
  });
});

describe("useRecorder", () => {
  class FakeRecorder {
    static isTypeSupported = (type: string): boolean => type.startsWith("audio/mp4");
    state = "inactive";
    mimeType: string;
    ondataavailable: (event: { data: Blob }) => void = () => undefined;
    onstop: () => void = () => undefined;
    constructor(_stream: unknown, options: { mimeType?: string }) {
      this.mimeType = options.mimeType ?? "";
    }
    start(): void {
      this.state = "recording";
    }
    stop(): void {
      this.state = "inactive";
      this.ondataavailable({ data: new Blob(["sound"]) });
      this.onstop();
    }
  }
  const microphone = (getUserMedia: () => Promise<unknown>) => {
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  };

  it("gives one clip per hold, stops at six seconds and frees the microphone", async () => {
    vi.useFakeTimers();
    const stop = vi.fn();
    microphone(async () => ({ getTracks: () => [{ stop }] }));
    const onClip = vi.fn();
    const { result } = renderHook(() => useRecorder(onClip));
    await act(async () => result.current.press());
    expect(result.current.status).toBe("recording");
    act(() => vi.advanceTimersByTime(6_000));
    expect(result.current.status).toBe("ready");
    act(() => result.current.release());
    expect(onClip).toHaveBeenCalledTimes(1);
    expect((onClip.mock.calls[0]?.[0] as Blob).type).toBe("audio/mp4");
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("records once and frees every stream when pressed twice quickly", async () => {
    const stop = vi.fn();
    const answers: ((stream: unknown) => void)[] = [];
    microphone(() => new Promise((resolve) => answers.push(resolve)));
    const onClip = vi.fn();
    const { result } = renderHook(() => useRecorder(onClip));
    act(() => result.current.press());
    act(() => result.current.release());
    act(() => result.current.press());
    await act(async () => answers.forEach((answer) => answer({ getTracks: () => [{ stop }] })));
    act(() => result.current.release());
    expect(answers).toHaveLength(2);
    expect(stop).toHaveBeenCalledTimes(2);
    expect(onClip).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when the visitor leaves while recording", async () => {
    const stop = vi.fn();
    microphone(async () => ({ getTracks: () => [{ stop }] }));
    const onClip = vi.fn();
    const { result, unmount } = renderHook(() => useRecorder(onClip));
    await act(async () => result.current.press());
    unmount();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(onClip).not.toHaveBeenCalled();
  });

  it("says so when the microphone is refused or missing", async () => {
    microphone(() => Promise.reject(new Error("denied")));
    const { result } = renderHook(() => useRecorder(() => undefined));
    await act(async () => result.current.press());
    expect(result.current.status).toBe("blocked");
    vi.stubGlobal("MediaRecorder", undefined);
    expect(renderHook(() => useRecorder(() => undefined)).result.current.status).toBe("blocked");
  });
});

describe("sound", () => {
  it("starts and stops the organ, rings bells, and never hangs on a voice that can't play", async () => {
    vi.useFakeTimers();
    const started = vi.fn();
    const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() });
    const node = () => ({ gain: param(), frequency: param(), type: "", connect: (to: unknown) => to, disconnect: vi.fn(), start: started, stop: vi.fn() });
    const source = { buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: () => undefined };
    const context = {
      currentTime: 0,
      state: "running",
      destination: {},
      resume: async () => undefined,
      createGain: node,
      createOscillator: node,
      createBufferSource: () => source,
      decodeAudioData: async () => ({}),
    };
    const sound = createSound(context as unknown as AudioContext);
    sound.startOrgan();
    const first = started.mock.calls.length;
    expect(first).toBeGreaterThan(10);
    vi.advanceTimersByTime(8_000);
    expect(started.mock.calls.length).toBe(first * 2);
    sound.stopOrgan();
    vi.advanceTimersByTime(20_000);
    expect(started.mock.calls.length).toBe(first * 2);
    sound.ringBells();
    expect(started.mock.calls.length).toBeGreaterThan(first * 2);
    vi.useRealTimers();
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    await expect(sound.say("x.mp3")).resolves.toBeUndefined();
    vi.stubGlobal("fetch", async () => new Response(new Uint8Array([1])));
    const line = sound.say("x.mp3");
    await waitFor(() => expect(source.start).toHaveBeenCalledTimes(1));
    sound.hush();
    await expect(line).resolves.toBeUndefined();
    expect(source.stop).toHaveBeenCalledTimes(1);
    context.state = "suspended";
    await expect(sound.say("x.mp3")).resolves.toBeUndefined();
    expect(source.start).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/hooks.test.tsx`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `apps/web/src/data/use-ceremony.ts`**

```ts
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
```

- [ ] **Step 4: Write `apps/web/src/data/use-load.ts`**

```ts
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
```

- [ ] **Step 5: Write `apps/web/src/data/use-recorder.ts`**

```ts
import { useCallback, useEffect, useRef, useState } from "react";

export const MAX_RECORDING_MS = 6_000;

/** "blocked": no microphone, or permission refused. The page then offers tapping only. */
export type RecorderStatus = "ready" | "recording" | "blocked";

export interface Recorder {
  status: RecorderStatus;
  /** Call when the button goes down. */
  press(): void;
  /** Call when the button comes up, or the pointer or focus leaves it. */
  release(): void;
}

const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

/** Hold to record. Gives one clip per hold, stops after six seconds, and frees the microphone. */
export function useRecorder(onClip: (clip: Blob) => void): Recorder {
  const [status, setStatus] = useState<RecorderStatus>(() =>
    typeof MediaRecorder === "undefined" || !navigator.mediaDevices ? "blocked" : "ready",
  );
  const held = useRef(false);
  const turn = useRef(0);
  const onPage = useRef(true);
  const recorder = useRef<MediaRecorder | null>(null);
  const deliver = useRef(onClip);
  deliver.current = onClip;

  const release = useCallback(() => {
    held.current = false;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  const press = useCallback(() => {
    if (held.current || recorder.current) return;
    held.current = true;
    const mine = ++turn.current;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (stream) => {
        const free = (): void => stream.getTracks().forEach((track) => track.stop());
        // The permission question can outlast the press, or a second press can overtake this one.
        if (!held.current || mine !== turn.current) return free();
        const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
        const active = new MediaRecorder(stream, { audioBitsPerSecond: 32_000, ...(type ? { mimeType: type } : {}) });
        const parts: Blob[] = [];
        const timer = setTimeout(release, MAX_RECORDING_MS);
        active.ondataavailable = (event) => parts.push(event.data);
        active.onstop = () => {
          clearTimeout(timer);
          free();
          recorder.current = null;
          held.current = false;
          setStatus("ready");
          const clip = new Blob(parts, { type: active.mimeType });
          if (clip.size > 0 && onPage.current) deliver.current(clip);
        };
        recorder.current = active;
        active.start();
        setStatus("recording");
      },
      () => {
        held.current = false;
        setStatus("blocked");
      },
    );
  }, [release]);

  // Leaving the page stops the recording and sends nothing.
  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
      release();
    };
  }, [release]);
  return { status, press, release };
}
```

- [ ] **Step 6: Write `apps/web/src/data/sound.ts`**

```ts
/** The chapel's organ and bells, made in the browser, plus Dot's recordings. No sound files. */
export interface ChapelSound {
  /** Starts the organ, softly, until stopOrgan. Call from a click: browsers block sound before one. */
  startOrgan(): void;
  stopOrgan(): void;
  ringBells(): void;
  /** Plays one of Dot's lines. Resolves when it ends, is stopped, or can't play. */
  say(url: string): Promise<void>;
  hush(): void;
  setMuted(muted: boolean): void;
}

type Note = [frequency: number, beats: number];

// The opening of Wagner's Bridal Chorus (1850, public domain), over held chords.
const C4 = 261.63;
const F4 = 349.23;
const G4 = 392.0;
const A4 = 440.0;
const TUNE: Note[] = [[C4, 1], [F4, 0.75], [F4, 0.25], [F4, 2], [C4, 1], [G4, 0.75], [F4, 0.25], [F4, 2], [C4, 1], [F4, 0.75], [A4, 0.25], [A4, 2]];
const CHORD = [87.31, 130.81, 174.61];
const BEAT = 0.55;
const BELLS = [1046.5, 784, 880, 698.46];

export function createSound(context: AudioContext = new AudioContext()): ChapelSound {
  const master = context.createGain();
  master.connect(context.destination);
  let organ: GainNode | null = null;
  let loop: ReturnType<typeof setTimeout> | undefined;
  let voice: { stop(): void } | null = null;

  const tone = (to: AudioNode, frequency: number, start: number, length: number, level: number, type: OscillatorType, ring: boolean): void => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.02);
    if (!ring) gain.gain.setValueAtTime(level, start + Math.max(0.03, length - 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(to);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  };

  const playTune = (to: GainNode): void => {
    let at = context.currentTime + 0.05;
    const length = TUNE.reduce((sum, [, beats]) => sum + beats * BEAT, 0);
    for (const frequency of CHORD) tone(to, frequency, at, length, 0.05, "triangle", false);
    for (const [frequency, beats] of TUNE) {
      tone(to, frequency, at, beats * BEAT, 0.12, "triangle", false);
      tone(to, frequency * 2, at, beats * BEAT, 0.04, "sine", false);
      at += beats * BEAT;
    }
    loop = setTimeout(() => playTune(to), length * 1000);
  };

  const hush = (): void => voice?.stop();

  return {
    startOrgan() {
      if (organ) return;
      void context.resume();
      organ = context.createGain();
      organ.gain.value = 0.6;
      organ.connect(master);
      playTune(organ);
    },
    stopOrgan() {
      clearTimeout(loop);
      organ?.gain.setTargetAtTime(0, context.currentTime, 0.03);
      const silent = organ;
      organ = null;
      setTimeout(() => silent?.disconnect(), 300);
    },
    ringBells() {
      void context.resume();
      for (let i = 0; i < 12; i += 1) {
        const frequency = BELLS[i % BELLS.length] ?? 784;
        const at = context.currentTime + i * 0.28;
        // A bell's partials are not whole multiples, which is what makes it sound like metal.
        for (const [ratio, level] of [[1, 0.16], [2.76, 0.07], [5.4, 0.03]] as const) {
          tone(master, frequency * ratio, at, 1.8 / ratio, level, "sine", true);
        }
      }
    },
    say(url) {
      hush();
      return new Promise((resolve) => {
        let source: AudioBufferSourceNode | null = null;
        let over = false;
        const line = {
          stop(): void {
            if (over) return;
            over = true;
            source?.stop();
            if (voice === line) voice = null;
            resolve();
          },
        };
        voice = line;
        // Played through the same context as the organ. A tap has already started that one, and an
        // iPhone won't let a new audio element play outside a tap.
        const play = async (): Promise<void> => {
          const [buffer] = await Promise.all([
            fetch(url).then(async (response) => context.decodeAudioData(await response.arrayBuffer())),
            Promise.race([context.resume(), new Promise((done) => setTimeout(done, 500))]),
          ]);
          if (over) return;
          if (context.state !== "running") return line.stop();
          source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(master);
          source.onended = () => line.stop();
          source.start();
        };
        play().catch(() => line.stop());
      });
    },
    hush,
    setMuted(value) {
      master.gain.value = value ? 0 : 1;
    },
  };
}
```

- [ ] **Step 7: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/hooks.test.tsx`
Expected: PASS

- [ ] **Step 8: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): add hooks for the ceremony, recording and sound`


### Task 3: Two bare entries and their build

**Files:**
- Create: `scripts/sites.ts`
- Create: `apps/web/src/public/index.html`
- Create: `apps/web/src/public/main.tsx`
- Create: `apps/web/src/owner/index.html`
- Create: `apps/web/src/owner/main.tsx`
- Test:   `scripts/test/sites.test.ts`

**Depends on:** Task 1
**Effort:** low
**Model tier:** fast
**Provides:** `scripts/sites: buildSite(sprite: keyof typeof SITES, into?: string): Promise<void>`, `scripts/sites: const SITES: { readonly chapel: "public"; readonly registry: "owner" }`
**Requires:** `apps/web/src/data/api: const getCouples: () => Promise<CoupleCard[]>`, `apps/web/src/data/api: const getWaiting: () => Promise<OwnerList>`

Two builds, so the public page's code doesn't even mention the owner's API. The test checks that.

From earlier tasks, exactly as they are:

```ts
// apps/web/src/data/api
const getCouples: () => Promise<CoupleCard[]>
const getWaiting: () => Promise<OwnerList>
```

- [ ] **Step 1: Write the failing test**

`scripts/test/sites.test.ts`:

```ts
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSite } from "../sites.ts";

describe("the two sets of pages", () => {
  it.each(["chapel", "registry"] as const)("builds the pages for %s, each asking only its own server", async (sprite) => {
    const into = mkdtempSync(join(tmpdir(), "jm-"));
    await buildSite(sprite, into);
    expect(readFileSync(join(into, "index.html"), "utf8")).toContain('id="root"');
    const script = readdirSync(join(into, "assets")).find((name) => name.endsWith(".js")) ?? "";
    const code = readFileSync(join(into, "assets", script), "utf8");
    // The public bundle must not even mention the owner's API.
    expect(code.includes("/api/waiting")).toBe(sprite === "registry");
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- scripts/test/sites.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `scripts/sites.ts`**

```ts
import { resolve } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";

/** The public pages ship with the chapel, the owner's pages with the registry. */
export const SITES = { chapel: "public", registry: "owner" } as const;

export async function buildSite(sprite: keyof typeof SITES, into = `dist/${sprite}/web`): Promise<void> {
  await build({
    configFile: false,
    root: `apps/web/src/${SITES[sprite]}`,
    publicDir: "../../assets",
    plugins: [react()],
    build: { outDir: resolve(into), emptyOutDir: true },
    logLevel: "warn",
  });
}
```

- [ ] **Step 4: Write `apps/web/src/public/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Just Merged</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Write `apps/web/src/public/main.tsx`**

```tsx
import { createRoot } from "react-dom/client";
import { getCouples } from "../data/api.ts";

// A bare page that proves the data arrives. The frontend-ui plan replaces this file.
const root = document.getElementById("root");
if (root) {
  const page = createRoot(root);
  getCouples().then(
    (couples) => page.render(couples.map((couple) => couple.title).join(", ")),
    () => page.render("Just Merged"),
  );
}
```

- [ ] **Step 6: Write `apps/web/src/owner/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Just Merged</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Write `apps/web/src/owner/main.tsx`**

```tsx
import { createRoot } from "react-dom/client";
import { getWaiting } from "../data/api.ts";

// A bare page that proves the data arrives. The frontend-ui plan replaces this file.
const root = document.getElementById("root");
if (root) {
  const page = createRoot(root);
  getWaiting().then(
    ({ waiting }) => page.render(`Waiting: ${waiting.map((couple) => couple.title).join(", ") || "nobody"}`),
    () => page.render("Just Merged"),
  );
}
```

- [ ] **Step 8: Run to confirm it passes**

Run: `npm run gate -- scripts/test/sites.test.ts`
Expected: PASS

- [ ] **Step 9: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): build the public and owner pages separately`
