# Drive-thru Implementation Plan

**Goal:** Let a visitor paste two versions of a text and get the same ceremony, without keeping or filing a word of it.
**Architecture:** The server is stateless: the text comes with every request and is never written down or logged. Dot starts on stock lines at once, and one Gemini call replaces them if it comes back in time. The result is text, not Word, and nothing goes to Box.
**Tech Stack:** TypeScript 7.1.2, Hono 5.0.6, Vitest 5.1.2
**Source spec:** docs/superpowers/specs/2026-12-30-just-merged-design.md

> **Cut gate: Thursday, December 31, 18:00 WAT.** This plan is built last. If `release:6` isn't done by then, which means the lobby wedding isn't live and filing to Box, skip this whole plan and the wedding-column plan together, along with any page tasks that depend on them. Nothing in the core refers to it.

Notes for whoever runs this plan:

- Spec §5.2, §9.1 and §10. The second box is the newer version. The privacy notice, `DRIVE_THRU_NOTICE`, sits beside the submit button.

`Task N` means a task in this file. `Task merge:4` means Task 4 of the `merge` plan, by its manifest ID. All code below has been run: each task was built in order in an empty folder, and its test failed before the change and passed after it.

---

### Task 1: The window's API

**Files:**
- Create: `apps/chapel/src/drive-thru.ts`
- Modify: `packages/shared/src/api.ts`
- Test:   `apps/chapel/test/drive-thru.test.ts`

**Depends on:** Task scaffold-proof:2, Task merge:1, Task merge:4, Task shared:1, Task shared:3, Task shared:4, Task chapel:1, Task release:6
**Effort:** high
**Model tier:** top
**Provides:** `apps/chapel/src/drive-thru: interface DriveThruTools extends ChapelTools { writer: Writer; voice: Voice; weddingsPerVisitor: number; weddings: number }`, `apps/chapel/src/drive-thru: readBoxes({ older, newer }: Texts): { pair: Pair; ceremony: Ceremony } | { problem: "empty" | "too_long" }`, `apps/chapel/src/drive-thru: withinBreath(ceremony: Ceremony, lines: Record<string, string>): Record<string, string>`, `apps/chapel/src/drive-thru: addDriveThru(app: Hono, tools: DriveThruTools): void`, `@jm/shared/api: interface DriveThruFinish { certificate: Certificate; mergedText: string; certificateText: string }`, `@jm/shared/api: type DriveThruOpening = { status: "open"; view: CeremonyView } | { status: "problem"; problem: "empty" | "too_long" }`
**Requires:** `apps/chapel/src/app: interface ChapelTools { registry: Registry; ears: Ears; shelf: ScriptShelf; limits: DailyLimits; answersPerVisitor: number; answers: number; visitorHeader: string | null }`, `apps/chapel/src/app: answerAloud(c: Context, tools: ChapelTools, objection: Objection, clip: Uint8Array, type: string): Promise<Heard>`, `apps/chapel/src/app: chapelApp(tools: ChapelTools): Hono`, `apps/chapel/src/app: visitorOf(c: Context, tools: Pick<ChapelTools, "limits" | "visitorHeader">): string | null`, `apps/chapel/src/registry: class Registry { constructor(clerk: Gateway, limits: DailyLimits, allowed: RegistryLimits, copyPath: string, now: () => Date); list(): Promise<PublicList>; wake(): void; file(request: FileRequest, seen: Hashes, visitor: string | null): Promise<FileAnswer> }`, `@jm/merge/certificate: certificateLines(certificate: Certificate, stamp?: Stamp | null): DocLine[]`, `@jm/merge/text: parseText(input: string): DocLine[]`, `@jm/merge/text: toText(lines: readonly DocLine[]): string`, `@jm/merge/wedding: interface Pair { title: string; names: FileNames; older: DocLine[]; newer: DocLine[] }`, `@jm/merge/wedding: marry(pair: Pair, choices: Choices): Wedding`, `@jm/shared/answers: const MAX_CLIP = 160000`, `@jm/shared/answers: choicesFor(objections: readonly Objection[], answers: readonly Answer[]): Choices | null`, `@jm/shared/answers: clipType(header: string | undefined): string | null`, `@jm/shared/answers: readAnswers(value: unknown): Answer[] | null`, `@jm/shared/answers: readBody<K extends string>(value: unknown, keys: readonly K[]): Record<K, unknown> | null`, `@jm/shared/api: interface Heard { heard: string | null; choice: Choice | null }`, `@jm/shared/ceremony: interface Ceremony { id: string; title: string; names: FileNames; bloodTest: BloodTest; vows: { older: string[]; newer: string[] }; objections: Objection[] }`, `@jm/shared/ceremony: interface CeremonyView extends Ceremony { script: DotScript }`, `@jm/shared/ceremony: interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }`, `@jm/shared/ceremony: ceremonyFor(id: string, pair: Pair): Ceremony`, `@jm/shared/ceremony: slotsFor(ceremony: Ceremony): string[]`, `@jm/shared/deepgram: interface Voice { speak(text: string): Promise<Uint8Array> }`, `@jm/shared/dot: recordLines(lines: Record<string, string>, voice: Voice): Promise<Record<string, Uint8Array | null>>`, `@jm/shared/dot: const stockScript: (ceremony: Ceremony) => DotScript`, `@jm/shared/dot: writeLines(context: DotContext, writer: Writer, options: { takes: number; timeoutMs: number }): Promise<Written>`, `@jm/shared/gateway: class Gateway { readonly service: string; constructor(service: string, base: string, fetchLike?: FetchLike); send(path: string, init: RequestInit, timeoutMs: number): Promise<Response>; ok(path: string, init: RequestInit, timeoutMs: number): Promise<Response> }`, `@jm/shared/gemini: interface Writer { readonly model: string; writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }`, `@jm/shared/limits: class DailyLimits { constructor(path: string, now?: () => Date); take(charges: readonly Charge[]): boolean; used(name: string): number; visitor(address: string): string }`, `@jm/shared/scripts: class ScriptShelf { constructor(dir: string); save(id: string, written: { lines: Record<string, string>; stock: readonly string[]; model: string }, audio: Record<string, Uint8Array | null>, voice: string, now: Date): void; load(id: string, source: DotScript["source"], audioUrl: (slot: string) => string): DotScript | null; audio(id: string, slot: string): Uint8Array<ArrayBuffer> | null }`

