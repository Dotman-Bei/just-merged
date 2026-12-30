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
