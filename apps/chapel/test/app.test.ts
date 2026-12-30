import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { readDocx } from "@jm/merge/docx-read";
import type { CoupleCard, FileAnswer, FinishView, Heard, PublicList, WeddingList } from "@jm/shared/api";
import type { CeremonyView } from "@jm/shared/ceremony";
import { Gateway } from "@jm/shared/gateway";
import { DailyLimits } from "@jm/shared/limits";
import { ScriptShelf } from "@jm/shared/scripts";
import { chapelApp, packAnswers, unpackAnswers } from "../src/app.ts";
import { Registry } from "../src/registry.ts";

let folder = "";
let now = new Date();
let calls: string[] = [];
let clerk: (path: string, body: string | null) => Response | Promise<Response>;
let hear: () => Promise<string>;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "jm-"));
  now = new Date("2027-01-04T18:00:00Z");
  calls = [];
  clerk = () => Response.json({ ok: true });
  hear = async () => "seven thirty";
});

const open = (over: Partial<{ wakes: number; filings: number; filingsPerVisitor: number; answers: number; answersPerVisitor: number }> = {}) => {
  const limits = new DailyLimits(join(folder, "limits.json"), () => now);
  const gateway = new Gateway("clerk", "http://clerk", async (url, init) => {
    const path = new URL(url).pathname;
    calls.push(path);
    return clerk(path, typeof init?.body === "string" ? init.body : null);
  });
  const allowed = { wakes: over.wakes ?? 150, filings: over.filings ?? 200, filingsPerVisitor: over.filingsPerVisitor ?? 10 };
  return chapelApp({
    registry: new Registry(gateway, limits, allowed, join(folder, "weddings.json"), () => now),
    ears: { listen: () => hear() },
    shelf: new ScriptShelf(join(folder, "scripts")),
    limits,
    answers: over.answers ?? 400,
    answersPerVisitor: over.answersPerVisitor ?? 20,
    visitorHeader: "x-visitor",
  });
};
const post = (body: unknown, visitor = "203.0.113.9") => ({
  method: "POST",
  headers: { "content-type": "application/json", "x-visitor": visitor },
  body: JSON.stringify(body),
});
const clip = { method: "POST", headers: { "content-type": "audio/webm;codecs=opus", "x-visitor": "203.0.113.9" }, body: new Uint8Array([1]) };
const potluck = {
  coupleId: "potluck",
  choices: [1, 2, 3].map((objection) => ({ objection, choice: "newer" })),
};

describe("the lobby", () => {
  it("shows four couples and starts a ceremony, waking the registry once", async () => {
    const app = open();
    const cards = (await (await app.request("/api/couples")).json()) as CoupleCard[];
    expect(cards.map((c) => c.id)).toEqual(["potluck", "cabin", "mirror", "hand-me-down"]);
    const view = (await (await app.request("/api/couples/potluck")).json()) as CeremonyView;
    await app.request("/api/couples/cabin");
    expect(view.objections).toHaveLength(3);
    expect(view.vows.older).toEqual(["One guest has a nut allergy, so please bring nothing with nuts"]);
    expect(view.script.source).toBe("stock");
    expect(calls).toEqual(["/health"]);
    expect((await app.request("/api/couples/nobody")).status).toBe(404);
  });

  it("uses the lines the agent rehearsed when they are on the shelf", async () => {
    new ScriptShelf(join(folder, "scripts")).save("mirror", { lines: { "blood-test": "Twins!" }, stock: [], model: "m" }, { "blood-test": new Uint8Array([5]) }, "v", now);
    const app = open();
    const { script } = (await (await app.request("/api/couples/mirror")).json()) as CeremonyView;
    expect(script).toEqual({ source: "recorded", lines: { "blood-test": { text: "Twins!", audio: "/api/couples/mirror/audio/blood-test.mp3" } } });
    const audio = await app.request("/api/couples/mirror/audio/blood-test.mp3");
    expect([audio.status, audio.headers.get("content-type")]).toEqual([200, "audio/mpeg"]);
  });
});

describe("speak now", () => {
  const ask = async (app: ReturnType<typeof open>) =>
    (await (await app.request("/api/answer?couple=potluck&objection=1", clip)).json()) as Heard;

  it("hears an answer", async () => {
    expect(await ask(open())).toEqual({ heard: "seven thirty", choice: "newer" });
  });

  it("gives way to tapping when Deepgram is down or a limit is reached", async () => {
    const app = open({ answersPerVisitor: 1 });
    await ask(app);
    expect(await ask(app)).toEqual({ heard: null, choice: null });
    hear = () => Promise.reject(new Error("down"));
    expect(await ask(open({ answersPerVisitor: 99 }))).toEqual({ heard: null, choice: null });
  });

  it("refuses unknown couples, objections and file types", async () => {
    const app = open();
    expect((await app.request("/api/answer?couple=potluck&objection=9", clip)).status).toBe(400);
    expect((await app.request("/api/answer?couple=nobody&objection=1", clip)).status).toBe(400);
    expect((await app.request("/api/answer?couple=potluck&objection=1", post({}))).status).toBe(400);
  });
});