A test pastes a secret and then searches the disk, the log and the registry's calls for it.

From earlier tasks, exactly as they are:

```ts
// apps/chapel/src/app
interface ChapelTools { registry: Registry; ears: Ears; shelf: ScriptShelf; limits: DailyLimits; answersPerVisitor: number; answers: number; visitorHeader: string | null }
answerAloud(c: Context, tools: ChapelTools, objection: Objection, clip: Uint8Array, type: string): Promise<Heard>
chapelApp(tools: ChapelTools): Hono
visitorOf(c: Context, tools: Pick<ChapelTools, "limits" | "visitorHeader">): string | null
// apps/chapel/src/registry
class Registry { constructor(clerk: Gateway, limits: DailyLimits, allowed: RegistryLimits, copyPath: string, now: () => Date); list(): Promise<PublicList>; wake(): void; file(request: FileRequest, seen: Hashes, visitor: string | null): Promise<FileAnswer> }
// @jm/merge/certificate
certificateLines(certificate: Certificate, stamp?: Stamp | null): DocLine[]
// @jm/merge/text
parseText(input: string): DocLine[]
toText(lines: readonly DocLine[]): string
// @jm/merge/wedding
interface Pair { title: string; names: FileNames; older: DocLine[]; newer: DocLine[] }
marry(pair: Pair, choices: Choices): Wedding
// @jm/shared/answers
const MAX_CLIP = 160000
choicesFor(objections: readonly Objection[], answers: readonly Answer[]): Choices | null
clipType(header: string | undefined): string | null
readAnswers(value: unknown): Answer[] | null
readBody<K extends string>(value: unknown, keys: readonly K[]): Record<K, unknown> | null
// @jm/shared/api
interface Heard { heard: string | null; choice: Choice | null }
// @jm/shared/ceremony
interface Ceremony { id: string; title: string; names: FileNames; bloodTest: BloodTest; vows: { older: string[]; newer: string[] }; objections: Objection[] }
interface CeremonyView extends Ceremony { script: DotScript }
interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }
ceremonyFor(id: string, pair: Pair): Ceremony
slotsFor(ceremony: Ceremony): string[]
// @jm/shared/deepgram
interface Voice { speak(text: string): Promise<Uint8Array> }
// @jm/shared/dot
recordLines(lines: Record<string, string>, voice: Voice): Promise<Record<string, Uint8Array | null>>
const stockScript: (ceremony: Ceremony) => DotScript
writeLines(context: DotContext, writer: Writer, options: { takes: number; timeoutMs: number }): Promise<Written>
// @jm/shared/gateway
class Gateway { readonly service: string; constructor(service: string, base: string, fetchLike?: FetchLike); send(path: string, init: RequestInit, timeoutMs: number): Promise<Response>; ok(path: string, init: RequestInit, timeoutMs: number): Promise<Response> }
// @jm/shared/gemini
interface Writer { readonly model: string; writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }
// @jm/shared/limits
class DailyLimits { constructor(path: string, now?: () => Date); take(charges: readonly Charge[]): boolean; used(name: string): number; visitor(address: string): string }
// @jm/shared/scripts
class ScriptShelf { constructor(dir: string); save(id: string, written: { lines: Record<string, string>; stock: readonly string[]; model: string }, audio: Record<string, Uint8Array | null>, voice: string, now: Date): void; load(id: string, source: DotScript["source"], audioUrl: (slot: string) => string): DotScript | null; audio(id: string, slot: string): Uint8Array<ArrayBuffer> | null }
```

- [ ] **Step 1: Write the failing test**

`apps/chapel/test/drive-thru.test.ts`:

```ts
import { mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DriveThruFinish, DriveThruOpening, Heard } from "@jm/shared/api";
import type { DotScript } from "@jm/shared/ceremony";
import { Gateway } from "@jm/shared/gateway";
import type { Writer } from "@jm/shared/gemini";
import { DailyLimits } from "@jm/shared/limits";
import { ScriptShelf } from "@jm/shared/scripts";
import { chapelApp } from "../src/app.ts";
import { addDriveThru, type DriveThruTools } from "../src/drive-thru.ts";
import { Registry } from "../src/registry.ts";

let folder = "";
let clerkCalls = 0;
let write: Writer["writeJson"];
let speak: (text: string) => Promise<Uint8Array>;
let logged = "";
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "jm-"));
  clerkCalls = 0;
  write = () => Promise.reject(new Error("down"));
  speak = async () => new Uint8Array([1, 2]);
  logged = "";
  for (const method of ["log", "error", "warn"] as const) {
    vi.spyOn(console, method).mockImplementation((...parts) => {
      logged += parts.join(" ");
    });
  }
});
afterEach(() => vi.restoreAllMocks());

const open = (weddingsPerVisitor = 3) => {
  const limits = new DailyLimits(join(folder, "limits.json"));
  const clerk = new Gateway("clerk", "http://clerk", async () => {
    clerkCalls += 1;
    return Response.json({});
  });
  const tools: DriveThruTools = {
    registry: new Registry(clerk, limits, { wakes: 9, filings: 9, filingsPerVisitor: 9 }, join(folder, "w.json"), () => new Date()),
    ears: { listen: async () => "both of them" },
    shelf: new ScriptShelf(join(folder, "scripts")),
    limits,
    answers: 9,
    answersPerVisitor: 9,
    visitorHeader: "x-visitor",
    writer: { model: "m", writeJson: (...args) => write(...args) },
    voice: { speak: (text) => speak(text) },
    weddingsPerVisitor,
    weddings: 40,
  };
  const app = chapelApp(tools);
  addDriveThru(app, tools);
  return app;
};
const SECRET = "Zanzibar password is swordfish 9917";
const boxes = { older: `Trip\nMeet at 5 pm\n${SECRET}`, newer: "Trip\nMeet at 6 pm\nBring snacks" };
const post = (body: unknown) => ({
  method: "POST",
  headers: { "content-type": "application/json", "x-visitor": "203.0.113.9" },
  body: JSON.stringify(body),
});

describe("the drive-thru window", () => {
  it("opens a ceremony, with the second box as the newer version", async () => {
    const opening = (await (await open().request("/api/drive-thru", post(boxes))).json()) as DriveThruOpening;
    if (opening.status !== "open") throw new Error(opening.problem);
    expect(opening.view.objections[0]).toMatchObject({ olderText: "Meet at 5 pm", newerText: "Meet at 6 pm" });
    expect(opening.view.script.source).toBe("stock");
  });

  it.each([
    [{ older: "", newer: "x" }, "empty"],
    [{ older: "  \n ", newer: "x" }, "empty"],
    [{ older: "x" }, "empty"],
    [{ older: "x".repeat(5_001), newer: "x" }, "too_long"],
    [{ older: "a\n".repeat(101), newer: "x" }, "too_long"],
  ])("explains what is wrong with a box", async (body, problem) => {
    const response = await open().request("/api/drive-thru", post(body));
    expect([response.status, await response.json()]).toEqual([400, { status: "problem", problem }]);
  });

  it("speaks Gemini's lines, up to a breath's worth", async () => {
    write = async (_, schema) =>
      Object.fromEntries((schema["required"] as string[]).map((slot) => [slot, slot.startsWith("objection") ? "Speak now: is it 5 or 6?" : "Well, look at you."]));
    const script = (await (await open().request("/api/drive-thru/lines", post(boxes))).json()) as DotScript;
    expect(script.source).toBe("live");
    expect(script.lines["objection-1"]).toEqual({ text: "Speak now: is it 5 or 6?", audio: "data:audio/mpeg;base64,AQI=" });
  });

  it("uses stock lines over the limit or with Gemini down, and captions with Deepgram down", async () => {
    speak = () => Promise.reject(new Error("down"));
    const app = open(1);
    const get = async () => (await (await app.request("/api/drive-thru/lines", post(boxes))).json()) as DotScript;
    const down = await get();
    expect([down.source, down.lines["vows"]?.audio]).toEqual(["stock", null]);
    write = vi.fn(async () => ({}));
    expect((await get()).source).toBe("stock");
    expect(write).not.toHaveBeenCalled();
  });

  it("never reads a visitor's own words aloud when Gemini fails", async () => {
    const said: string[] = [];
    speak = async (text) => {
      said.push(text);
      return new Uint8Array([1]);
    };
    const script = (await (await open().request("/api/drive-thru/lines", post(boxes))).json()) as DotScript;
    expect(script.lines["objection-1"]?.text).toContain("Meet at 5 pm");
    expect(script.lines["objection-1"]?.audio).toBeNull();
    expect(said.length).toBeGreaterThan(0);
    expect(said.join(" ")).not.toContain("Meet at");
  });

  it("hears an answer and finishes with two text files", async () => {
    const app = open();
    const form = new FormData();
    form.append("older", boxes.older);
    form.append("newer", boxes.newer);
    form.append("objection", "1");
    form.append("clip", new Blob(["x"], { type: "audio/webm;codecs=opus" }));
    const heard = await app.request("/api/drive-thru/answer", { method: "POST", body: form });
    expect((await heard.json()) as Heard).toEqual({ heard: "both of them", choice: "both" });
    const finish = await app.request("/api/drive-thru/finish", post({ ...boxes, choices: [{ objection: 1, choice: "both" }] }));
    expect(((await finish.json()) as DriveThruFinish).mergedText).toBe(`Trip\nMeet at 5 pm\nMeet at 6 pm\n${SECRET}\nBring snacks\n`);
    expect((await app.request("/api/drive-thru/finish", post({ ...boxes, choices: [] }))).status).toBe(400);
  });

  it("writes no visitor's words to disk, logs or the registry", async () => {
    const app = open();
    for (const path of ["", "/lines", "/finish"]) {
      await app.request(`/api/drive-thru${path}`, post(path === "/finish" ? { ...boxes, choices: [{ objection: 1, choice: "newer" }] } : boxes));
    }
    const files = readdirSync(folder, { recursive: true }).map((name) => join(folder, String(name)));
    const saved = files.filter((path) => statSync(path).isFile()).map((path) => readFileSync(path, "utf8")).join("\n");
    for (const word of ["Zanzibar", "swordfish", "9917", "203.0.113.9"]) {
      expect(saved).not.toContain(word);
      expect(logged).not.toContain(word);
    }
    expect(clerkCalls).toBe(0);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/chapel/test/drive-thru.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `apps/chapel/src/drive-thru.ts`**

```ts
import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { certificateLines } from "@jm/merge/certificate";
import { parseText, toText } from "@jm/merge/text";
import { marry, type Pair } from "@jm/merge/wedding";
import { choicesFor, clipType, MAX_CLIP, readAnswers, readBody } from "@jm/shared/answers";
import type { DriveThruFinish, DriveThruOpening, Heard } from "@jm/shared/api";
import { type Ceremony, ceremonyFor, type DotScript, slotsFor } from "@jm/shared/ceremony";
import type { Voice } from "@jm/shared/deepgram";
import { recordLines, stockScript, writeLines } from "@jm/shared/dot";
import type { Writer } from "@jm/shared/gemini";
import { answerAloud, type ChapelTools, visitorOf } from "./app.ts";

