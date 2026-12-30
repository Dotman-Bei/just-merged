# Scaffold and Connector Proof Implementation Plan

**Goal:** Set up the repo, then prove on two real Sprites that every connector, the one private call between Sprites, and Box sharing work, before anything is built on them.
**Architecture:** One npm-workspaces repo in strict TypeScript. Small connector clients that go through Fly's gateway, so no key is ever in the code. Scripts drive `flyctl` from this computer; every script is tested against a fake `flyctl`, and only Tasks 5 and 6 touch real Sprites.
**Tech Stack:** Node 22.12+, npm 10, TypeScript 7.1.2, Vitest 5.1.2, tsx 4.23.18, esbuild 0.28.2, Vite 8.4.6, flyctl 0.5.39+
**Source spec:** docs/superpowers/specs/2026-12-30-just-merged-design.md

Notes for whoever runs this plan:

- Order: spec §11 and §13. The `merge` plan needs only Task 1 and can run alongside Tasks 2 to 6.
- Tasks 5 and 6 need the user. The code tasks of other plans may go ahead while the proof runs, but **no deploy happens until Task 6 passes**. If a check among 1 to 6 fails, stop and ask the user.
- The three connectors are already connected in the Fly dashboard (tollgate row C3). They have not been granted to any Sprite yet; Task 5 does that.

`Task N` means a task in this file. `Task merge:4` means Task 4 of the `merge` plan, by its manifest ID. All code below has been run: each task was built in order in an empty folder, and its test failed before the change and passed after it.

---

### Task 1: Workspace and settings

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `.gitattributes`
- Create: `.env.example`
- Create: `LICENSE`
- Create: `packages/merge/package.json`
- Create: `packages/shared/package.json`
- Create: `packages/content/package.json`
- Create: `apps/chapel/package.json`
- Create: `apps/registry/package.json`
- Create: `apps/web/package.json`
- Create: `packages/shared/src/env.ts`
- Create: `package-lock.json`
- Test:   `packages/shared/test/env.test.ts`

**Effort:** low
**Provides:** `@jm/shared/env: const maybe: (name: string) => string | null`, `@jm/shared/env: need(name: string): string`

Every package is listed now, with exact versions, so later tasks never touch `package.json`. There are no index files: `"./*": "./src/*.ts"` lets each file be imported by its own name, such as `@jm/merge/plan`.

- [ ] **Step 1: Write the failing test**

These settings come first, because the test runner needs them.

The `gate` script type-checks everything, then runs the tests it is given.

`package.json`:

```json
{
  "name": "just-merged",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "engines": { "node": ">=22.12.0" },
  "workspaces": ["packages/*", "apps/*"],
  "scripts": {
    "gate": "tsc --noEmit && vitest run",
    "sprites": "tsx scripts/setup.ts",
    "proof": "tsx scripts/proof.ts",
    "build": "tsx scripts/build.ts",
    "local": "tsx scripts/local.ts",
    "deploy": "tsx scripts/deploy.ts",
    "job": "tsx scripts/jobs.ts",
    "live": "tsx scripts/live.ts"
  },
  "devDependencies": {
    "@testing-library/dom": "10.4.2",
    "@testing-library/react": "16.3.3",
    "@types/node": "22.19.7",
    "@types/react": "19.3.4",
    "@types/react-dom": "19.3.0",
    "@vitejs/plugin-react": "6.4.0",
    "esbuild": "0.28.2",
    "happy-dom": "21.0.4",
    "tsx": "4.23.18",
    "typescript": "7.1.2",
    "vite": "8.4.6",
    "vitest": "5.1.2"
  }
}
```

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["packages/*/src", "packages/*/test", "apps/*/src", "apps/*/test", "scripts"]
}
```

`vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/test/**/*.test.ts", "apps/*/test/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
    testTimeout: 60_000,
  },
});
```

`.gitignore`:

```text
node_modules/
dist/
.env
.env.*
!.env.example
*.log
.DS_Store
coverage/
```

`.gitattributes`:

```text
* text=auto eol=lf
*.mp3 binary
*.docx binary
```

Names only. The real `.env` is git-ignored.

`.env.example`:

```text
# Copy to .env and fill in. .env is never committed. No API key belongs here: Gemini's, Deepgram's
# and Box's credentials live only in Fly's connectors.

# Your Fly.io organization's short name (fly orgs list)
FLY_ORG=

# Which Gemini model writes Dot's lines. The free tier allows this one 15 requests a minute and 500 a
# day, shared by both Sprites. GEMINI_API is the path that the connector proof found working:
# generateContent or interactions
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_API=generateContent

# The ID of the "Just Merged" folder in the Box demo account. "npm run proof" prints it.
BOX_ROOT_ID=
# The view-only link to that folder, and the same link's address for one file, with {id} for its ID
BOX_FOLDER_LINK=
BOX_FILE_LINK=

# The request header that carries a visitor's address, if the proof found one that can't be forged
VISITOR_HEADER=
```

`LICENSE`:

```text
MIT License

Copyright (c) 2026 Dotman-Bei

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

`packages/merge/package.json`:

```json
{
  "name": "@jm/merge",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": { "./*": "./src/*.ts" },
  "dependencies": { "@xmldom/xmldom": "0.9.12", "fflate": "0.8.4" }
}
```

`packages/shared/package.json`:

```json
{
  "name": "@jm/shared",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": { "./*": "./src/*.ts" },
  "dependencies": { "@jm/merge": "1.0.0" }
}
```

`packages/content/package.json`:

```json
{
  "name": "@jm/content",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": { "./*": "./src/*.ts" },
  "dependencies": { "@jm/merge": "1.0.0" }
}
```

`apps/chapel/package.json`:

```json
{
  "name": "@jm/chapel",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": { "./*": "./src/*.ts" },
  "dependencies": { "@hono/node-server": "2.2.0", "@jm/content": "1.0.0", "@jm/merge": "1.0.0", "@jm/shared": "1.0.0", "hono": "5.0.6" }
}
```

`apps/registry/package.json`:

```json
{
  "name": "@jm/registry",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": { "./*": "./src/*.ts" },
  "dependencies": { "@hono/node-server": "2.2.0", "@jm/content": "1.0.0", "@jm/merge": "1.0.0", "@jm/shared": "1.0.0", "hono": "5.0.6" }
}
```

`apps/web/package.json`:

```json
{
  "name": "@jm/web",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": { "./*": "./src/*.ts" },
  "dependencies": { "@jm/content": "1.0.0", "@jm/merge": "1.0.0", "@jm/shared": "1.0.0", "react": "19.3.1", "react-dom": "19.3.1", "react-router": "8.5.5" }
}
```

Then install, which also writes `package-lock.json`:

```text
npm install
```

And the test:

`packages/shared/test/env.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { maybe, need } from "@jm/shared/env";

afterEach(() => vi.unstubAllEnvs());

describe("settings", () => {
  it("reads a setting, and names the one that is missing", () => {
    vi.stubEnv("JM_TEST", "x");
    vi.stubEnv("JM_EMPTY", "");
    expect(need("JM_TEST")).toBe("x");
    expect(maybe("JM_EMPTY")).toBeNull();
    expect(() => need("JM_EMPTY")).toThrow("missing setting JM_EMPTY");
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- packages/shared/test/env.test.ts`
Expected: FAIL — the test can't find `@jm/shared/env`

- [ ] **Step 3: Write `packages/shared/src/env.ts`**

```ts
/** Settings come from environment variables. Their names are in .env.example, never their values. */
export function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`missing setting ${name}`);
  return value;
}

export const maybe = (name: string): string | null => process.env[name] || null;
```

- [ ] **Step 4: Run to confirm it passes**

Run: `npm run gate -- packages/shared/test/env.test.ts`
Expected: PASS

- [ ] **Step 5: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `chore: set up the workspace`


### Task 2: Connector clients

**Files:**
- Create: `packages/shared/src/gateway.ts`
- Create: `packages/shared/src/gemini.ts`
- Create: `packages/shared/src/deepgram.ts`
- Create: `packages/shared/src/box.ts`
- Test:   `packages/shared/test/services.test.ts`

**Depends on:** Task 1
**Effort:** medium
**Provides:** `@jm/shared/gateway: class Gateway { readonly service: string; constructor(service: string, base: string, fetchLike?: FetchLike); send(path: string, init: RequestInit, timeoutMs: number): Promise<Response>; ok(path: string, init: RequestInit, timeoutMs: number): Promise<Response> }`, `@jm/shared/gateway: type FetchLike = (url: string, init?: RequestInit) => Promise<Response>`, `@jm/shared/gateway: class ServiceError extends Error { readonly service: string; readonly status: number | null; constructor(service: string, status: number | null) }`, `@jm/shared/gemini: const GEMINI_GAP_MS = 5000`, `@jm/shared/gemini: interface Writer { readonly model: string; writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }`, `@jm/shared/gemini: type GeminiApi = "generateContent" | "interactions"`, `@jm/shared/gemini: type JsonSchema = Record<string, unknown>`, `@jm/shared/gemini: class Gemini implements Writer { readonly model: string; constructor(gateway: Gateway, model: string, api: GeminiApi); writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }`, `@jm/shared/gemini: paced(writer: Writer, gapMs?: number): Writer`, `@jm/shared/deepgram: class Deepgram implements Voice, Ears { constructor(gateway: Gateway); speak(text: string): Promise<Uint8Array>; listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string> }`, `@jm/shared/deepgram: const VOICE_MODEL = "aura-2-janus-en"`, `@jm/shared/deepgram: interface Voice { speak(text: string): Promise<Uint8Array> }`, `@jm/shared/deepgram: interface Ears { listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string> }`, `@jm/shared/box: interface Uploaded { id: string; existed: boolean }`, `@jm/shared/box: class Box implements FileCabinet { constructor(gateway: Gateway); list(folderId: string): Promise<BoxItem[]>; download(fileId: string): Promise<Uint8Array>; ensureFolder(parentId: string, name: string): Promise<string>; upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded> }`, `@jm/shared/box: interface FileCabinet { list(folderId: string): Promise<BoxItem[]>; download(fileId: string): Promise<Uint8Array>; ensureFolder(parentId: string, name: string): Promise<string>; upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded> }`, `@jm/shared/box: interface BoxItem { id: string; type: "file" | "folder" | "web_link"; name: string; modifiedAt: string | null }`

Fly's gateway adds each credential, so these clients never send an `Authorization` header. Errors carry a service name and a status, never a response body, so no visitor's words can reach a log.

- [ ] **Step 1: Write the failing test**

`packages/shared/test/services.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { Box } from "@jm/shared/box";
import { Deepgram } from "@jm/shared/deepgram";
import { type FetchLike, Gateway, ServiceError } from "@jm/shared/gateway";
import { Gemini, paced } from "@jm/shared/gemini";