describe("pronounced", () => {
  it("finishes the wedding and offers both downloads", async () => {
    const app = open();
    const finish = (await (await app.request("/api/finish", post(potluck))).json()) as FinishView;
    expect(finish.certificate.totals).toMatchObject({ olderLines: 10, newerLines: 11, settled: 3 });
    const file = await app.request(finish.downloads.merged);
    expect(file.headers.get("content-disposition")).toBe('attachment; filename="Potluck list - merged.docx"');
    const read = readDocx(new Uint8Array(await file.arrayBuffer()));
    expect(read.ok && read.lines.some((line) => line.text.includes("nut allergy"))).toBe(true);
    expect((await app.request(finish.downloads.certificate)).status).toBe(200);
  });

  it("won't finish without every answer", async () => {
    const app = open();
    expect((await app.request("/api/finish", post({ ...potluck, choices: [] }))).status).toBe(400);
    expect((await app.request("/api/couples/potluck/merged.docx?answers=1.newer")).status).toBe(400);
    expect(unpackAnswers(packAnswers([{ objection: 1, choice: "both" }]))).toEqual([{ objection: 1, choice: "both" }]);
    expect(unpackAnswers("1.maybe")).toBeNull();
  });
});

describe("filing", () => {
  const file = async (app: ReturnType<typeof open>, visitor?: string) =>
    (await (await app.request("/api/file", post(potluck, visitor))).json()) as FileAnswer;
  const stamp = { status: "filed", number: "0001", filedAt: "now", links: { merged: "m", certificate: "c" } };

  it("sends only the couple's ID and answers, and shows no stamp unless both sides built the same thing", async () => {
    let sent: unknown;
    clerk = (_, body) => {
      sent = JSON.parse(body ?? "null");
      return Response.json({ ...stamp, hashes: { merged: "other", certificate: "other" } });
    };
    expect(await file(open())).toEqual({ status: "mismatch" });
    expect(sent).toEqual(potluck);
  });

  it("keeps the wedding when the registry is down", async () => {
    clerk = () => Promise.reject(new Error("down"));
    expect(await file(open())).toEqual({ status: "unavailable" });
    clerk = () => Response.json({ error: "unavailable" }, { status: 503 });
    expect(await file(open())).toEqual({ status: "unavailable" });
  });

  it("limits filings per visitor and overall", async () => {
    const app = open({ filingsPerVisitor: 1, filings: 2 });
    clerk = () => Response.json({ status: "refused", reason: "original_changed" }, { status: 400 });
    expect((await file(app, "a")).status).toBe("refused");
    expect((await file(app, "a")).status).toBe("limit");
    expect((await file(app, "b")).status).toBe("refused");
    expect((await file(app, "c")).status).toBe("limit");
  });
});

describe("the wedding list", () => {
  const list = { finished: [], waiting: [], turnedAway: [], visitorsToday: 3, folderLink: "f", asOf: "t" } satisfies WeddingList;
  const get = async (app: ReturnType<typeof open>) => (await (await app.request("/api/registry")).json()) as PublicList;

  it("asks the registry at most every five minutes, and keeps the last copy when it is down", async () => {
    clerk = () => Response.json(list);
    const app = open();
    expect(await Promise.all([get(app), get(app)])).toEqual([{ list, stale: false }, { list, stale: false }]);
    await get(app);
    expect(calls).toEqual(["/weddings"]);
    now = new Date(now.getTime() + 6 * 60_000);
    clerk = () => Promise.reject(new Error("down"));
    expect(await get(app)).toEqual({ list, stale: true });
    expect(await get(app)).toEqual({ list, stale: true });
    expect(calls).toHaveLength(2);
    expect(await get(open())).toEqual({ list, stale: true });
  });

  it("stops waking the registry at the daily limit", async () => {
    clerk = () => Response.json(list);
    const app = open({ wakes: 2 });
    for (let i = 0; i < 5; i += 1) {
      await get(app);
      now = new Date(now.getTime() + 6 * 60_000);
    }
    expect(calls).toHaveLength(2);
    expect((await get(app)).stale).toBe(true);
  });
});