export interface DriveThruTools extends ChapelTools {
  writer: Writer;
  voice: Voice;
  weddingsPerVisitor: number;
  weddings: number;
}

const MAX_CHARACTERS = 5_000;
const MAX_LINES = 100;
/** What Dot may say aloud in one wedding. Lines past this keep their captions. */
const MAX_SPOKEN = 1_500;
// Two boxes at four bytes a character, plus JSON escapes and answers.
const MAX_BODY = 100_000;

const NAMES = { older: "First version", newer: "Second version" };

interface Texts {
  older: unknown;
  newer: unknown;
}

/** The two boxes as a pair, or why they can't be used. Nothing here is written down or logged. */
export function readBoxes({ older, newer }: Texts): { pair: Pair; ceremony: Ceremony } | { problem: "empty" | "too_long" } {
  if (typeof older !== "string" || typeof newer !== "string") return { problem: "empty" };
  if (older.length > MAX_CHARACTERS || newer.length > MAX_CHARACTERS) return { problem: "too_long" };
  const pair: Pair = { title: "your document", names: NAMES, older: parseText(older), newer: parseText(newer) };
  if (pair.older.length === 0 || pair.newer.length === 0) return { problem: "empty" };
  if (pair.older.length > MAX_LINES || pair.newer.length > MAX_LINES) return { problem: "too_long" };
  return { pair, ceremony: ceremonyFor("drive-thru", pair) };
}

/** Keeps the lines Dot will have breath for, in the order she says them. */
export function withinBreath(ceremony: Ceremony, lines: Record<string, string>): Record<string, string> {
  let left = MAX_SPOKEN;
  const spoken: Record<string, string> = {};
  for (const slot of slotsFor(ceremony)) {
    const text = lines[slot] ?? "";
    if (text.length > left) break;
    left -= text.length;
    spoken[slot] = text;
  }
  return spoken;
}