interface Call {
  url: string;
  init: RequestInit;
}

/** Answers each request with the next response, and records what was sent. */
function script(...responses: (Response | Error)[]): { calls: Call[]; fetch: FetchLike } {
  const calls: Call[] = [];
  return {
    calls,
    fetch: async (url, init = {}) => {
      calls.push({ url, init });
      const next = responses.shift();
      if (!next) throw new Error("no more responses");
      if (next instanceof Error) throw next;
      return next;
    },
  };
}
const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status });

describe("the gateway", () => {
  it("never sends a credential, and reports failures without their contents", async () => {
    const { calls, fetch } = script(json({}), json({ secret: "a visitor's words" }, 502), new Error("a visitor's words"));
    const gateway = new Gateway("gemini", "http://sprite.internal/v1/gateway/gemini/abc/", fetch);
    await gateway.ok("x", {}, 1000);
    expect(calls[0]?.url).toBe("http://sprite.internal/v1/gateway/gemini/abc/x");
    expect(new Headers(calls[0]?.init.headers).has("authorization")).toBe(false);
    await expect(gateway.send("x", {}, 1000)).rejects.toThrow(new ServiceError("gemini", 502));
    await expect(gateway.send("x", {}, 1000)).rejects.toThrow("gemini failed");
  });
});

describe("Gemini", () => {
  const answer = { say: "hello" };

  it("reads JSON from generateContent and skips thinking", async () => {
    const { calls, fetch } = script(
      json({ candidates: [{ content: { parts: [{ text: "hmm", thought: true }, { text: JSON.stringify(answer) }] } }] }),
    );
    const gemini = new Gemini(new Gateway("gemini", "http://g", fetch), "gemini-3.5-flash-lite", "generateContent");
    expect(await gemini.writeJson("hi", { type: "object" }, 1000)).toEqual(answer);
    expect(calls[0]?.url).toBe("http://g/v1beta/models/gemini-3.5-flash-lite:generateContent");
  });

  it("reads JSON from interactions", async () => {
    const { calls, fetch } = script(
      json({ steps: [{ type: "thought", text: "hmm" }, { type: "model_output", content: [{ type: "text", text: JSON.stringify(answer) }] }] }),
    );
    const gemini = new Gemini(new Gateway("gemini", "http://g", fetch), "gemini-3.5-flash-lite", "interactions");
    expect(await gemini.writeJson("hi", { type: "object" }, 1000)).toEqual(answer);
    expect(calls[0]?.url).toBe("http://g/v1beta/interactions");
  });

  it("fails cleanly when the answer isn't JSON", async () => {
    const { fetch } = script(json({ candidates: [{ content: { parts: [{ text: "Sure thing!" }] } }] }));
    const gemini = new Gemini(new Gateway("gemini", "http://g", fetch), "m", "generateContent");
    await expect(gemini.writeJson("hi", {}, 1000)).rejects.toBeInstanceOf(ServiceError);
  });
});

describe("pacing Gemini", () => {
  afterEach(() => void vi.useRealTimers());

  it("never starts more than 14 requests in a minute, even when some fail", async () => {
    vi.useFakeTimers();
    const starts: number[] = [];
    const writer = paced({
      model: "m",
      writeJson: async () => {
        starts.push(Date.now());
        if (starts.length % 3 === 0) throw new Error("busy");
      },
    });
    const all = Promise.all(Array.from({ length: 40 }, () => writer.writeJson("", {}, 1).catch(() => undefined)));
    await vi.runAllTimersAsync();
    await all;
    expect(starts).toHaveLength(40);
    for (const start of starts) expect(starts.filter((t) => t >= start && t < start + 60_000).length).toBeLessThan(15);
  });
});

describe("Deepgram", () => {
  it("speaks with Dot's voice", async () => {
    const { calls, fetch } = script(new Response(new Uint8Array([1, 2, 3])));
    expect(await new Deepgram(new Gateway("deepgram", "http://d", fetch)).speak("Hi")).toEqual(new Uint8Array([1, 2, 3]));
    expect(calls[0]?.url).toBe("http://d/v1/speak?model=aura-2-janus-en");
  });

  it("listens with repeated hints and keeps them out of usage records", async () => {
    const { calls, fetch } = script(json({ results: { channels: [{ alternatives: [{ transcript: "seven thirty" }] }] } }));
    const ears = new Deepgram(new Gateway("deepgram", "http://d", fetch));
    expect(await ears.listen(new Uint8Array([1]), "audio/webm", ["dana", "marcus"])).toBe("seven thirty");
    const url = new URL(calls[0]?.url ?? "");
    expect(url.searchParams.getAll("keyterm")).toEqual(["dana", "marcus"]);
    expect(url.searchParams.get("redact_usage")).toBe("true");
  });
});

describe("Box", () => {
  const box = (...responses: Response[]) => {
    const { calls, fetch } = script(...responses);
    return { calls, box: new Box(new Gateway("box", "http://b", fetch)) };
  };
  const page = (entries: unknown[], total = entries.length) => json({ total_count: total, entries });

  it("lists every page", async () => {
    const file = (id: string) => ({ id, type: "file", name: `${id}.docx`, content_modified_at: "2026-12-12T18:04:00-08:00" });
    const { box: b, calls } = box(page([file("1")], 1001), page([file("2")], 1001));
    expect((await b.list("0")).map((item) => item.id)).toEqual(["1", "2"]);
    expect(calls[1]?.url).toContain("offset=1000");
  });

  it("uploads with attributes first and our modified date", async () => {
    const { box: b, calls } = box(json({ entries: [{ id: "77" }] }, 201));
    expect(await b.upload("5", "a.docx", new Uint8Array([1]), "2026-12-12T18:04:00-08:00")).toEqual({ id: "77", existed: false });
    const form = calls[0]?.init.body as FormData;
    expect([...form.keys()]).toEqual(["attributes", "file"]);
    expect(JSON.parse(String(form.get("attributes")))).toEqual({
      name: "a.docx",
      parent: { id: "5" },
      content_modified_at: "2026-12-12T18:04:00-08:00",
    });
  });

  it("finds the file or folder that is already there after a 409", async () => {
    const existing = { id: "9", type: "file", name: "a.docx" };
    expect(await box(json({}, 409), page([existing])).box.upload("5", "a.docx", new Uint8Array([1]))).toEqual({ id: "9", existed: true });
    expect(await box(json({}, 409), page([{ id: "8", type: "folder", name: "X" }])).box.ensureFolder("0", "X")).toBe("8");
  });

  it("does not mistake a full account for a filed document", async () => {
    await expect(box(json({}, 409), page([])).box.upload("5", "a.docx", new Uint8Array([1]))).rejects.toThrow("box failed with 409");
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- packages/shared/test/services.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `packages/shared/src/gateway.ts`**

```ts
export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

/** Carries a code and nothing else, so no visitor's words can end up in a log. */
export class ServiceError extends Error {
  readonly service: string;
  readonly status: number | null;

  constructor(service: string, status: number | null) {
    super(`${service} failed${status === null ? "" : ` with ${status}`}`);
    this.service = service;
    this.status = status;
  }
}

/**
 * One Fly connector, reached from inside a Sprite at its gateway_base_url. The gateway adds the
 * credential, so requests must not carry an Authorization header.
 */
export class Gateway {
  readonly service: string;
  readonly #base: string;
  readonly #fetch: FetchLike;

  constructor(service: string, base: string, fetchLike: FetchLike = fetch) {
    this.service = service;
    this.#base = base.replace(/\/+$/, "");
    this.#fetch = fetchLike;
  }

  /** Any answer below 500 comes back, so callers can handle 404 and 409. */
  async send(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    let response: Response;
    try {
      response = await this.#fetch(`${this.#base}/${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    } catch {
      throw new ServiceError(this.service, null);
    }
    if (response.status >= 500) throw new ServiceError(this.service, response.status);
    return response;
  }

  async ok(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    const response = await this.send(path, init, timeoutMs);
    if (!response.ok) throw new ServiceError(this.service, response.status);
    return response;
  }
}
```

- [ ] **Step 4: Write `packages/shared/src/gemini.ts`**

It can call either of Google's two APIs. The connector proof decides which one the gateway forwards. `paced` keeps requests 5 seconds apart. Google's free tier allows `gemini-3.5-flash-lite` 15 a minute and 500 a day, shared by everything that uses the key.

```ts
import { type Gateway, ServiceError } from "./gateway.ts";

export type GeminiApi = "generateContent" | "interactions";
export type JsonSchema = Record<string, unknown>;

/** Writes words for Dot. Nothing in the merge calls this. */
export interface Writer {
  readonly model: string;
  writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown>;
}

/** 12 requests a minute. Google's free tier allows gemini-3.5-flash-lite 15 a minute and 500 a day. */
export const GEMINI_GAP_MS = 5_000;

/** Spaces out the starts of requests, so a long run of them stays under the limit per minute. */
export function paced(writer: Writer, gapMs = GEMINI_GAP_MS): Writer {
  let next = 0;
  return {
    model: writer.model,
    async writeJson(prompt, schema, timeoutMs) {
      const wait = Math.max(0, next - Date.now());
      next = Date.now() + wait + gapMs;
      if (wait > 0) await new Promise((done) => setTimeout(done, wait));
      return writer.writeJson(prompt, schema, timeoutMs);
    },
  };
}

interface TextPart {
  type?: string;
  text?: string;
  thought?: boolean;
}

/** Collects answer text from either API's response, skipping the model's thinking. */
function answerText(node: unknown): string {
  if (Array.isArray(node)) return node.map(answerText).join("");
  if (typeof node !== "object" || node === null) return "";
  const part = node as TextPart;
  if (part.thought === true || part.type === "thought" || part.type === "user_input") return "";
  if (typeof part.text === "string") return part.text;
  return Object.values(node).map(answerText).join("");
}

export class Gemini implements Writer {
  readonly model: string;
  readonly #gateway: Gateway;
  readonly #api: GeminiApi;

  constructor(gateway: Gateway, model: string, api: GeminiApi) {
    this.#gateway = gateway;
    this.model = model;
    this.#api = api;
  }

  async writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> {
    const [path, body] =
      this.#api === "generateContent"
        ? [
            `v1beta/models/${this.model}:generateContent`,
            {
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } },
                thinkingConfig: { thinkingLevel: "low" },
              },
            },
          ]
        : [
            "v1beta/interactions",
            {
              model: this.model,
              input: prompt,
              response_format: { type: "text", mime_type: "application/json", schema },
            },
          ];
    const response = await this.#gateway.ok(
      path as string,
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
      timeoutMs,
    );
    try {
      const answer = (await response.json()) as Record<string, unknown>;
      return JSON.parse(answerText(answer["candidates"] ?? answer["steps"] ?? answer["outputs"])) as unknown;
    } catch {
      throw new ServiceError("gemini", null);
    }
  }
}
```

- [ ] **Step 5: Write `packages/shared/src/deepgram.ts`**

```ts
import { type Gateway, ServiceError } from "./gateway.ts";

