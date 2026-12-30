import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import type { FinishedWedding, WeddingList } from "@jm/shared/api";
import type { CeremonyView } from "@jm/shared/ceremony";
import { ScriptShelf } from "@jm/shared/scripts";
import { clerkApp, weddingList } from "../src/clerk.ts";
import { byAge, runDaily } from "../src/daily.ts";
import { Filing } from "../src/filing.ts";
import { ownerApp, type OwnerView, prepareScript, type SettleAnswer } from "../src/owner.ts";
import { type CoupleRecord, Records } from "../src/records.ts";
import { seed } from "../src/seed.ts";
import { FakeCabinet } from "./cabinet.ts";

let box: FakeCabinet;
let folder = "";
let now = new Date();
const EIGHT = (day: string): Date => new Date(`${day}T16:00:00Z`);
const open = (announce?: (w: FinishedWedding) => Promise<string | null>) =>
  new Filing({
    box,
    records: new Records(join(folder, "records.json")),
    rootId: "0",
    fileLink: "https://box.test/file/{id}",
    folderLink: "https://box.test",
    freshPerDay: 40,
    now: () => now,
    ...(announce ? { announce } : {}),
  });
const noLines = async (): Promise<void> => undefined;
beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "jm-"));
  box = new FakeCabinet();
  await seed(box, "0");
  box.uploads = 0;
});

describe("the daily run", () => {
  it("follows the calendar from December 31 to January 8", async () => {
    const days = ["2026-12-31", ...Array.from({ length: 8 }, (_, i) => `2027-01-0${i + 1}`)];
    const seen: string[] = [];
    for (const day of days) {
      now = EIGHT(day);
      const report = await runDaily(open(), noLines);
      expect(report.failed).toEqual([]);
      seen.push(`${day}: ${report.married.map((n) => `married ${n.slice(11)}`)}${report.waiting.map((n) => `waiting ${n.slice(11)}`)}`);
    }
    expect(seen).toEqual([
      "2026-12-31: waiting Secret gift swap rules",
      "2027-01-01: married New Year's Day brunch",
      "2027-01-02: married Leftovers list",
      "2027-01-03: waiting Taking down the decorations",
      "2027-01-04: married Thank-you cards",
      "2027-01-05: married Gift returns",
      "2027-01-06: married Resolutions",
      "2027-01-07: married Cookie recipe",
      "2027-01-08: married Next year's gift ideas",
    ]);
    expect(box.names("Morning and owner weddings")).toHaveLength(14);
    expect(weddingList(open()).waiting.map((w) => [w.title, w.since])).toEqual([
      ["Secret gift swap rules", "2026-12-31"],
      ["Taking down the decorations", "2027-01-03"],
    ]);
  });

  it("leaves the January 1 couple alone on December 31, and catches up on missed days", async () => {
    now = EIGHT("2026-12-31");
    expect((await runDaily(open(), noLines)).married).toEqual([]);
    now = EIGHT("2027-01-02");
    expect((await runDaily(open(), noLines)).married).toEqual(["2027-01-01 New Year's Day brunch", "2027-01-02 Leftovers list"]);
  });

  it("files nothing twice", async () => {
    now = EIGHT("2027-01-01");
    await runDaily(open(), noLines);
    const before = box.uploads;
    expect(await runDaily(open(), noLines)).toMatchObject({ married: [], waiting: [], failed: [] });
    expect(box.uploads).toBe(before);
  });

  it("marries a couple once when two runs overlap", async () => {
    now = EIGHT("2027-01-01");
    const filing = open();
    const reports = await Promise.all([runDaily(filing, noLines), runDaily(filing, noLines)]);
    expect(reports.flatMap((r) => [...r.married, ...r.waiting]).sort()).toEqual([
      "2026-12-31 Secret gift swap rules",
      "2027-01-01 New Year's Day brunch",
    ]);
    expect(weddingList(filing).finished.map((w) => w.number)).toEqual(["0001"]);
  });

  it("recovers from a stop between the two uploads, keeping the same stamp", async () => {
    now = EIGHT("2027-01-01");
    box.failOnUpload = 2;
    expect((await runDaily(open(), noLines)).failed).toEqual(["2027-01-01 New Year's Day brunch"]);
    now = new Date("2027-01-01T18:00:00Z");
    expect((await runDaily(open(), noLines)).married).toEqual(["2027-01-01 New Year's Day brunch"]);
    expect(weddingList(open()).finished[0]).toMatchObject({ number: "0001", filedAt: "Jan 1, 2027, 8:00 AM PST", settledBy: "agent" });
    expect(box.names("Morning and owner weddings")).toHaveLength(2);
  });

  it("marries a booking with no date the next morning, and skips one that isn't a pair until it is", async () => {
    now = EIGHT("2026-12-30");
    const couples = box.items.find((i) => i.name === "Couples")?.id ?? "";
    const id = await box.ensureFolder(couples, "Soup night");
    const source = box.items.find((i) => i.name === "Brunch.docx")?.bytes ?? new Uint8Array();
    const other = box.items.find((i) => i.name === "Brunch (Lena's copy).docx")?.bytes ?? new Uint8Array();
    await box.upload(id, "Soup.docx", source);
    expect((await runDaily(open(), noLines)).skipped).toEqual(["Soup night"]);
    await box.upload(id, "Soup (1).docx", other);
    expect((await runDaily(open(), noLines)).married).toEqual(["Soup night"]);
    expect(box.names("Morning and owner weddings")[0]).toBe("2026-12-30 Soup night - merged.docx");
  });

  it("adds an announcement when a column writer is present, and does without when it fails", async () => {
    now = EIGHT("2027-01-01");
    await runDaily(open(async (w) => `${w.title}!`), noLines);
    now = EIGHT("2027-01-02");
    await runDaily(open(() => Promise.reject(new Error("down"))), noLines);
    expect(weddingList(open()).finished.map((w) => w.announcement)).toEqual([null, "New Year's Day brunch!"]);
  });

  it("orders files by Box's modified date, then by name", () => {
    const file = (name: string, modifiedAt: string | null) => ({ id: name, type: "file" as const, name, modifiedAt });
    expect(byAge([file("b", "2026-12-14T00:00:00Z"), file("a", "2026-12-15T00:00:00Z")]).map((f) => f.name)).toEqual(["b", "a"]);
    expect(byAge([file("Plan 2", null), file("Plan 1", null)]).map((f) => f.name)).toEqual(["Plan 1", "Plan 2"]);
  });
});