/** Adds the drive-thru window. Every request carries the text again, so the server keeps none of it. */
export function addDriveThru(app: Hono, tools: DriveThruTools): void {
  const limit = bodyLimit({ maxSize: MAX_BODY });

  app.post("/api/drive-thru", limit, async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["older", "newer"]);
    const read = readBoxes(body ?? { older: null, newer: null });
    if ("problem" in read) return c.json({ status: "problem", problem: read.problem } satisfies DriveThruOpening, 400);
    const view = { ...read.ceremony, script: stockScript(read.ceremony) };
    return c.json({ status: "open", view } satisfies DriveThruOpening);
  });

  app.post("/api/drive-thru/lines", limit, async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["older", "newer"]);
    const read = readBoxes(body ?? { older: null, newer: null });
    if ("problem" in read) return c.json({ error: read.problem }, 400);
    const { pair, ceremony } = read;
    const visitor = visitorOf(c, tools);
    const charges = [{ name: "drive-thru", limit: tools.weddings }];
    if (visitor) charges.push({ name: `drive-thru ${visitor}`, limit: tools.weddingsPerVisitor });
    if (!tools.limits.take(charges)) return c.json(stockScript(ceremony));

    const written = await writeLines(
      { ceremony, olderLines: pair.older.map((l) => l.text), newerLines: pair.newer.map((l) => l.text), facts: [] },
      tools.writer,
      { takes: 1, timeoutMs: 8_000 },
    );
    // A stock question quotes the visitor's lines word for word, so it stays a caption. Dot never reads
    // a stranger's own text aloud.
    const spoken = Object.entries(withinBreath(ceremony, written.lines)).filter(
      ([slot]) => !(slot.startsWith("objection-") && written.stock.includes(slot)),
    );
    const audio = await recordLines(Object.fromEntries(spoken), tools.voice);
    const script: DotScript = {
      source: written.stock.length === Object.keys(written.lines).length ? "stock" : "live",
      lines: Object.fromEntries(
        Object.entries(written.lines).map(([slot, text]) => {
          const bytes = audio[slot];
          return [slot, { text, audio: bytes ? `data:audio/mpeg;base64,${Buffer.from(bytes).toString("base64")}` : null }];
        }),
      ),
    };
    return c.json(script);
  });

  app.post("/api/drive-thru/answer", bodyLimit({ maxSize: MAX_CLIP + MAX_BODY }), async (c) => {
    const form = await c.req.formData().catch(() => null);
    const clip = form?.get("clip");
    const read = readBoxes({ older: form?.get("older"), newer: form?.get("newer") });
    if ("problem" in read || !(clip instanceof Blob) || clip.size > MAX_CLIP) return c.json({ error: "bad_request" }, 400);
    const type = clipType(clip.type);
    const objection = read.ceremony.objections.find((o) => o.id === Number(form?.get("objection")));
    if (!objection || !type) return c.json({ error: "bad_request" }, 400);
    return c.json((await answerAloud(c, tools, objection, new Uint8Array(await clip.arrayBuffer()), type)) satisfies Heard);
  });

  app.post("/api/drive-thru/finish", limit, async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["older", "newer", "choices"]);
    const read = readBoxes(body ?? { older: null, newer: null });
    const answers = readAnswers(body?.choices);
    const choices = "problem" in read || !answers ? null : choicesFor(read.ceremony.objections, answers);
    if ("problem" in read || !choices) return c.json({ error: "called_off" }, 400);
    const wedding = marry(read.pair, choices);
    if (!wedding.ok) return c.json({ error: "called_off" }, 400);
    return c.json({
      certificate: wedding.certificate,
      mergedText: toText(wedding.merged),
      certificateText: toText(certificateLines(wedding.certificate)),
    } satisfies DriveThruFinish);
  });
}
```

- [ ] **Step 4: Change `packages/shared/src/api.ts`**

In `packages/shared/src/api.ts`:

Replace

```ts
import type { Certificate, Choice, FileNames } from "@jm/merge/types";
```

with

```ts
import type { Certificate, Choice, FileNames } from "@jm/merge/types";
import type { CeremonyView } from "./ceremony.ts";
```

Replace

```ts
export interface CoupleCard {
  id: string;
  title: string;
  names: FileNames;
}
```

with

```ts
export interface CoupleCard {
  id: string;
  title: string;
  names: FileNames;
}

export type DriveThruOpening =
  | { status: "open"; view: CeremonyView }
  | { status: "problem"; problem: "empty" | "too_long" };

export interface DriveThruFinish {
  certificate: Certificate;
  mergedText: string;
  certificateText: string;
}
```

- [ ] **Step 5: Run to confirm it passes**

Run: `npm run gate -- apps/chapel/test/drive-thru.test.ts`
Expected: PASS

- [ ] **Step 6: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(chapel): marry two pasted texts without keeping them`


### Task 2: Connect it to the server and the live check

**Files:**
- Modify: `apps/chapel/src/main.ts`
- Modify: `scripts/config.ts`
- Modify: `scripts/local.ts`
- Modify: `scripts/live.ts`
- Test:   `scripts/test/live.test.ts`
- Test:   `scripts/test/build.test.ts`

**Depends on:** Task scaffold-proof:2, Task scaffold-proof:3, Task release:1, Task release:2, Task release:3, Task 1
**Effort:** medium
**Model tier:** top
**Requires:** `apps/chapel/src/drive-thru: addDriveThru(app: Hono, tools: DriveThruTools): void`, `@jm/shared/api: interface DriveThruFinish { certificate: Certificate; mergedText: string; certificateText: string }`, `@jm/shared/api: type DriveThruOpening = { status: "open"; view: CeremonyView } | { status: "problem"; problem: "empty" | "too_long" }`, `@jm/shared/gemini: class Gemini implements Writer { readonly model: string; constructor(gateway: Gateway, model: string, api: GeminiApi); writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }`, `@jm/shared/gemini: type GeminiApi = "generateContent" | "interactions"`

The limits are 40 live drive-thrus a day and 3 per visitor. Past them, visitors get stock lines, not an error.

From earlier tasks, exactly as they are:

```ts
// apps/chapel/src/drive-thru
addDriveThru(app: Hono, tools: DriveThruTools): void
// @jm/shared/api
interface DriveThruFinish { certificate: Certificate; mergedText: string; certificateText: string }
type DriveThruOpening = { status: "open"; view: CeremonyView } | { status: "problem"; problem: "empty" | "too_long" }
// @jm/shared/gemini
class Gemini implements Writer { readonly model: string; constructor(gateway: Gateway, model: string, api: GeminiApi); writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }
type GeminiApi = "generateContent" | "interactions"
```

- [ ] **Step 1: Extend the tests**

In `scripts/test/live.test.ts`:

Replace

```ts
    "/m.docx": {},
```

with

```ts
    "/m.docx": {},
    "/api/drive-thru": { status: "open", view: { objections: [{ id: 1 }] } },
    "/api/drive-thru/finish": { mergedText: "Trip\nMeet at 6 pm\nBring snacks\n" },
```

In `scripts/test/build.test.ts`:

Replace

```ts
      ANSWERS_PER_VISITOR: "1",
```

with

```ts
      ANSWERS_PER_VISITOR: "1",
      DRIVE_THRUS: "1",
      DRIVE_THRUS_PER_VISITOR: "1",
```

Replace

```ts
    expect(existsSync("dist/chapel/rehearse.mjs")).toBe(true);
```

with

```ts
    expect(existsSync("dist/chapel/rehearse.mjs")).toBe(true);
    const window = await fetch(`${url}/api/drive-thru`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ older: "Meet at 5", newer: "" }),
    });
    expect(await window.json()).toEqual({ status: "problem", problem: "empty" });
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- scripts/test/build.test.ts scripts/test/live.test.ts scripts/test/local.test.ts`
Expected: FAIL — the built server has no `/api/drive-thru` yet

- [ ] **Step 3: Change `apps/chapel/src/main.ts`**

In `apps/chapel/src/main.ts`:

Replace

```ts
import { Gateway } from "@jm/shared/gateway";
```

with

```ts
import { Gateway } from "@jm/shared/gateway";
import { Gemini, type GeminiApi } from "@jm/shared/gemini";
```

Replace

```ts
import { chapelApp, type ChapelTools } from "./app.ts";
```

with

```ts
import { chapelApp, type ChapelTools } from "./app.ts";
import { addDriveThru } from "./drive-thru.ts";
```

Replace

```ts
const app = chapelApp(tools);
```

with

```ts
const app = chapelApp(tools);
addDriveThru(app, {
  ...tools,
  writer: new Gemini(new Gateway("gemini", need("GEMINI_GATEWAY")), need("GEMINI_MODEL"), need("GEMINI_API") as GeminiApi),
  voice: new Deepgram(new Gateway("deepgram", need("DEEPGRAM_GATEWAY"))),
  weddings: Number(need("DRIVE_THRUS")),
  weddingsPerVisitor: Number(need("DRIVE_THRUS_PER_VISITOR")),
});
```

- [ ] **Step 4: Change `scripts/config.ts`**

In `scripts/config.ts`:

Replace

```ts
    ANSWERS_PER_VISITOR: "20",
```

with

```ts
    ANSWERS_PER_VISITOR: "20",
    DRIVE_THRUS: "40",
    DRIVE_THRUS_PER_VISITOR: "3",
```

- [ ] **Step 5: Change `scripts/local.ts`**

In `scripts/local.ts`:

Replace

```ts
import { clerkApp } from "../apps/registry/src/clerk.ts";
```

with

```ts
import { addDriveThru } from "../apps/chapel/src/drive-thru.ts";
import { clerkApp } from "../apps/registry/src/clerk.ts";
```

Replace

```ts
  const chapel = chapelApp({
```

with

```ts
  const tools = {
```

Replace

```ts
    visitorHeader: null,
  });
  return { chapel, owner: ownerApp(filing, ears, new ScriptShelf(join(folder, "waiting"))) };
```

with

```ts
    visitorHeader: null,
  };
  const chapel = chapelApp(tools);
  const silent = (): Promise<never> => Promise.reject(new Error("no connectors here"));
  addDriveThru(chapel, { ...tools, writer: { model: "none", writeJson: silent }, voice: { speak: silent }, weddings: 9_999, weddingsPerVisitor: 9_999 });
  return { chapel, owner: ownerApp(filing, ears, new ScriptShelf(join(folder, "waiting"))) };
```

- [ ] **Step 6: Change `scripts/live.ts`**

In `scripts/live.ts`:

Replace

```ts
  await check("A wedding reached Box", async () => [filed === 1, `${filed} filed`]);
```

with

```ts
  await check("The drive-thru marries two texts and files nothing", async () => {
    const boxes = { older: "Trip\nMeet at 5 pm\nBring snacks", newer: "Trip\nMeet at 6 pm\nBring snacks" };
    const opening = await post<DriveThruOpening>("/api/drive-thru", boxes);
    if (opening.status !== "open") return [false, opening.problem];
    const choices = opening.view.objections.map((o) => ({ objection: o.id, choice: "newer" }));
    const { mergedText } = await post<DriveThruFinish>("/api/drive-thru/finish", { ...boxes, choices });
    return [mergedText === "Trip\nMeet at 6 pm\nBring snacks\n", `${choices.length} objection, merged text returned`];
  });

  await check("A wedding reached Box", async () => [filed === 1, `${filed} filed`]);
```

Replace

```ts
import type { Answer, FileAnswer, FinishView, PublicList } from "@jm/shared/api";
```

with

```ts
import type { Answer, DriveThruFinish, DriveThruOpening, FileAnswer, FinishView, PublicList } from "@jm/shared/api";
```

- [ ] **Step 7: Run to confirm it passes**

Run: `npm run gate -- scripts/test/build.test.ts scripts/test/live.test.ts scripts/test/local.test.ts`
Expected: PASS