export interface Voice {
  /** MP3 bytes. */
  speak(text: string): Promise<Uint8Array>;
}

export interface Ears {
  /** What was said, or "" if nothing was heard. */
  listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string>;
}

export const VOICE_MODEL = "aura-2-janus-en";

export class Deepgram implements Voice, Ears {
  readonly #gateway: Gateway;

  constructor(gateway: Gateway) {
    this.#gateway = gateway;
  }

  async speak(text: string): Promise<Uint8Array> {
    const response = await this.#gateway.ok(
      `v1/speak?model=${VOICE_MODEL}`,
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) },
      20_000,
    );
    return new Uint8Array(await response.arrayBuffer());
  }

  async listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string> {
    // Hints can come from a visitor's text. redact_usage keeps them out of Deepgram's usage records.
    const query = new URLSearchParams({ model: "nova-3", language: "en", redact_usage: "true" });
    for (const hint of hints) query.append("keyterm", hint);
    const response = await this.#gateway.ok(
      `v1/listen?${query.toString()}`,
      { method: "POST", headers: { "content-type": contentType }, body: audio as Uint8Array<ArrayBuffer> },
      15_000,
    );
    try {
      const body = (await response.json()) as {
        results: { channels: { alternatives: { transcript?: string }[] }[] };
      };
      return body.results.channels[0]?.alternatives[0]?.transcript ?? "";
    } catch {
      throw new ServiceError("deepgram", null);
    }
  }
}
```

- [ ] **Step 6: Write `packages/shared/src/box.ts`**

There is no delete, move, rename or share here, and there must never be. Box answers 409 for a name that exists *and* for a full account, so a 409 only counts as "already filed" if the file is really there.

```ts
import { type Gateway, ServiceError } from "./gateway.ts";

export interface BoxItem {
  id: string;
  type: "file" | "folder" | "web_link";
  name: string;
  modifiedAt: string | null;
}

export interface Uploaded {
  id: string;
  /** True when a file with this name was already there. It is left as it was. */
  existed: boolean;
}

/** Everything the registry can do in Box. There is no delete, move, rename or share. */
export interface FileCabinet {
  list(folderId: string): Promise<BoxItem[]>;
  download(fileId: string): Promise<Uint8Array>;
  ensureFolder(parentId: string, name: string): Promise<string>;
  upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded>;
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PAGE = 1000;

interface Page {
  total_count: number;
  entries: { id: string; type: BoxItem["type"]; name: string; content_modified_at?: string | null }[];
}

export class Box implements FileCabinet {
  readonly #gateway: Gateway;

  constructor(gateway: Gateway) {
    this.#gateway = gateway;
  }

  async list(folderId: string): Promise<BoxItem[]> {
    const items: BoxItem[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const query = `fields=id,type,name,content_modified_at&limit=${PAGE}&offset=${offset}`;
      const response = await this.#gateway.ok(`2.0/folders/${folderId}/items?${query}`, {}, 20_000);
      const page = (await response.json()) as Page;
      for (const entry of page.entries) {
        items.push({ id: entry.id, type: entry.type, name: entry.name, modifiedAt: entry.content_modified_at ?? null });
      }
      if (page.entries.length === 0 || offset + PAGE >= page.total_count) return items;
    }
  }

  async download(fileId: string): Promise<Uint8Array> {
    const response = await this.#gateway.ok(`2.0/files/${fileId}/content`, {}, 30_000);
    return new Uint8Array(await response.arrayBuffer());
  }

  async ensureFolder(parentId: string, name: string): Promise<string> {
    const response = await this.#gateway.send(
      "2.0/folders",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, parent: { id: parentId } }),
      },
      20_000,
    );
    if (response.status === 409) return this.#find(parentId, name, "folder");
    if (!response.ok) throw new ServiceError("box", response.status);
    return ((await response.json()) as { id: string }).id;
  }

  async upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded> {
    const form = new FormData();
    // Box needs "attributes" before "file".
    form.append(
      "attributes",
      JSON.stringify({ name, parent: { id: parentId }, ...(modifiedAt ? { content_modified_at: modifiedAt } : {}) }),
    );
    form.append("file", new Blob([bytes as Uint8Array<ArrayBuffer>], { type: DOCX }), name);
    const response = await this.#gateway.send("upload/files/content", { method: "POST", body: form }, 30_000);
    if (response.status === 409) return { id: await this.#find(parentId, name, "file"), existed: true };
    if (!response.ok) throw new ServiceError("box", response.status);
    const id = ((await response.json()) as { entries?: { id: string }[] }).entries?.[0]?.id;
    if (!id) throw new ServiceError("box", response.status);
    return { id, existed: false };
  }

  /** After a 409. Box also answers 409 when the account is full, and then there is nothing to find. */
  async #find(parentId: string, name: string, type: BoxItem["type"]): Promise<string> {
    const found = (await this.list(parentId)).find((item) => item.type === type && item.name === name);
    if (!found) throw new ServiceError("box", 409);
    return found.id;
  }
}
```

- [ ] **Step 7: Run to confirm it passes**

Run: `npm run gate -- packages/shared/test/services.test.ts`
Expected: PASS

- [ ] **Step 8: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat: add the Gemini, Deepgram and Box clients`


### Task 3: Sprite commands and setup

**Files:**
- Create: `scripts/config.ts`
- Create: `scripts/fly.ts`
- Create: `scripts/setup.ts`
- Test:   `scripts/test/fake-fly.ts`
- Test:   `scripts/test/setup.test.ts`

