import { join } from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Deepgram } from "@jm/shared/deepgram";
import { maybe, need } from "@jm/shared/env";
import { Gateway } from "@jm/shared/gateway";
import { DailyLimits } from "@jm/shared/limits";
import { ScriptShelf } from "@jm/shared/scripts";
import { chapelApp, type ChapelTools } from "./app.ts";
import { Registry } from "./registry.ts";

const data = need("DATA_DIR");
const web = need("WEB_DIR");
const now = (): Date => new Date();
const limits = new DailyLimits(join(data, "limits.json"), now);

const tools: ChapelTools = {
  registry: new Registry(
    new Gateway("clerk", need("CLERK_URL")),
    limits,
    {
      wakes: Number(need("REGISTRY_WAKES")),
      filingsPerVisitor: Number(need("FILINGS_PER_VISITOR")),
      filings: Number(need("FILINGS")),
    },
    join(data, "weddings.json"),
    now,
  ),
  ears: new Deepgram(new Gateway("deepgram", need("DEEPGRAM_GATEWAY"))),
  shelf: new ScriptShelf(join(data, "scripts")),
  limits,
  answersPerVisitor: Number(need("ANSWERS_PER_VISITOR")),
  answers: Number(need("ANSWERS")),
  visitorHeader: maybe("VISITOR_HEADER"),
};

const app = chapelApp(tools);
app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
app.use("*", serveStatic({ root: web }));
app.get("*", serveStatic({ root: web, path: "index.html" }));
serve({ fetch: app.fetch, port: Number(maybe("PORT") ?? 8080), hostname: "0.0.0.0" });
console.log("chapel: open");