- [ ] **Step 8: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(chapel): open the drive-thru`


### Task 3: The window's client

**Files:**
- Create: `apps/web/src/data/drive-thru.ts`
- Test:   `apps/web/test/drive-thru.test.ts`

**Depends on:** Task shared:3, Task frontend-data:1, Task 1
**Effort:** low
**Provides:** `apps/web/src/data/drive-thru: const getLines: (boxes: Boxes) => Promise<DotScript>`, `apps/web/src/data/drive-thru: interface Boxes { older: string; newer: string }`, `apps/web/src/data/drive-thru: const PROBLEMS: { readonly empty: "Both boxes need some text."; readonly too_long: "That's too long for the window: 5,000 characters and 100 lines a box." }`, `apps/web/src/data/drive-thru: const openWindow: (boxes: Boxes) => Promise<DriveThruOpening>`, `apps/web/src/data/drive-thru: const MAX_LINES = 100`, `apps/web/src/data/drive-thru: const driveThruHost: (boxes: Boxes) => CeremonyHost`, `apps/web/src/data/drive-thru: const MAX_CHARACTERS = 5000`
**Requires:** `apps/web/src/data/api: interface CeremonyHost { listen(objection: number, clip: Blob): Promise<Heard>; finish(answers: Answer[]): Promise<FinishView | null>; file: ((answers: Answer[]) => Promise<FileAnswer>) | null }`, `apps/web/src/data/api: call<T>(path: string, init?: RequestInit, accept?: readonly number[]): Promise<T>`, `apps/web/src/data/api: const sendJson: (body: unknown) => RequestInit`, `@jm/shared/api: interface DriveThruFinish { certificate: Certificate; mergedText: string; certificateText: string }`, `@jm/shared/api: type DriveThruOpening = { status: "open"; view: CeremonyView } | { status: "problem"; problem: "empty" | "too_long" }`, `@jm/shared/ceremony: interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }`

`driveThruHost` is a third `CeremonyHost`, so `useCeremony` runs this ceremony unchanged. Its `file` is null: there is no "Filed" step.

From earlier tasks, exactly as they are:

```ts
// apps/web/src/data/api
interface CeremonyHost { listen(objection: number, clip: Blob): Promise<Heard>; finish(answers: Answer[]): Promise<FinishView | null>; file: ((answers: Answer[]) => Promise<FileAnswer>) | null }
call<T>(path: string, init?: RequestInit, accept?: readonly number[]): Promise<T>
const sendJson: (body: unknown) => RequestInit
// @jm/shared/api
interface DriveThruFinish { certificate: Certificate; mergedText: string; certificateText: string }
type DriveThruOpening = { status: "open"; view: CeremonyView } | { status: "problem"; problem: "empty" | "too_long" }
// @jm/shared/ceremony
interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }
```

- [ ] **Step 1: Write the failing test**

`apps/web/test/drive-thru.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { driveThruHost, getLines, openWindow } from "../src/data/drive-thru.ts";

afterEach(() => vi.unstubAllGlobals());
const boxes = { older: "a", newer: "b" };

describe("the drive-thru client", () => {
  it("passes on what is wrong with a box", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ status: "problem", problem: "too_long" }, { status: 400 }));
    expect(await openWindow(boxes)).toEqual({ status: "problem", problem: "too_long" });
    await expect(getLines(boxes)).rejects.toThrow("400");
  });

  it("sends the text with each request, makes text downloads and files nothing", async () => {
    const fetch = vi.fn(async (_path: string, _init: RequestInit) => Response.json({ certificate: { title: "x" }, mergedText: "a\nb\n", certificateText: "c" }));
    vi.stubGlobal("fetch", fetch);
    const host = driveThruHost(boxes);
    const finish = await host.finish([{ objection: 1, choice: "both" }]);
    expect(finish?.downloads.merged).toMatch(/^blob:/);
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1].body))).toEqual({ ...boxes, choices: [{ objection: 1, choice: "both" }] });
    await host.listen(1, new Blob(["x"], { type: "audio/webm" }));
    expect([...(fetch.mock.calls[1]?.[1].body as FormData).keys()]).toEqual(["older", "newer", "objection", "clip"]);
    expect(host.file).toBeNull();
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/drive-thru.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `apps/web/src/data/drive-thru.ts`**

```ts
import type { DriveThruFinish, DriveThruOpening } from "@jm/shared/api";
import type { DotScript } from "@jm/shared/ceremony";
import { call, type CeremonyHost, sendJson } from "./api.ts";

export interface Boxes {
  older: string;
  newer: string;
}

export const MAX_CHARACTERS = 5_000;
export const MAX_LINES = 100;

export const PROBLEMS = {
  empty: "Both boxes need some text.",
  too_long: "That's too long for the window: 5,000 characters and 100 lines a box.",
} as const;

export const openWindow = (boxes: Boxes): Promise<DriveThruOpening> => call("/api/drive-thru", sendJson(boxes), [400]);

/** Dot's live lines. The ceremony starts on stock lines and takes these when they arrive. */
export const getLines = (boxes: Boxes): Promise<DotScript> => call("/api/drive-thru/lines", sendJson(boxes));

const textFile = (text: string): string => URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));

/** The text goes with every request, because the server keeps none of it. Nothing here is filed. */
export const driveThruHost = (boxes: Boxes): CeremonyHost => ({
  listen: (objection, clip) => {
    const form = new FormData();
    form.append("older", boxes.older);
    form.append("newer", boxes.newer);
    form.append("objection", String(objection));
    form.append("clip", clip);
    return call("/api/drive-thru/answer", { method: "POST", body: form });
  },
  finish: async (choices) => {
    const view = await call<DriveThruFinish | { error: string }>("/api/drive-thru/finish", sendJson({ ...boxes, choices }), [400]);
    if ("error" in view) return null;
    return {
      certificate: view.certificate,
      downloads: { merged: textFile(view.mergedText), certificate: textFile(view.certificateText) },
    };
  },
  file: null,
});
```