**Depends on:** Task 1
**Effort:** medium
**Model tier:** top
**Provides:** `scripts/config: const LIMITS: { readonly registry: { readonly FRESH_PER_DAY: "40" }; readonly chapel: { readonly REGISTRY_WAKES: "150"; readonly FILINGS: "200"; readonly FILINGS_PER_VISITOR: "10"; readonly ANSWERS: "400"; readonly ANSWERS_PER_VISITOR: "20" } }`, `scripts/config: const DAILY = "daily-wedding"`, `scripts/config: const CLERK_URL = "http://clerk--registry.sprite.internal"`, `scripts/config: const REGISTRY: { readonly name: "registry"; readonly label: "registry"; readonly idle: "15s"; readonly dollars: "1" }`, `scripts/config: const OWNER_URL = "http://http--registry.sprite.internal"`, `scripts/config: const CHAPEL: { readonly name: "chapel"; readonly label: "chapel"; readonly idle: "30s"; readonly dollars: "3" }`, `scripts/config: const GRANT = "chapel-to-clerk"`, `scripts/config: const HOME = "/home/sprite/app"`, `scripts/fly: openFly(): Fly`, `scripts/fly: interface Ran { code: number; out: string }`, `scripts/fly: const isMain: (url: string) => boolean`, `scripts/fly: loadSettings(): void`, `scripts/fly: class Fly { constructor(run: Run, org: string); try(command: string, ...args: string[]): Ran; must(command: string, ...args: string[]): string; sh(sprite: string, script: string, env?: Record<string, string>, timeout?: string): Ran; mustSh(sprite: string, script: string, env?: Record<string, string>, timeout?: string): string; gateway(sprite: string, service: string): string | null; mustGateway(sprite: string, service: string): string; url(sprite: string): string; serviceUrl(sprite: string, service: string): string; service(sprite: string, name: string, port: number, env: Record<string, string>, command: readonly string[], cwd?: string): void }`, `scripts/fly: type Run = (args: readonly string[]) => Ran`, `scripts/fly: const flyctl: Run`, `scripts/setup: const NODE_SCRIPT: string`, `scripts/setup: setUp(fly: Fly, say: (line: string) => void): void`, `scripts/test/fake-fly: fakeFly(answers?: [RegExp, string | Ran][]): { fly: Fly; commands: string[] }`, `scripts/test/fake-fly: const connected: (service: string) => string`, `scripts/test/fake-fly: const failed: Ran`, `scripts/config: const connectorLabel: (service: string) => string`, `scripts/config: const SHARED_LABEL = "just-merged"`

The only grant in the project is `chapel` to the `clerk` service on `registry`. Never add another, and never grant by name prefix.

- [ ] **Step 1: Write the failing tests**

`scripts/test/fake-fly.ts`:

```ts
import { Fly, type Ran } from "../fly.ts";

/** Answers flyctl commands from a list of patterns, and records every command. The first match wins. */
export function fakeFly(answers: [RegExp, string | Ran][] = []): { fly: Fly; commands: string[] } {
  const commands: string[] = [];
  const fly = new Fly((args) => {
    const command = args.join(" ");
    commands.push(command);
    const answer = answers.find(([pattern]) => pattern.test(command))?.[1] ?? "";
    return typeof answer === "string" ? { code: 0, out: answer } : answer;
  }, "acme");
  return { fly, commands };
}

/** What "connectors find --json" prints for a Sprite that may use the connector. */
export const connected = (service: string): string =>
  JSON.stringify({ match: "connected", connector: { gateway_base_url: `http://sprite.internal/v1/gateway/${service}/conn_1` } });

export const failed: Ran = { code: 1, out: "" };
```

`scripts/test/setup.test.ts`:

```ts
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CHAPEL, connectorLabel, REGISTRY } from "../config.ts";
import { NODE_SCRIPT, setUp } from "../setup.ts";
import { failed, fakeFly } from "./fake-fly.ts";

const quiet = (): void => undefined;

