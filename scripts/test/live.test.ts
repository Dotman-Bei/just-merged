import { describe, expect, it } from "vitest";
import { checkLive, checkScheduledRun, checkSettled, toMarkdown } from "../live.ts";
import { connected, failed, fakeFly } from "./fake-fly.ts";

const view = (verdict: string, objections: { id: number }[]) => ({
  bloodTest: { verdict },
  objections,
  script: { source: "recorded", lines: { vows: { text: "x", audio: "/a.mp3" } } },
});
const site = (changes: Record<string, unknown> = {}): typeof fetch => {
  const answers: Record<string, unknown> = {
    "/api/couples": ["a", "b", "c", "d"].map((id) => ({ id, title: id.toUpperCase() })),
    "/api/couples/a": view("related", [{ id: 1 }]),
    "/api/couples/b": view("identical", []),
    "/api/couples/c": view("related", []),
    "/api/couples/d": view("unrelated", []),
    "/api/finish": { downloads: { merged: "/m.docx" } },
    "/api/file": { status: "filed", number: "0004" },
    "/m.docx": {},
    "/api/drive-thru": { status: "open", view: { objections: [{ id: 1 }] } },
    "/api/drive-thru/finish": { mergedText: "Trip\nMeet at 6 pm\nBring snacks\n" },
    "/api/registry": { stale: false, list: { finished: [], waiting: [], folderLink: "https://box/s" } },
    ...changes,
  };
  return async (input) => {
    const { hostname, pathname } = new URL(String(input));
    if (hostname.startsWith("registry") || hostname.startsWith("clerk--")) return new Response("", { status: 401 });
    return Response.json(answers[pathname] ?? null);
  };
};
const good: Parameters<typeof fakeFly>[0] = [
  [/url -o acme chapel/, "https://chapel-x.sprites.app"],
  [/url -o acme registry/, "https://registry-x.sprites.app"],
  [/curl/, failed],
  [/chapel box/, '{"match":"restricted"}'],
];
const failures = async (fetchLike: typeof fetch, answers = good, minute = 0) =>
  (await checkLive(fakeFly(answers).fly, fetchLike, "https://box/s", new Date(2027, 0, 1, 12, minute))).filter((c) => !c.ok).map((c) => c.name);

describe("the live check", () => {
  it("passes on a healthy chapel", async () => {
    expect(await failures(site())).toEqual([]);
    expect(await failures(site(), good, 1)).toEqual([]);
  });

  it("files one wedding a run, and takes turns between couples", async () => {
    const filed: string[] = [];
    const watch: typeof fetch = async (input, init) => {
      if (String(input).endsWith("/api/file")) filed.push((JSON.parse(String(init?.body)) as { coupleId: string }).coupleId);
      return site()(input, init);
    };
    await failures(watch, good, 0);
    await failures(watch, good, 1);
    expect(filed).toEqual(["a", "c"]);
  });

  it.each<[string, Record<string, unknown>, string]>([
    ["a wedding isn't filed", { "/api/file": { status: "mismatch" } }, "A: the whole ceremony"],
    ["the list is stale", { "/api/registry": { stale: true, list: null } }, "The registry's list reaches the public page"],
  ])("fails when %s", async (_, changes, name) => {
    expect(await failures(site(changes))).toContain(name);
  });

  it("fails when the chapel can reach what it shouldn't", async () => {
    const open: Parameters<typeof fakeFly>[0] = [[/http--registry/, '{"waiting":[]}'], [/chapel box/, connected("box")], ...good];
    expect(await failures(site(), open)).toEqual(["chapel can't reach the owner page", "chapel has no Box connector"]);
  });
});

describe("a stranger at the clerk", () => {
  it("counts only a refusal, not an address that doesn't exist", async () => {
    const lost: typeof fetch = async (input, init) =>
      String(input).includes("clerk--") ? new Response("", { status: 404 }) : site()(input, init);
    expect(await failures(lost)).toEqual(["A stranger can't call the clerk"]);
  });
});

describe("the owner's couple", () => {
  it("counts only a couple the owner settled", async () => {
    const seen = async (settledBy: string) => {
      const wedding = { title: "Gift swap", date: "2026-12-31", settledBy, number: "0007", filedAt: "x" };
      return (await checkSettled(fakeFly(good).fly, site({ "/api/registry": { stale: false, list: { finished: [wedding] } } })))[0]?.ok;
    };
    expect([await seen("owner"), await seen("agent")]).toEqual([true, false]);
  });
});

describe("the Jan 1 evidence", () => {
  const run = (scheduledAt: string, triggeredAt: string, filedAt: string) => {
    const automation = { name: "daily-wedding", last_scheduled_at: scheduledAt, last_triggered_at: triggeredAt, last_exit_code: 0, last_finished_at: "x" };
    const wedding = { title: "Brunch", date: "2027-01-01", settledBy: "agent", number: "0009", filedAt, links: { merged: "https://box/1", certificate: "https://box/2" } };
    const { fly } = fakeFly([[/automations get/, JSON.stringify({ automation })], ...good]);
    return checkScheduledRun(fly, site({ "/api/registry": { stale: false, list: { finished: [wedding] } } }));
  };

  it("passes for a run the schedule started", async () => {
    const checks = await run("2027-01-01T16:00:00Z", "2027-01-01T16:00:04Z", "Jan 1, 2027, 8:01 AM PST");
    expect(checks.every((c) => c.ok)).toBe(true);
    expect(toMarkdown("t", checks, new Date(0))).toContain("| PASS | Brunch, No. 0009, filed Jan 1, 2027, 8:01 AM PST |");
  });

  it("fails when somebody ran it by hand", async () => {
    const early = await run("2026-12-31T16:00:00Z", "2027-01-01T11:12:00Z", "Jan 1, 2027, 3:12 AM PST");
    expect(early.map((c) => c.ok)).toEqual([false, false, true, false, true]);
    const late = await run("2027-01-01T16:00:00Z", "2027-01-01T17:30:00Z", "Jan 1, 2027, 8:01 AM PST");
    expect(late.map((c) => c.ok)).toEqual([true, false, true, true, true]);
  });
});
