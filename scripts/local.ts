import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import type { Hono } from "hono";
import { Registry } from "../apps/chapel/src/registry.ts";
import { chapelApp } from "../apps/chapel/src/app.ts";
import { addDriveThru } from "../apps/chapel/src/drive-thru.ts";
import { clerkApp } from "../apps/registry/src/clerk.ts";
import { stockAnnouncement } from "../apps/registry/src/column.ts";
import { runDaily } from "../apps/registry/src/daily.ts";
import { Filing } from "../apps/registry/src/filing.ts";
import { ownerApp } from "../apps/registry/src/owner.ts";
import { Records } from "../apps/registry/src/records.ts";
import { seed } from "../apps/registry/src/seed.ts";
import { FakeCabinet } from "../apps/registry/test/cabinet.ts";
import { Gateway } from "@jm/shared/gateway";
import { DailyLimits } from "@jm/shared/limits";
import { ScriptShelf } from "@jm/shared/scripts";
import { isMain } from "./fly.ts";
import { buildSite } from "./sites.ts";

export interface Local {
  chapel: Hono;
  owner: Hono;
}

/**
 * Both servers in one process with a pretend Box, for building pages without Fly or any connector.
 * It is January 3 there: two couples are married and two wait for the owner. Dot speaks in captions,
 * and hold-to-speak answers "newer" to everything.
 */
export async function pretend(): Promise<Local> {
  const folder = mkdtempSync(join(tmpdir(), "just-merged-"));
  let now = new Date("2026-12-31T16:00:00Z");
  const clock = (): Date => now;
  const box = new FakeCabinet();
  await seed(box, "0");
  const records = new Records(join(folder, "records.json"));
  const filing = new Filing({ box, records, rootId: "0", fileLink: "#file-{id}", folderLink: "#folder", freshPerDay: 40, now: clock, announce: async (wedding) => stockAnnouncement(wedding) });
  for (const day of ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]) {
    now = new Date(`${day}T16:00:00Z`);
    await runDaily(filing, async () => undefined);
  }
  const clerk = clerkApp(filing);
  const ears = { listen: async (): Promise<string> => "the newer one" };
  const limits = new DailyLimits(join(folder, "limits.json"), clock);
  const gateway = new Gateway("clerk", "http://clerk", async (url, init) => clerk.request(new URL(url).pathname, init));
  // An hour passes between looks at the list, so a couple you settle shows up at once.
  let hours = 0;
  const hourLater = (): Date => new Date((hours += 1) * 3_600_000);
  const everything = { wakes: 9_999, filings: 9_999, filingsPerVisitor: 9_999 };
  const tools = {
    registry: new Registry(gateway, limits, everything, join(folder, "weddings.json"), hourLater),
    ears,
    shelf: new ScriptShelf(join(folder, "lobby")),
    limits,
    answers: 9_999,
    answersPerVisitor: 9_999,
    visitorHeader: null,
  };
  const chapel = chapelApp(tools);
  const silent = (): Promise<never> => Promise.reject(new Error("no connectors here"));
  addDriveThru(chapel, { ...tools, writer: { model: "none", writeJson: silent }, voice: { speak: silent }, weddings: 9_999, weddingsPerVisitor: 9_999 });
  return { chapel, owner: ownerApp(filing, ears, new ScriptShelf(join(folder, "waiting"))) };
}

if (isMain(import.meta.url)) {
  const { chapel, owner } = await pretend();
  await Promise.all([buildSite("chapel"), buildSite("registry")]);
  for (const [name, app, port] of [
    ["chapel", chapel, 5180],
    ["registry", owner, 5190],
  ] as const) {
    const root = `dist/${name}/web`;
    app.use("*", serveStatic({ root }));
    app.get("*", serveStatic({ root, path: "index.html" }));
    serve({ fetch: app.fetch, port, hostname: "127.0.0.1" });
    console.log(`${name}: http://localhost:${port}`);
  }
}