describe("setting up the Sprites", () => {
  it("creates both Sprites with their labels and limits, and one grant", () => {
    const { fly, commands } = fakeFly([[/^sprites url/, failed], [/grants get/, failed]]);
    setUp(fly, quiet);
    expect(commands.filter((c) => !c.includes(" exec ") && !c.startsWith("sprites url"))).toEqual([
      "sprites create -o acme chapel --label chapel --label just-merged --idle-timeout 30s --skip-console",
      "sprites labels add -o acme chapel chapel",
      "sprites labels add -o acme just-merged chapel",
      "sprites config update -o acme chapel --idle-timeout 30s",
      `sprites spend-limit set -o acme chapel ${CHAPEL.dollars}`,
      "sprites create -o acme registry --label registry --label just-merged --idle-timeout 15s --skip-console",
      "sprites labels add -o acme registry registry",
      "sprites labels add -o acme just-merged registry",
      "sprites config update -o acme registry --idle-timeout 15s",
      `sprites spend-limit set -o acme registry ${REGISTRY.dollars}`,
      "sprites grants get -o acme chapel-to-clerk --service clerk",
      "sprites grants create -o acme chapel-to-clerk --service clerk --source-label chapel --target-label registry",
    ]);
  });

  it("names the one label that lets the right Sprites use each connector", () => {
    const { fly, commands } = fakeFly([[/connectors find/, '{"match":"restricted"}']]);
    setUp(fly, quiet);
    const carriers = (service: string): string[] =>
      [CHAPEL.name, REGISTRY.name].filter((sprite) => commands.includes(`sprites labels add -o acme ${connectorLabel(service)} ${sprite}`));
    expect(carriers("gemini")).toEqual(["chapel", "registry"]);
    expect(carriers("deepgram")).toEqual(["chapel", "registry"]);
    expect(carriers("box")).toEqual(["registry"]);
    expect(() => fly.mustGateway("chapel", "gemini")).toThrow('list the label "just-merged" and no other');
    expect(() => fly.mustGateway("registry", "box")).toThrow('list the label "registry" and no other');
  });

  it("creates nothing twice", () => {
    const { fly, commands } = fakeFly();
    setUp(fly, quiet);
    expect(commands.filter((c) => / create /.test(c))).toEqual([]);
  });

  it("keeps the two limits at $4 or less, because passing $5 bills the whole month", () => {
    expect(Number(CHAPEL.dollars) + Number(REGISTRY.dollars)).toBeLessThanOrEqual(4);
  });

  it("stops at the first command that fails", () => {
    const { fly } = fakeFly([[/spend-limit/, failed]]);
    expect(() => setUp(fly, quiet)).toThrow("spend-limit set failed");
  });

  it("installs Node with a script that a plain shell accepts", () => {
    const checked = spawnSync("sh", ["-n"], { input: NODE_SCRIPT, encoding: "utf8" });
    if (checked.error) return; // no sh on this computer
    expect(checked.stderr).toBe("");
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- scripts/test/setup.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `scripts/config.ts`**

```ts
/** Everything about the two Sprites that isn't secret or tied to one account. */
export const CHAPEL = { name: "chapel", label: "chapel", idle: "30s", dollars: "3" } as const;
export const REGISTRY = { name: "registry", label: "registry", idle: "15s", dollars: "1" } as const;
/** Both Sprites carry this one as well. */
export const SHARED_LABEL = "just-merged";
/** The one label a connector lists. Fly admits only Sprites that carry every label listed, so never list two. */
export const connectorLabel = (service: string): string => (service === "box" ? REGISTRY.label : SHARED_LABEL);
export const GRANT = "chapel-to-clerk";
export const DAILY = "daily-wedding";

/** Where the app lives on each Sprite. */
export const HOME = "/home/sprite/app";
export const CLERK_URL = "http://clerk--registry.sprite.internal";
export const OWNER_URL = "http://http--registry.sprite.internal";

/** Daily limits, from section 5.2 of the spec. */
export const LIMITS = {
  registry: { FRESH_PER_DAY: "40" },
  chapel: {
    REGISTRY_WAKES: "150",
    FILINGS: "200",
    FILINGS_PER_VISITOR: "10",
    ANSWERS: "400",
    ANSWERS_PER_VISITOR: "20",
  },
} as const;
```

- [ ] **Step 4: Write `scripts/fly.ts`**

```ts
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { connectorLabel } from "./config.ts";

export interface Ran {
  code: number;
  out: string;
}
export type Run = (args: readonly string[]) => Ran;

/** Reads .env into the environment, if there is one. */
export function loadSettings(): void {
  if (existsSync(".env")) process.loadEnvFile(".env");
}

export const flyctl: Run = (args) => {
  const ran = spawnSync("flyctl", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 });
  if (ran.error) throw new Error("flyctl didn't run. Install v0.5.39 or later and open a new terminal.");
  return { code: ran.status ?? 1, out: ran.stdout };
};

/** `fly sprites` commands for one organization. */
export class Fly {
  readonly #run: Run;
  readonly #org: string;

  constructor(run: Run, org: string) {
    this.#run = run;
    this.#org = org;
  }

  try(command: string, ...args: string[]): Ran {
    return this.#run(["sprites", ...command.split(" "), "-o", this.#org, ...args]);
  }

  must(command: string, ...args: string[]): string {
    const { code, out } = this.try(command, ...args);
    if (code !== 0) throw new Error(`fly sprites ${command} failed with ${code}\n${out}`);
    return out;
  }

  /** Runs a shell script in a Sprite. */
  sh(sprite: string, script: string, env: Record<string, string> = {}, timeout = "5m"): Ran {
    const settings = Object.entries(env).flatMap(([name, value]) => ["-e", `${name}=${value}`]);
    return this.try("exec", "-s", sprite, "--no-port-forward", "--timeout", timeout, ...settings, "--", "sh", "-lc", script);
  }

  mustSh(sprite: string, script: string, env: Record<string, string> = {}, timeout = "5m"): string {
    const { code, out } = this.sh(sprite, script, env, timeout);
    if (code !== 0) throw new Error(`a command on ${sprite} failed with ${code}\n${out}`);
    return out;
  }

  /** The connector's address inside this Sprite, or null when the Sprite may not use it. */
  gateway(sprite: string, service: string): string | null {
    const { out } = this.try("connectors find", "-s", sprite, service, "--json");
    try {
      const found = JSON.parse(out) as { match?: string; connector?: { gateway_base_url?: string } };
      return found.match === "connected" ? (found.connector?.gateway_base_url ?? null) : null;
    } catch {
      return null;
    }
  }

  mustGateway(sprite: string, service: string): string {
    const url = this.gateway(sprite, service);
    if (!url) throw new Error(`${sprite} can't use the ${service} connector. On its page in the Fly dashboard, list the label "${connectorLabel(service)}" and no other.`);
    return url;
  }

  /** The Sprite's https address. */
  url(sprite: string): string {
    const url = /https:\/\/[^\s"]+/.exec(this.must("url", sprite))?.[0];
    if (!url) throw new Error(`no address for ${sprite}`);
    return url.replace(/\/$/, "");
  }

  /** The address Fly gives any service other than "http". It is private unless someone makes it public. */
  serviceUrl(sprite: string, service: string): string {
    return `https://${service}--${sprite}--default--${this.#org}.sprites.app`;
  }

  service(sprite: string, name: string, port: number, env: Record<string, string>, command: readonly string[], cwd?: string): void {
    this.must(
      "services register",
      "-s",
      sprite,
      name,
      "--port",
      String(port),
      ...(cwd ? ["--cwd", cwd] : []),
      ...Object.entries(env).flatMap(([key, value]) => ["--env", `${key}=${value}`]),
      ...(command.length > 0 ? ["--restart", "always", "--", ...command] : []),
    );
  }
}

export function openFly(): Fly {
  loadSettings();
  const org = process.env["FLY_ORG"];
  if (!org) throw new Error("put FLY_ORG in .env");
  return new Fly(flyctl, org);
}

/** True when a script was started directly, not imported by a test. */
export const isMain = (url: string): boolean =>
  fileURLToPath(url).toLowerCase() === resolve(process.argv[1] ?? "").toLowerCase();
```

- [ ] **Step 5: Write `scripts/setup.ts`**

It is safe to run again: it creates only what is missing. Fly doesn't document the base image's Node version, so the script checks it and installs a verified Node 22 only if needed.

```ts
import { CHAPEL, GRANT, HOME, REGISTRY, SHARED_LABEL } from "./config.ts";
import { type Fly, isMain, openFly } from "./fly.ts";

/** Links ~/app/node to a Node of 22 or later, installing one only if the Sprite has none. */
export const NODE_SCRIPT = `set -e
mkdir -p ${HOME}/data
cd ${HOME}
if [ "$(node -p 'Number(process.versions.node.split(".")[0]) >= 22' 2>/dev/null)" = true ]; then
  ln -sfn "$(node -p process.execPath)" node
elif [ ! -x runtime/bin/node ]; then
  case "$(uname -m)" in x86_64) cpu=x64 ;; *) cpu=arm64 ;; esac
  from=https://nodejs.org/dist/latest-v22.x
  line=$(curl -fsSL $from/SHASUMS256.txt | grep "linux-$cpu.tar.gz$")
  file=\${line##* }
  curl -fsSL -o "$file" "$from/$file"
  echo "$line" | sha256sum -c -
  mkdir -p runtime
  tar -xzf "$file" -C runtime --strip-components=1
  rm "$file"
  ln -sfn runtime/bin/node node
fi
./node --version`;

/** Creates the two Sprites and the one grant between them. Safe to repeat. */
export function setUp(fly: Fly, say: (line: string) => void): void {
  for (const sprite of [CHAPEL, REGISTRY]) {
    if (fly.try("url", sprite.name).code !== 0) {
      fly.must("create", sprite.name, "--label", sprite.label, "--label", SHARED_LABEL, "--idle-timeout", sprite.idle, "--skip-console");
    }
    for (const label of [sprite.label, SHARED_LABEL]) fly.must("labels add", label, sprite.name);
    fly.must("config update", sprite.name, "--idle-timeout", sprite.idle);
    fly.must("spend-limit set", sprite.name, sprite.dollars);
    say(`${sprite.name}: ready, stops at $${sprite.dollars} a month, Node ${fly.mustSh(sprite.name, NODE_SCRIPT, {}, "10m").trim().split("\n").at(-1)}`);
  }
  if (fly.try("grants get", GRANT, "--service", "clerk").code !== 0) {
    fly.must("grants create", GRANT, "--service", "clerk", "--source-label", CHAPEL.label, "--target-label", REGISTRY.label);
  }
  say(`grant: ${CHAPEL.name} may call clerk on ${REGISTRY.name}`);
}

if (isMain(import.meta.url)) setUp(openFly(), console.log);
```

- [ ] **Step 6: Run to confirm it passes**

Run: `npm run gate -- scripts/test/setup.test.ts`
Expected: PASS

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat: script the two Sprites, their limits and the one grant`


### Task 4: Connector proof scripts

**Files:**
- Create: `scripts/bundle.ts`
- Create: `scripts/probe.ts`
- Create: `scripts/proof.ts`
- Test:   `scripts/test/proof.test.ts`

**Depends on:** Task 1, Task 2, Task 3
**Effort:** high
**Model tier:** top
**Provides:** `scripts/bundle: const bundle: (entryPoints: Record<string, string>, outdir: string) => Promise<import("esbuild").BuildResult<{ entryPoints: Record<string, string>; outdir: string; bundle: true; platform: "node"; target: string; format: "esm"; outExtension: { ".js": string }; logLevel: "warning" }>>`, `scripts/proof: const MUST_PASS: number[]`, `scripts/proof: type Verdict = "PASS" | "FAIL" | "PENDING"`, `scripts/proof: interface Row { verdict: Verdict; detail: string }`, `scripts/proof: const REPORT = "docs/gates/connector-proof.md"`, `scripts/proof: type Visit = (url: string, headers: Record<string, string>) => Promise<Record<string, string>>`, `scripts/proof: trustedHeaders(visit: Visit, url: string): Promise<string[]>`, `scripts/proof: prove(fly: Fly, model: string, visit: Visit, say: (line: string) => void): Promise<Rows>`, `scripts/proof: readReport(markdown: string): Rows`, `scripts/proof: const writeReport: (rows: Rows, when: Date) => string`, `scripts/proof: type Rows = Record<number, Row>`, `scripts/proof: const problems: (rows: Rows) => string[]`, `scripts/proof: const CHECKS: Record<number, string>`
**Requires:** `@jm/shared/box: class Box implements FileCabinet { constructor(gateway: Gateway); list(folderId: string): Promise<BoxItem[]>; download(fileId: string): Promise<Uint8Array>; ensureFolder(parentId: string, name: string): Promise<string>; upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded> }`, `@jm/shared/deepgram: class Deepgram implements Voice, Ears { constructor(gateway: Gateway); speak(text: string): Promise<Uint8Array>; listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string> }`, `@jm/shared/env: need(name: string): string`, `@jm/shared/gateway: class Gateway { readonly service: string; constructor(service: string, base: string, fetchLike?: FetchLike); send(path: string, init: RequestInit, timeoutMs: number): Promise<Response>; ok(path: string, init: RequestInit, timeoutMs: number): Promise<Response> }`, `@jm/shared/gemini: class Gemini implements Writer { readonly model: string; constructor(gateway: Gateway, model: string, api: GeminiApi); writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }`, `@jm/shared/gemini: type GeminiApi = "generateContent" | "interactions"`, `scripts/config: const CHAPEL: { readonly name: "chapel"; readonly label: "chapel"; readonly idle: "30s"; readonly dollars: "3" }`, `scripts/config: const CLERK_URL = "http://clerk--registry.sprite.internal"`, `scripts/config: const HOME = "/home/sprite/app"`, `scripts/config: const OWNER_URL = "http://http--registry.sprite.internal"`, `scripts/config: const REGISTRY: { readonly name: "registry"; readonly label: "registry"; readonly idle: "15s"; readonly dollars: "1" }`, `scripts/fly: class Fly { constructor(run: Run, org: string); try(command: string, ...args: string[]): Ran; must(command: string, ...args: string[]): string; sh(sprite: string, script: string, env?: Record<string, string>, timeout?: string): Ran; mustSh(sprite: string, script: string, env?: Record<string, string>, timeout?: string): string; gateway(sprite: string, service: string): string | null; mustGateway(sprite: string, service: string): string; url(sprite: string): string; serviceUrl(sprite: string, service: string): string; service(sprite: string, name: string, port: number, env: Record<string, string>, command: readonly string[], cwd?: string): void }`, `scripts/fly: const isMain: (url: string) => boolean`, `scripts/fly: openFly(): Fly`, `scripts/test/fake-fly: const connected: (service: string) => string`, `scripts/test/fake-fly: const failed: Ran`, `scripts/test/fake-fly: fakeFly(answers?: [RegExp, string | Ran][]): { fly: Fly; commands: string[] }`

`probe.ts` runs on a Sprite and uses the same clients as the finished app. `proof.ts` runs here and writes the report. The report will be public, so it must hold no address, link or account name; a test checks that.

From earlier tasks, exactly as they are:

```ts
// @jm/shared/box
class Box implements FileCabinet { constructor(gateway: Gateway); list(folderId: string): Promise<BoxItem[]>; download(fileId: string): Promise<Uint8Array>; ensureFolder(parentId: string, name: string): Promise<string>; upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded> }
// @jm/shared/deepgram
class Deepgram implements Voice, Ears { constructor(gateway: Gateway); speak(text: string): Promise<Uint8Array>; listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string> }
// @jm/shared/env
need(name: string): string
// @jm/shared/gateway
class Gateway { readonly service: string; constructor(service: string, base: string, fetchLike?: FetchLike); send(path: string, init: RequestInit, timeoutMs: number): Promise<Response>; ok(path: string, init: RequestInit, timeoutMs: number): Promise<Response> }
// @jm/shared/gemini
class Gemini implements Writer { readonly model: string; constructor(gateway: Gateway, model: string, api: GeminiApi); writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> }
type GeminiApi = "generateContent" | "interactions"
// scripts/config
const CHAPEL: { readonly name: "chapel"; readonly label: "chapel"; readonly idle: "30s"; readonly dollars: "3" }
const CLERK_URL = "http://clerk--registry.sprite.internal"
const HOME = "/home/sprite/app"
const OWNER_URL = "http://http--registry.sprite.internal"
const REGISTRY: { readonly name: "registry"; readonly label: "registry"; readonly idle: "15s"; readonly dollars: "1" }
// scripts/fly
class Fly { constructor(run: Run, org: string); try(command: string, ...args: string[]): Ran; must(command: string, ...args: string[]): string; sh(sprite: string, script: string, env?: Record<string, string>, timeout?: string): Ran; mustSh(sprite: string, script: string, env?: Record<string, string>, timeout?: string): string; gateway(sprite: string, service: string): string | null; mustGateway(sprite: string, service: string): string; url(sprite: string): string; serviceUrl(sprite: string, service: string): string; service(sprite: string, name: string, port: number, env: Record<string, string>, command: readonly string[], cwd?: string): void }
const isMain: (url: string) => boolean
openFly(): Fly
// scripts/test/fake-fly
const connected: (service: string) => string
const failed: Ran
fakeFly(answers?: [RegExp, string | Ran][]): { fly: Fly; commands: string[] }
```

- [ ] **Step 1: Write the failing test**

`scripts/test/proof.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { problems, prove, readReport, type Rows, trustedHeaders, writeReport } from "../proof.ts";
import { connected, failed, fakeFly } from "./fake-fly.ts";

const quiet = (): void => undefined;
const visit = async (_: string, sent: Record<string, string>) => ({
  host: "chapel.example",
  "x-forwarded-for": sent["x-forwarded-for"] ? `${sent["x-forwarded-for"]}, 198.51.100.4` : "198.51.100.4",
  "fly-client-ip": "198.51.100.4",
});
const good: Parameters<typeof fakeFly>[0] = [
  [/connectors find -o acme -s chapel box/, JSON.stringify({ match: "restricted" })],
  [/connectors find .* gemini/, connected("gemini")],
  [/connectors find .* deepgram/, connected("deepgram")],
  [/connectors find .* box/, connected("box")],
  [/probe\.mjs gemini/, '{"ok":true,"works":["interactions"]}'],
  [/probe\.mjs deepgram/, '{"ok":true,"heard":"Keep both of them, please."}'],
  [/-s registry .*probe\.mjs box/, '{"ok":true,"rootId":"77","fileId":"8","keptDate":true}'],
  [/-s chapel .*probe\.mjs box/, '{"ok":false,"error":"box failed with 403"}'],
  [/-s chapel .*curl .*clerk--registry/, '{"ok":true,"rootId":"77","fileId":"9"}'],
  [/-s registry .*curl .*127/, '{"ok":true,"page":"Just Merged owner page"}'],
  [/-s chapel .*curl .*http--registry/, failed],
  [/sprites url/, "https://chapel-x1.sprites.app/\n"],
];

describe("the connector proof", () => {
  it("passes when every check does, once the two done by hand are marked", async () => {
    const { fly, commands } = fakeFly(good);
    const said: string[] = [];
    const rows = await prove(fly, "gemini-3.5-flash-lite", visit, (line) => said.push(line));
    expect(problems(rows).map((p) => p[0])).toEqual(["6", "7"]);
    expect(said.join("\n")).toContain("BOX_ROOT_ID=77");
    expect(said.join("\n")).toContain("your address is 198.51.100.4.");
    expect(said.join("\n")).toContain("VISITOR_HEADER=fly-client-ip");
    const cold = commands.indexOf("sprites stop -o acme registry --cold");
    expect(commands.findIndex((c) => c.includes("clerk--registry"))).toBeGreaterThan(cold);
    const byHand: Rows = { 6: { verdict: "PASS", detail: "signed in" }, 7: { verdict: "FAIL", detail: "a link per folder" } };
    expect(problems({ ...rows, ...byHand })).toEqual([]);
  });

  it.each<[string, [RegExp, string], string]>([
    ["chapel can use Box", [/-s chapel box/, connected("box")], "3"],
    ["Box answers chapel anyway", [/-s chapel .*probe\.mjs box/, '{"ok":true}'], "3"],
    ["the clerk can't be reached", [/clerk--registry/, "access denied"], "4"],
    ["chapel can open the owner page", [/http--registry/, "Just Merged owner page"], "5"],
  ])("fails when %s", async (_, wrong, id) => {
    const rows = await prove(fakeFly([wrong, ...good]).fly, "m", visit, quiet);
    expect(rows[Number(id)]?.verdict).toBe("FAIL");
    expect(problems(rows).some((p) => p.startsWith(id))).toBe(true);
  });

  it("trusts only a header that a visitor can't forge", async () => {
    expect(await trustedHeaders(visit, "https://x")).toEqual(["fly-client-ip"]);
    expect(await trustedHeaders(async () => ({ host: "x" }), "https://x")).toEqual([]);
  });

  it("writes a report it can read back, with no address in it", async () => {
    const rows = await prove(fakeFly(good).fly, "m", visit, quiet);
    const markdown = writeReport(rows, new Date(0));
    expect(readReport(markdown)[1]).toEqual(rows[1]);
    expect(readReport(markdown)[6]?.verdict).toBe("PENDING");
    for (const secret of ["198.51.100.4", "conn_1", "sprites.app", "acme"]) expect(markdown).not.toContain(secret);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- scripts/test/proof.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `scripts/bundle.ts`**

```ts
import { build } from "esbuild";

/** Bundles server files. Nothing has to be installed on the Sprite but Node. */
export const bundle = (entryPoints: Record<string, string>, outdir: string) =>
  build({
    entryPoints,
    outdir,
    bundle: true,
    platform: "node",
    target: "node22",
    format: "esm",
    outExtension: { ".js": ".mjs" },
    logLevel: "warning",
  });
```

- [ ] **Step 4: Write `scripts/probe.ts`**

```ts
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Box } from "@jm/shared/box";
import { Deepgram } from "@jm/shared/deepgram";
import { need } from "@jm/shared/env";
import { Gateway } from "@jm/shared/gateway";
import { Gemini, type GeminiApi } from "@jm/shared/gemini";

/**
 * Runs on a Sprite, started by proof.ts, before the real servers exist:  node probe.mjs <job>
 * It uses the same connector clients as the finished app.
 */
const FOLDER = "Connector proof";
const DATED = "2026-12-01T09:00:00-08:00";
const box = (): Box => new Box(new Gateway("box", need("BOX_GATEWAY")));

/** Files one small text document in Box, as a filed wedding will be. */
async function fileOne(): Promise<{ rootId: string; fileId: string; name: string }> {
  const rootId = await box().ensureFolder("0", "Just Merged");
  const folderId = await box().ensureFolder(rootId, FOLDER);
  const name = `Proof ${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
  const { id } = await box().upload(folderId, name, new TextEncoder().encode("Two files walked into a chapel.\n"), DATED);
  return { rootId, fileId: id, name };
}

const answer = (response: ServerResponse, status: number, body: unknown): void => {
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
};

function listen(port: number, handle: (request: IncomingMessage, response: ServerResponse) => Promise<void>): void {
  createServer((request, response) => {
    handle(request, response).catch((error: unknown) => answer(response, 503, { error: String(error) }));
  }).listen(port, "0.0.0.0");
}

const JOBS: Record<string, () => Promise<unknown>> = {
  async gemini() {
    const schema = { type: "object", properties: { toast: { type: "string" } }, required: ["toast"] };
    const works: string[] = [];
    const failures: string[] = [];
    for (const api of ["generateContent", "interactions"] as GeminiApi[]) {
      try {
        const gemini = new Gemini(new Gateway("gemini", need("GEMINI_GATEWAY")), need("GEMINI_MODEL"), api);
        const said = (await gemini.writeJson("Write a five-word wedding toast to two text files.", schema, 60_000)) as { toast?: unknown };
        if (typeof said.toast === "string") works.push(api);
        else failures.push(`${api}: no toast`);
      } catch (error) {
        failures.push(`${api}: ${String(error)}`);
      }
    }
    return { ok: works.length > 0, works, failures };
  },

  async deepgram() {
    const deepgram = new Deepgram(new Gateway("deepgram", need("DEEPGRAM_GATEWAY")));
    const spoken = await deepgram.speak("Keep both of them, please.");
    const heard = await deepgram.listen(spoken, "audio/mpeg", ["both"]);
    return { ok: /\bboth\b/i.test(heard), bytes: spoken.length, heard };
  },

  async box() {
    const { rootId, fileId, name } = await fileOne();
    const folder = (await box().list(rootId)).find((item) => item.name === FOLDER);
    const file = folder && (await box().list(folder.id)).find((item) => item.id === fileId);
    const text = new TextDecoder().decode(await box().download(fileId));
    return {
      ok: text.startsWith("Two files") && file?.name === name,
      rootId,
      fileId,
      keptDate: file?.modifiedAt ? Date.parse(file.modifiedAt) === Date.parse(DATED) : false,
    };
  },

  /** The registry's clerk, in miniature: one call files one document. */
  async clerk() {
    listen(8081, async (_, response) => answer(response, 200, { ok: true, ...(await fileOne()) }));
  },

  /** Something on the owner page's port, so that being kept out of it means something. */
  async owner() {
    listen(8080, async (request, response) => {
      const host = request.headers["x-forwarded-host"] ?? request.headers.host;
      answer(response, 200, { ok: true, page: "Just Merged owner page", host });
    });
  },

  /** Shows a caller their own request headers. */
  async headers() {
    listen(8080, async (request, response) => answer(response, 200, request.headers));
  },
};

const job = JOBS[process.argv[2] ?? ""];
if (!job) throw new Error("unknown job");
const result = await job().catch((error: unknown) => ({ ok: false, error: String(error) }));
if (result) console.log(JSON.stringify(result));
```

- [ ] **Step 5: Write `scripts/proof.ts`**

```ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { bundle } from "./bundle.ts";
import { CHAPEL, CLERK_URL, HOME, OWNER_URL, REGISTRY } from "./config.ts";
import { type Fly, isMain, openFly } from "./fly.ts";

export const REPORT = "docs/gates/connector-proof.md";
export const CHECKS: Record<number, string> = {
  1: "Gemini answers through the connector on both Sprites",
  2: "Deepgram speaks and transcribes through the connector on both Sprites",
  3: "Box lists, downloads, makes a folder and uploads from registry, and refuses chapel",
  4: "chapel calls clerk, and a file lands in Box, from a cold stop",
  5: "chapel can't reach the owner page",
  6: "By hand: the owner page opens after signing in to Fly, and turns away a signed-out browser",
  7: "By hand: one view-only link opens the files in subfolders while signed out",
  8: "Box keeps the modified date we set",
  9: "Which request header carries a visitor's address",
};
/** Nothing that depends on these is built until they pass. */
export const MUST_PASS = [1, 2, 3, 4, 5, 6];

export type Verdict = "PASS" | "FAIL" | "PENDING";
export interface Row {
  verdict: Verdict;
  detail: string;
}
export type Rows = Record<number, Row>;
/** Fetches a page from this computer, as a visitor would. */
export type Visit = (url: string, headers: Record<string, string>) => Promise<Record<string, string>>;

const cell = (text: string): string => text.replace(/\s+/g, " ").replaceAll("|", "/").trim();

export function readReport(markdown: string): Rows {
  const rows: Rows = {};
  for (const [, id, , verdict, detail] of markdown.matchAll(/^\| (\d) \| ([^|]*) \| (PASS|FAIL|PENDING) \| ([^|]*) \|$/gm)) {
    rows[Number(id)] = { verdict: verdict as Verdict, detail: (detail ?? "").trim() };
  }
  return rows;
}

export const writeReport = (rows: Rows, when: Date): string =>
  [
    "# Connector proof",
    "",
    `Last run ${when.toISOString()} with \`npm run proof\`. Checks 6 and 7 are done by hand in a browser.`,
    "",
    "| # | Check | Result | What happened |",
    "|---|---|---|---|",
    ...Object.entries(CHECKS).map(([id, check]) => {
      const row = rows[Number(id)] ?? { verdict: "PENDING", detail: "not run" };
      return `| ${id} | ${check} | ${row.verdict} | ${cell(row.detail)} |`;
    }),
    "",
  ].join("\n");

/** What still stops the build. Checks 7 to 9 have a fallback, so they only have to be answered. */
export const problems = (rows: Rows): string[] =>
  Object.keys(CHECKS)
    .map(Number)
    .filter((id) => {
      const verdict = rows[id]?.verdict ?? "PENDING";
      return verdict === "PENDING" || (verdict === "FAIL" && MUST_PASS.includes(id));
    })
    .map((id) => `${id}. ${CHECKS[id]}: ${rows[id]?.verdict ?? "PENDING"}`);

/** Headers whose value looks like an address, and doesn't change when a visitor lies about it. */
export async function trustedHeaders(visit: Visit, url: string): Promise<string[]> {
  const looksLikeAddress = (value: string): boolean => /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f]*:[0-9a-f:]+)$/i.test(value.split(",")[0]?.trim() ?? "");
  const honest = await visit(url, {});
  const names = Object.keys(honest).filter((name) => looksLikeAddress(honest[name] ?? ""));
  if (names.length === 0) return [];
  const forged = await visit(url, Object.fromEntries(names.map((name) => [name, "203.0.113.7"])));
  return names.filter((name) => looksLikeAddress(forged[name] ?? "") && !(forged[name] ?? "").startsWith("203.0.113.7"));
}