describe("the owner page", () => {
  const ears = { listen: async () => "twenty dollars" };
  const same = { origin: "https://registry.test", host: "registry.test", "content-type": "application/json" };
  const start = async () => {
    now = EIGHT("2026-12-31");
    const shelf = new ScriptShelf(join(folder, "scripts"));
    const filing = open();
    const writer = { model: "m", writeJson: () => Promise.reject(new Error("down")) };
    const voice = { speak: async () => new Uint8Array([9]) };
    const prepare = (couple: CoupleRecord) => prepareScript(couple, { writer, voice, shelf, now: () => now });
    await runDaily(filing, () => Promise.reject(new Error("the Sprite stopped")));
    // The next run gives a waiting couple the lines it never got.
    await runDaily(filing, prepare);
    const app = ownerApp(filing, ears, shelf);
    const { waiting } = (await (await app.request("/api/waiting")).json()) as OwnerView;
    return { app, filing, id: waiting[0]?.id ?? "" };
  };
  const settle = (choices: unknown, headers: Record<string, string> = same) => ({
    method: "POST",
    headers,
    body: JSON.stringify({ choices }),
  });

  it("runs the ceremony, hears an answer, files it, and the public list shows it", async () => {
    const { app, filing, id } = await start();
    const view = (await (await app.request(`/api/waiting/${id}`)).json()) as CeremonyView;
    expect(view.title).toBe("Secret gift swap rules");
    expect(view.objections).toHaveLength(1);
    const audio = view.script.lines["blood-test"]?.audio ?? "";
    expect(new Uint8Array(await (await app.request(audio)).arrayBuffer())).toEqual(new Uint8Array([9]));

    const heard = await app.request(`/api/answer?couple=${id}&objection=1`, {
      method: "POST",
      headers: { ...same, "content-type": "audio/webm;codecs=opus" },
      body: new Uint8Array([1]),
    });
    expect(await heard.json()).toEqual({ heard: "twenty dollars", choice: "older" });

    const answer = (await (await app.request(`/api/waiting/${id}/settle`, settle([{ objection: 1, choice: "older" }]))).json()) as SettleAnswer;
    expect(answer.status).toBe("filed");
    const list = (await (await clerkApp(filing).request("/weddings")).json()) as WeddingList;
    expect(list.waiting).toEqual([]);
    expect(list.finished[0]).toMatchObject({ title: "Secret gift swap rules", settledBy: "owner" });
    expect(list.finished[0]?.links.certificate).toContain("https://box.test/file/f");
    // A repeat of the same answers gets the same wedding. Other answers change nothing.
    const repeat = await app.request(`/api/waiting/${id}/settle`, settle([{ objection: 1, choice: "older" }]));
    expect(await repeat.json()).toEqual(answer);
    expect((await app.request(`/api/waiting/${id}/settle`, settle([{ objection: 1, choice: "newer" }]))).status).toBe(400);
    expect(box.uploads).toBe(2);
  });

  it("refuses changes from another site, wrong answers, and couples that aren't waiting", async () => {
    const { app, id } = await start();
    const good = [{ objection: 1, choice: "older" }];
    const url = `/api/waiting/${id}/settle`;
    expect((await app.request(url, settle(good, { ...same, origin: "https://evil.test" }))).status).toBe(403);
    expect((await app.request(url, settle(good, { host: "registry.test", "content-type": "application/json" }))).status).toBe(403);
    expect((await app.request(url, settle(good, { ...same, "content-type": "text/plain" }))).status).toBe(400);
    expect((await app.request(url, settle([]))).status).toBe(400);
    expect((await app.request("/api/waiting/nobody/settle", settle(good))).status).toBe(400);
    expect(box.uploads).toBe(0);
  });

  const retry = async (failOn: "everything" | "certificate") => {
    const { app, id } = await start();
    const settled = (choice: string) => app.request(`/api/waiting/${id}/settle`, settle([{ objection: 1, choice }]));
    if (failOn === "everything") box.down = true;
    else box.failOnUpload = 2;
    expect((await settled("older")).status).toBe(503);
    box.down = false;
    const { waiting } = (await (await app.request("/api/waiting")).json()) as OwnerView;
    expect(waiting.map((couple) => couple.id)).toEqual([id]);
    expect((await app.request(`/api/waiting/${id}`)).status).toBe(200);
    const answer = (await (await settled("newer")).json()) as SettleAnswer;
    if (answer.status !== "filed") throw new Error("not filed");
    expect(answer.wedding.settledBy).toBe("owner");
    expect(box.names("Morning and owner weddings")).toHaveLength(2);
    return answer.wedding.certificate.entries.flatMap((entry) => entry.choice ?? []);
  };

  it("keeps the couple on the page when Box is down, and files the owner's latest answer", async () => {
    expect(await retry("everything")).toEqual(["newer"]);
  });

  it("keeps the first answer when a document made from it is already in Box", async () => {
    expect(await retry("certificate")).toEqual(["older"]);
  });
});
