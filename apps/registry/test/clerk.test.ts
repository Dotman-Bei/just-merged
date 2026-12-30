import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { linesOf, LOBBY } from "@jm/content/couples";
import { readDocx } from "@jm/merge/docx-read";
import { marry, mergedDocx } from "@jm/merge/wedding";
import { hashesOf } from "@jm/shared/answers";
import type { ClerkAnswer, Filed, WeddingList } from "@jm/shared/api";
import { clerkApp } from "../src/clerk.ts";
import { Filing } from "../src/filing.ts";
import { Records } from "../src/records.ts";
import { seed } from "../src/seed.ts";
import { FakeCabinet } from "./cabinet.ts";

let box: FakeCabinet;
let filing: Filing;
let folder = "";
const NOW = new Date("2027-01-04T17:14:00Z");
const open = (freshPerDay = 40) =>
  new Filing({
    box,
    records: new Records(join(folder, "records.json")),
    rootId: "0",
    fileLink: "https://box.test/s/x/file/{id}",
    folderLink: "https://box.test/s/x",
    freshPerDay,
    now: () => NOW,
  });
beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), "jm-"));
  box = new FakeCabinet();
  await seed(box, "0");
  box.uploads = 0;
  filing = open();
});

const post = async (body: unknown, on = filing): Promise<{ status: number; answer: ClerkAnswer }> => {
  const response = await clerkApp(on).request("/file", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, answer: (await response.json()) as ClerkAnswer };
};
const cabin = (choice: string) => ({ coupleId: "cabin", choices: [{ objection: 1, choice }] });

describe("filing a visitor's wedding", () => {
  it("files the merged document and certificate, with the hashes the chapel will compare", async () => {
    const { status, answer } = await post(cabin("newer"));
    expect(status).toBe(200);
    const filed = answer as Filed;
    expect(filed).toMatchObject({ status: "filed", number: "0001", filedAt: "Jan 4, 2027, 9:14 AM PST" });
    expect(box.names("Visitor weddings", "2027-01-04")).toEqual([
      "0001 Cabin trip - merged.docx",
      "0001 Cabin trip - certificate.docx",
    ]);
    const couple = LOBBY.find((c) => c.id === "cabin");
    if (!couple) throw new Error("no cabin");
    const wedding = marry(
      { title: couple.title, names: { older: couple.olderName, newer: couple.newerName }, ...linesOf(couple) },
      { 1: "newer" },
    );
    if (!wedding.ok) throw new Error(wedding.problem);
    expect(filed.hashes).toEqual(hashesOf(wedding.merged, wedding.certificate));
    const merged = box.items.find((i) => i.name === "0001 Cabin trip - merged.docx");
    expect(filed.links.merged).toBe(`https://box.test/s/x/file/${merged?.id}`);
    const read = readDocx(merged?.bytes ?? new Uint8Array());
    expect(read.ok && read.lines.map((l) => l.text)).toContain("Door code: 4417");
    const paper = readDocx(box.items.find((i) => i.name === "0001 Cabin trip - certificate.docx")?.bytes ?? new Uint8Array());
    expect(paper.ok && paper.lines.at(-1)?.text).toBe("No. 0001, filed Jan 4, 2027, 9:14 AM PST");
  });

  it.each([
    ["an unknown couple", { coupleId: "nobody", choices: [] }],
    ["a booked couple", { coupleId: "decorations", choices: [{ objection: 1, choice: "newer" }] }],
    ["a couple that shouldn't marry", { coupleId: "mirror", choices: [] }],
    ["a missing answer", { coupleId: "cabin", choices: [] }],
    ["an extra answer", { coupleId: "cabin", choices: [{ objection: 1, choice: "newer" }, { objection: 2, choice: "newer" }] }],
    ["free text as a choice", cabin("Door code: 9999")],
    ["an extra field", { ...cabin("newer"), note: "hello" }],
    ["an extra field in an answer", { coupleId: "cabin", choices: [{ objection: 1, choice: "newer", text: "hello" }] }],
    ["something that isn't an object", "cabin"],
  ])("refuses %s and files nothing", async (_, body) => {
    const { status, answer } = await post(body);
    expect([status, answer.status]).toEqual([400, "refused"]);
    expect(box.uploads).toBe(0);
  });

  it("refuses when an original in Box has been edited", async () => {
    const original = box.items.find((i) => i.name === "Cabin plan.docx");
    if (!original) throw new Error("not seeded");
    original.bytes = mergedDocx([{ kind: "paragraph", level: 0, text: "Edited" }]);
    expect((await post(cabin("newer"))).answer).toEqual({ status: "refused", reason: "original_changed" });
    expect(box.uploads).toBe(0);
  });

  it("past the daily number, points to the same wedding on file, but still files a new result", async () => {
    filing = open(1);
    await post(cabin("newer"));
    expect((await post(cabin("newer"))).answer).toMatchObject({ status: "already_on_file", number: "0001" });
    expect((await post(cabin("both"))).answer).toMatchObject({ status: "filed", number: "0002" });
    expect(box.names("Visitor weddings", "2027-01-04")).toHaveLength(4);
  });

  it("finishes a filing that stopped between the two uploads, under the same number", async () => {
    box.failOnUpload = 2;
    expect((await post(cabin("newer"))).status).toBe(503);
    filing = open();
    expect((await post(cabin("newer"))).answer).toMatchObject({ status: "filed", number: "0001" });
    expect(box.names("Visitor weddings", "2027-01-04")).toHaveLength(2);
  });

  it("files weddings that arrive together one at a time", async () => {
    const answers = await Promise.all(["older", "newer", "both"].map((choice) => post(cabin(choice))));
    expect(new Set(answers.map(({ answer }) => (answer as Filed).number)).size).toBe(3);
    expect(box.names("Visitor weddings", "2027-01-04")).toHaveLength(6);
  });
});

describe("what the chapel can reach", () => {
  it("lists weddings and has no route that settles a waiting couple", async () => {
    await post(cabin("newer"));
    const app = clerkApp(filing);
    const list = (await (await app.request("/weddings")).json()) as WeddingList;
    expect(list).toMatchObject({ finished: [], waiting: [], visitorsToday: 1, folderLink: "https://box.test/s/x" });
    expect(app.routes.map((r) => `${r.method} ${r.path}`).filter((r) => !r.startsWith("ALL"))).toEqual(
      expect.arrayContaining(["GET /health", "GET /weddings", "POST /file"]),
    );
    expect(new Set(app.routes.map((r) => r.path)).size).toBe(3);
    for (const path of ["/settle", "/api/waiting/d1/settle", "/daily"]) {
      expect((await app.request(path, { method: "POST" })).status).toBe(404);
    }
  });
});
