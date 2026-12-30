import { join } from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { Box } from "@jm/shared/box";
import { Deepgram } from "@jm/shared/deepgram";
import { maybe, need } from "@jm/shared/env";
import { Gateway } from "@jm/shared/gateway";
import { Gemini, type GeminiApi, paced } from "@jm/shared/gemini";
import { ScriptShelf } from "@jm/shared/scripts";
import { clerkApp } from "./clerk.ts";
import { columnist } from "./column.ts";
import { runDaily } from "./daily.ts";
import { Filing } from "./filing.ts";
import { ownerApp, prepareScript } from "./owner.ts";
import { Records } from "./records.ts";
import { seed } from "./seed.ts";

const data = need("DATA_DIR");
const web = need("WEB_DIR");
const box = new Box(new Gateway("box", need("BOX_GATEWAY")));
const deepgram = new Deepgram(new Gateway("deepgram", need("DEEPGRAM_GATEWAY")));
const writer = paced(
  new Gemini(new Gateway("gemini", need("GEMINI_GATEWAY")), need("GEMINI_MODEL"), need("GEMINI_API") as GeminiApi),
);
const shelf = new ScriptShelf(join(data, "scripts"));
const now = (): Date => new Date();
const filing = new Filing({
  box,
  records: new Records(join(data, "records.json")),
  rootId: need("BOX_ROOT_ID"),
  fileLink: need("BOX_FILE_LINK"),
  folderLink: need("BOX_FOLDER_LINK"),
  freshPerDay: Number(need("FRESH_PER_DAY")),
  now,
  announce: columnist(writer),
});

// The owner page: the "http" service, private, signed in through Fly.
const owner = ownerApp(filing, deepgram, shelf);
owner.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
owner.use("*", serveStatic({ root: web }));
owner.get("*", serveStatic({ root: web, path: "index.html" }));

// Jobs: reached only from inside this Sprite, on the loopback address, by the automation and scripts.
const jobs = new Hono();
jobs.post("/daily", async (c) => {
  const report = await runDaily(filing, (couple) => prepareScript(couple, { writer, voice: deepgram, shelf, now }));
  console.log("daily:", JSON.stringify(report));
  return c.json(report, report.failed.length > 0 ? 500 : 200);
});
jobs.post("/seed", async (c) => c.json({ added: await seed(box, need("BOX_ROOT_ID")) }));
jobs.onError((error, c) => {
  console.error("jobs:", error.message);
  return c.json({ error: error.message }, 503);
});

const port = Number(maybe("PORT") ?? 8080);
serve({ fetch: owner.fetch, port, hostname: "0.0.0.0" });
serve({ fetch: clerkApp(filing).fetch, port: port + 1, hostname: "0.0.0.0" });
serve({ fetch: jobs.fetch, port: port + 2, hostname: "127.0.0.1" });
console.log("registry: open");