/** Runs every check that needs no hands. The report never holds an address, a link or an account name. */
export async function prove(fly: Fly, model: string, visit: Visit, say: (line: string) => void): Promise<Rows> {
  const rows: Rows = {};
  const record = (id: number, ok: boolean, detail: string): void => {
    rows[id] = { verdict: ok ? "PASS" : "FAIL", detail };
    say(`${id}. ${rows[id].verdict}  ${CHECKS[id]}: ${detail}`);
  };
  const probe = (sprite: string, job: string, env: Record<string, string>): Record<string, unknown> => {
    const { out } = fly.sh(sprite, `cd ${HOME} && ./node probe.mjs ${job}`, env);
    try {
      return JSON.parse(out.trim().split("\n").at(-1) ?? "") as Record<string, unknown>;
    } catch {
      return { ok: false, error: "no answer" };
    }
  };
  const both = [CHAPEL.name, REGISTRY.name];

  for (const sprite of both) {
    fly.must("file push", "-s", sprite, "dist/probe/probe.mjs", "/tmp/probe.mjs");
    fly.mustSh(sprite, `cp /tmp/probe.mjs ${HOME}/probe.mjs`);
  }

  const gemini = both.map((sprite) => {
    const gateway = fly.gateway(sprite, "gemini");
    return gateway ? probe(sprite, "gemini", { GEMINI_GATEWAY: gateway, GEMINI_MODEL: model }) : { ok: false, error: "no access" };
  });
  record(1, gemini.every((r) => r["ok"]), gemini.map((r, i) => `${both[i]}: ${r["ok"] ? `works with ${String(r["works"])}` : JSON.stringify(r)}`).join("; "));

  const deepgram = both.map((sprite) => {
    const gateway = fly.gateway(sprite, "deepgram");
    return gateway ? probe(sprite, "deepgram", { DEEPGRAM_GATEWAY: gateway }) : { ok: false, error: "no access" };
  });
  record(2, deepgram.every((r) => r["ok"]), deepgram.map((r, i) => `${both[i]}: ${r["ok"] ? `heard "${String(r["heard"])}"` : JSON.stringify(r)}`).join("; "));

  const boxGateway = fly.gateway(REGISTRY.name, "box");
  if (!boxGateway) {
    record(3, false, "registry has no access to Box");
    record(4, false, "needs check 3");
    record(8, false, "needs check 3");
  } else {
    const filed = probe(REGISTRY.name, "box", { BOX_GATEWAY: boxGateway });
    // Try Box's address from the chapel too, in case the lookup only hides it.
    const sneaked = probe(CHAPEL.name, "box", { BOX_GATEWAY: boxGateway });
    const refused = fly.gateway(CHAPEL.name, "box") === null && sneaked["ok"] !== true;
    record(3, filed["ok"] === true && refused, `registry: ${filed["ok"] ? "all four worked" : JSON.stringify(filed)}; chapel: ${refused ? "refused" : "NOT refused"}`);
    record(8, filed["keptDate"] === true, filed["keptDate"] ? "the date came back unchanged" : "the date changed, so store which file is newer in the booking");
    if (filed["rootId"]) say(`Put this in .env:  BOX_ROOT_ID=${String(filed["rootId"])}`);

    fly.service(REGISTRY.name, "clerk", 8081, { BOX_GATEWAY: boxGateway }, [`${HOME}/node`, `${HOME}/probe.mjs`, "clerk"]);
    fly.must("stop", REGISTRY.name, "--cold");
    const started = Date.now();
    const called = fly.sh(CHAPEL.name, `curl -sS -m 90 -X POST ${CLERK_URL}/file`);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    const landed = called.code === 0 && called.out.includes('"fileId"');
    record(4, landed, landed ? `filed in ${seconds} s, waking included` : `no file: ${called.out.slice(0, 200)}`);
  }

  fly.service(REGISTRY.name, "http", 8080, {}, [`${HOME}/node`, `${HOME}/probe.mjs`, "owner"]);
  const inside = fly.mustSh(REGISTRY.name, "curl -sS --retry 10 --retry-delay 1 --retry-connrefused http://127.0.0.1:8080/");
  const crossed = fly.sh(CHAPEL.name, `curl -sS -m 20 ${OWNER_URL}/`);
  const kept = inside.includes("owner page") && !crossed.out.includes("owner page");
  record(5, kept, kept ? "the page is up, and chapel was refused" : "chapel reached it, or it wasn't up");

  fly.service(CHAPEL.name, "http", 8080, {}, [`${HOME}/node`, `${HOME}/probe.mjs`, "headers"]);
  fly.must("config update", CHAPEL.name, "--url-auth", "public");
  try {
    const trusted = await trustedHeaders(visit, fly.url(CHAPEL.name));
    record(9, trusted.length > 0, trusted.length > 0 ? `can't be forged: ${trusted.join(", ")}` : "none can be trusted, so only the limits for everyone apply");
    if (trusted[0]) {
      const mine = (await visit(fly.url(CHAPEL.name), {}))[trusted[0]];
      say(`It says your address is ${mine}. If that really is this computer's public address, put this in .env:  VISITOR_HEADER=${trusted[0]}`);
    }
  } catch {
    record(9, false, "the public address didn't answer");
  }
  say(`\nCheck 6 by hand: open ${fly.url(REGISTRY.name)} in your browser, then in a private window.`);
  return rows;
}

