import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { build } from "../build.ts";

const servers: ChildProcess[] = [];

/** Starts a built server on this computer. Its connectors point nowhere. */
async function start(name: string, port: number, settings: Record<string, string>): Promise<string> {
  const nowhere = "http://127.0.0.1:9";
  const env = {
    ...process.env,
    PORT: String(port),
    DATA_DIR: mkdtempSync(join(tmpdir(), "jm-")),
    WEB_DIR: "web",
    DEEPGRAM_GATEWAY: nowhere,
    GEMINI_GATEWAY: nowhere,
    GEMINI_MODEL: "m",
    GEMINI_API: "generateContent",
    ...settings,
  };
  servers.push(spawn(process.execPath, ["main.mjs"], { cwd: `dist/${name}`, env, stdio: "inherit" }));
  const url = `http://127.0.0.1:${port}`;
  for (let tries = 0; tries < 50; tries += 1) {
    if (await fetch(url).catch(() => null)) return url;
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`${name} didn't start`);
}

beforeAll(build, 60_000);
afterAll(() => servers.forEach((server) => server.kill()));

describe("the built servers", () => {
  it("chapel serves its pages and couples", async () => {
    const url = await start("chapel", 18_080, {
      CLERK_URL: "http://127.0.0.1:9",
      REGISTRY_WAKES: "1",
      FILINGS: "1",
      FILINGS_PER_VISITOR: "1",
      ANSWERS: "1",
      ANSWERS_PER_VISITOR: "1",
      DRIVE_THRUS: "1",
      DRIVE_THRUS_PER_VISITOR: "1",
    });
    expect(await (await fetch(`${url}/wedding/potluck`)).text()).toContain('id="root"');
    expect(await (await fetch(`${url}/api/couples`)).json()).toHaveLength(4);
    expect(await (await fetch(`${url}/api/registry`)).json()).toEqual({ list: null, stale: true });
    expect((await fetch(`${url}/api/nothing-here`)).status).toBe(404);
    expect(existsSync("dist/chapel/rehearse.mjs")).toBe(true);
    const window = await fetch(`${url}/api/drive-thru`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ older: "Meet at 5", newer: "" }),
    });
    expect(await window.json()).toEqual({ status: "problem", problem: "empty" });
  });

  it("registry serves the owner page and the clerk on separate ports", async () => {
    const url = await start("registry", 18_090, {
      BOX_GATEWAY: "http://127.0.0.1:9",
      BOX_ROOT_ID: "1",
      BOX_FILE_LINK: "https://box.example/{id}",
      BOX_FOLDER_LINK: "https://box.example",
      FRESH_PER_DAY: "40",
    });
    expect(await (await fetch(url)).text()).toContain('id="root"');
    expect(await (await fetch(`${url}/api/waiting`)).json()).toEqual({ waiting: [], settled: [] });
    const clerk = "http://127.0.0.1:18091";
    expect(await (await fetch(`${clerk}/health`)).json()).toEqual({ ok: true });
    expect((await fetch(`${clerk}/api/waiting`)).status).toBe(404);
    expect((await fetch("http://127.0.0.1:18092/daily", { method: "POST" })).status).toBe(503);
  });
});