- [ ] **Step 4: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/drive-thru.test.ts`
Expected: PASS

- [ ] **Step 5: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): add the drive-thru client`


### Task 5: Say where pasted text goes

**Files:**
- Modify: `apps/web/src/data/notices.ts`
- Modify: `apps/chapel/src/drive-thru.ts`
- Test:   `apps/web/test/notices.test.ts`

**Depends on:** Task frontend-data:1, Task 1
**Effort:** low
**Model tier:** standard

The notice named only Google, but Deepgram gets some of the text too: Dot's live lines go there to be spoken and can quote it, and when a visitor answers aloud, the words that differ go along as hints. "We don't keep any of it ourselves" is a promise about this app only. The wording is spec §9.4, exactly. In `drive-thru.ts` only a comment changes. No exported name or signature changes.

Run this before Task frontend-ui:6, which shows the notice, and before Task 4, which puts it live.

- [ ] **Step 1: Write the failing test**

`apps/web/test/notices.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { DRIVE_THRU_NOTICE } from "../src/data/notices.ts";

describe("the drive-thru notice", () => {
  it("names both services that get the text, and promises only for this app", () => {
    expect(DRIVE_THRU_NOTICE).toContain("Google's Gemini on its free tier, and Google may use it to improve its products.");
    expect(DRIVE_THRU_NOTICE).toContain("Parts of it can also go to Deepgram, the voice service.");
    expect(DRIVE_THRU_NOTICE).toContain("We don't keep any of it ourselves.");
    expect(DRIVE_THRU_NOTICE).toContain("Please don't paste anything private.");
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/notices.test.ts apps/chapel/test/drive-thru.test.ts`
Expected: FAIL — the notice doesn't mention Deepgram

- [ ] **Step 3: Change `apps/web/src/data/notices.ts`**

In `apps/web/src/data/notices.ts`:

Replace

```ts
  "We don't keep it. Please don't paste anything private.";
```

with

```ts
  "Parts of it can also go to Deepgram, the voice service. We don't keep any of it ourselves. " +
  "Please don't paste anything private.";
```

- [ ] **Step 4: Change `apps/chapel/src/drive-thru.ts`**

In `apps/chapel/src/drive-thru.ts`:

Replace

```ts
    // A stock question quotes the visitor's lines word for word, so it stays a caption. Dot never reads
    // a stranger's own text aloud.
```

with

```ts
    // A stock question quotes the visitor's lines word for word, so it stays a caption. A line Gemini
    // wrote is spoken, and may quote some of their words. DRIVE_THRU_NOTICE tells them Deepgram gets those.
```

- [ ] **Step 5: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/notices.test.ts apps/chapel/test/drive-thru.test.ts`
Expected: PASS

- [ ] **Step 6: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `fix(web): say that Deepgram gets some pasted text`


### Task 4: Put the drive-thru live

**Files:**
- Modify: `README.md`
- Modify: `docs/gates/live-check.md`

**Depends on:** Task release:8, Task frontend-ui:7, Task 2, Task 3, Task 5
**Effort:** medium
**Model tier:** top

> **Human gate.** The user does this, or says yes to each step as it comes. Nothing here runs unattended.

`npm run live` now checks the window too.

- [ ] **Step 1: Check that there is time**

On January 1, only before 16:00 WAT, and from 09:00 only with `npm run deploy -- chapel`, which leaves the registry alone.

- [ ] **Step 2: Describe it**

In `README.md`, under "What it does", add this line just before the one that starts with "**Safe by construction.**":

```markdown
- **A drive-thru window.** Paste two versions of a text and get the same ceremony. The chapel doesn't keep or file your text, but it does send it to Google and Deepgram: see "Your data" below.
```

Under "Prompts & safety":

Replace

```markdown
- **Your data:** recordings go to Deepgram to be turned into text and are not kept.
```

with

```markdown
- **Your data:** recordings go to Deepgram to be turned into text and are not kept. Text pasted into the drive-thru goes to Gemini's free tier, and Google may use it to improve its products. Parts of it can also go to Deepgram, to voice Dot's lines and to help it recognize a spoken answer. The chapel itself keeps none of it.
```

- [ ] **Step 3: Deploy and try it**

Run `npm run deploy`, or `npm run deploy -- chapel` on January 1 from 09:00 WAT. Paste two short texts on the live page and marry them, by tap and by voice. The privacy notice must be visible beside the submit button.

- [ ] **Step 4: Check it**

Run: `npm run live`
Expected: LIVE CHECK: PASS

- [ ] **Step 5: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat: open the drive-thru`