const visitFor = async (url: string, headers: Record<string, string>): Promise<Record<string, string>> => {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(90_000) });
  return (await response.json()) as Record<string, string>;
};

if (isMain(import.meta.url)) {
  const saved = existsSync(REPORT) ? readReport(readFileSync(REPORT, "utf8")) : {};
  const [command, id, verdict, ...note] = process.argv.slice(2);
  let rows = saved;
  if (command === "mark") {
    // npm run proof -- mark 6 PASS "signed in, and a private window was sent to sign in"
    if (!["6", "7"].includes(id ?? "") || !["PASS", "FAIL"].includes(verdict ?? "")) throw new Error("mark 6 or 7, PASS or FAIL");
    rows = { ...saved, [Number(id)]: { verdict: verdict as Verdict, detail: note.join(" ") || "done by hand" } };
  } else if (command !== "check") {
    const fly = openFly();
    await bundle({ probe: "scripts/probe.ts" }, "dist/probe");
    rows = { ...saved, ...(await prove(fly, process.env["GEMINI_MODEL"] ?? "gemini-3.5-flash-lite", visitFor, console.log)) };
  }
  if (command !== "check") {
    mkdirSync("docs/gates", { recursive: true });
    writeFileSync(REPORT, writeReport(rows, new Date()));
  }
  const left = problems(rows);
  console.log(left.length === 0 ? "CONNECTOR PROOF: PASS" : `CONNECTOR PROOF: not yet\n${left.join("\n")}`);
  if (command === "check") process.exitCode = left.length === 0 ? 0 : 1;
}
```

- [ ] **Step 6: Run to confirm it passes**

Run: `npm run gate -- scripts/test/proof.test.ts`
Expected: PASS

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat: add the connector proof`


### Task 5: Create the Sprites and grant the connectors

**Files:**
- none: this task changes nothing in the repo

**Depends on:** Task 3
**Effort:** medium
**Model tier:** top

> **Human gate.** The user does this, or says yes to each step as it comes. Nothing here runs unattended.

Nothing in the repo changes. `.env` stays on this computer.

- [ ] **Step 1: Install flyctl and sign in**

In PowerShell. Never install the old `sprite` command: it doesn't work with Sprites 2.

```powershell
iwr https://fly.io/install.ps1 -useb | iex
```

Open a new terminal. `flyctl version` must say 0.5.39 or later. Then run `flyctl auth login`; the user signs in on the browser page it opens.

- [ ] **Step 2: Fill in the organization**

Copy `.env.example` to `.env`. `flyctl orgs list` shows the organization's short name. Put it in `FLY_ORG`.

- [ ] **Step 3: Check that Sprites 2 is on**

The user opens the organization's **Settings** in Fly's dashboard. If the **Sprites** section offers **Turn on Sprites 2**, turn it on: without it, an older organization still gets Sprites 1, where none of this works. The card is already on file (tollgate row C1).

- [ ] **Step 4: Create the Sprites**

Run `npm run sprites`. It creates `chapel` and `registry`, gives each its own label and the shared label `just-merged`, sets their idle times and spend limits ($3 and $1), makes sure Node 22 is there, and adds the one grant.

- [ ] **Step 5: Grant the connectors**

The user does this in Fly's dashboard, on each connector's page, and presses **Save** on each. Turn off **Allow all sprites** on all three, because it overrides the labels. Grant by **label**, never by name or prefix. **List exactly one label on each connector:** Fly admits only Sprites that carry every label listed, so listing both `chapel` and `registry` would admit neither.

| Connector | The one label to list | Who that admits |
|---|---|---|
| Box | `registry` | `registry` only |
| Google Gemini | `just-merged` | both Sprites |
| Deepgram | `just-merged` | both Sprites |

- [ ] **Step 6: Check it**

Run: `npm run sprites`
Expected: grant: chapel may call clerk on registry

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**

There is nothing to commit. If the run changed no file, the task is done without one.
Message: `chore: create the Sprites`


### Task 6: Run the connector proof

**Files:**
- Create: `docs/gates/connector-proof.md`

**Depends on:** Task 4, Task 5
**Effort:** high
**Model tier:** top

> **Human gate.** The user does this, or says yes to each step as it comes. Nothing here runs unattended.

The proof leaves small test pages running on both Sprites. The first deploy replaces them.

- [ ] **Step 1: Run the seven automatic checks**

Run `npm run proof`. It takes a few minutes. Put the lines it prints into `.env`: `BOX_ROOT_ID`, and `VISITOR_HEADER` if one was found **and** the address it shows is this computer's own (search the web for "what is my IP"). If the address is another one, it belongs to a proxy and every visitor would share one person's limits: leave `VISITOR_HEADER` empty. In `.env`, set `GEMINI_API` to an API that check 1 says works on both Sprites; prefer `generateContent` if both do.

- [ ] **Step 2: Check 6 by hand: the owner page's sign-in**

The user opens the registry address that the script printed.

- Signed in to Fly in that browser, it must show `Just Merged owner page`, and the `host` it shows must be the one in the address bar. The owner page only accepts changes from its own address, so if they differ, mark the check `FAIL` and stop.
- In a private window, it must ask for a Fly sign-in and show nothing else.

Then run `npm run proof -- mark 6 PASS "signed in, and a private window was turned away"`, or mark `FAIL` with what happened.

- [ ] **Step 3: Check 7 by hand: the view-only link**

In the Box demo account, the user opens the folder `Just Merged`, chooses **Share**, turns on a link for **people with the link**, and sets it to **view only**. Then, in a private window with nobody signed in to Box:

1. Open the link, go into `Connector proof`, and open the file there. It must open, with no way to edit it.
2. Put the folder's link in `.env` as `BOX_FOLDER_LINK`.
3. Copy the address of the open file. Replace the file's number with `{id}` and save it as `BOX_FILE_LINK`.

Run `npm run proof -- mark 7 PASS "one link opens files in subfolders"`. If files in subfolders don't open, mark it `FAIL`, and use the folder's link for `BOX_FILE_LINK` too: links then open the folder instead of one file.

- [ ] **Step 4: If a check fails**

| Check | What to do |
|---|---|
| 1, 3, 4, 5 or 6 | stop. Nothing that depends on it is built or deployed until the user decides |
| 2 | stop and tell the user. The fallback is captions and tapping |
| 7 | handled above |
| 8 | tell the user: the booking must then say which file is newer |
| 9 | leave `VISITOR_HEADER` empty. Only the limits for everyone apply |

- [ ] **Step 5: Check it**

Run: `npm run proof -- check`
Expected: CONNECTOR PROOF: PASS

- [ ] **Step 6: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `docs: record the connector proof`


### Task 7: Keep requests out of Deepgram's training data

**Files:**
- Modify: `packages/shared/src/deepgram.ts`
- Test:   `packages/shared/test/services.test.ts`

**Depends on:** Task 2
**Effort:** low
**Model tier:** standard

The app promises that recordings are not kept. Deepgram may store a request to train its models unless it carries `mip_opt_out=true`; with it, the request is kept only as long as it takes to answer. This is separate from `redact_usage`, so `listen` sends both. `speak` opts out too, because in the drive-thru Dot's spoken lines come from a visitor's text. No exported name or signature changes.

Run this before Task 6 and before the first deploy, so that no recording is ever sent without it.

- [ ] **Step 1: Extend the tests**

In `packages/shared/test/services.test.ts`:

Replace

```ts
    expect(calls[0]?.url).toBe("http://d/v1/speak?model=aura-2-janus-en");
```

with

```ts
    expect(calls[0]?.url).toBe("http://d/v1/speak?model=aura-2-janus-en&mip_opt_out=true");
```

Replace

```ts
  it("listens with repeated hints and keeps them out of usage records", async () => {
```

with

```ts
  it("listens with repeated hints, and keeps them out of usage records and training", async () => {
```

Replace

```ts
    expect(url.searchParams.get("redact_usage")).toBe("true");
```

with

```ts
    expect(url.searchParams.get("redact_usage")).toBe("true");
    expect(url.searchParams.get("mip_opt_out")).toBe("true");
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- packages/shared/test/services.test.ts`
Expected: FAIL — both Deepgram tests, because neither request carries `mip_opt_out`

- [ ] **Step 3: Change `packages/shared/src/deepgram.ts`**

In `packages/shared/src/deepgram.ts`:

Replace

```ts
export class Deepgram implements Voice, Ears {
```

with

```ts
// Every request sends mip_opt_out=true. Without it, Deepgram may store the request to train its models.
export class Deepgram implements Voice, Ears {
```

Replace

```ts
      `v1/speak?model=${VOICE_MODEL}`,
```

with

```ts
      `v1/speak?model=${VOICE_MODEL}&mip_opt_out=true`,
```

Replace

```ts
    const query = new URLSearchParams({ model: "nova-3", language: "en", redact_usage: "true" });
```

with

```ts
    const query = new URLSearchParams({ model: "nova-3", language: "en", redact_usage: "true", mip_opt_out: "true" });
```

- [ ] **Step 4: Run to confirm it passes**

Run: `npm run gate -- packages/shared/test/services.test.ts`
Expected: PASS

- [ ] **Step 5: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `fix: opt out of training on every Deepgram request`
