import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { planMerge } from "@jm/merge/plan";
import { choicesFor, clipType, hearAnswer, MAX_CLIP, readAnswers, readBody } from "@jm/shared/answers";
import type { FinishedWedding, Heard, WaitingCouple } from "@jm/shared/api";
import { ceremonyFor, type CeremonyView } from "@jm/shared/ceremony";
import type { Ears, Voice } from "@jm/shared/deepgram";
import { VOICE_MODEL } from "@jm/shared/deepgram";
import { type DotContext, recordLines, stockScript, writeLines } from "@jm/shared/dot";
import { changeFacts } from "@jm/shared/facts";
import type { Writer } from "@jm/shared/gemini";
import type { ScriptShelf } from "@jm/shared/scripts";
import { objectionsIn, weddingList } from "./clerk.ts";
import type { Filing } from "./filing.ts";
import { type CoupleRecord, isOpen, waitingView } from "./records.ts";

export interface OwnerView {
  waiting: WaitingCouple[];
  settled: FinishedWedding[];
}

export type SettleAnswer =
  | { status: "filed"; wedding: FinishedWedding }
  | { status: "refused"; reason: "not_waiting" | "bad_choices" | "called_off" }
  | { status: "unavailable" };

/** Writes and records Dot's lines for a couple that has to wait for the owner, unless they are there already. */
export async function prepareScript(
  couple: CoupleRecord,
  tools: { writer: Writer; voice: Voice; shelf: ScriptShelf; now: () => Date },
): Promise<void> {
  const { pair } = couple;
  if (!pair || tools.shelf.load(couple.id, "live", () => "")) return;
  const context: DotContext = {
    ceremony: ceremonyFor(couple.id, pair),
    olderLines: pair.older.map((line) => line.text),
    newerLines: pair.newer.map((line) => line.text),
    facts: pair.olderModified && pair.newerModified ? changeFacts(pair.names, pair.olderModified, pair.newerModified) : [],
  };
  const written = await writeLines(context, tools.writer, { takes: 3, timeoutMs: 30_000 });
  const audio = await recordLines(written.lines, tools.voice);
  tools.shelf.save(couple.id, written, audio, VOICE_MODEL, tools.now());
}

/** A change must come from this page itself, not from another site the owner has open. */
function fromThisPage(c: Context): boolean {
  const origin = c.req.header("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (c.req.header("x-forwarded-host") ?? c.req.header("host"));
  } catch {
    return false;
  }
}

/** The private page's API. Fly signs the owner in, and no other Sprite is granted this service. */
export function ownerApp(filing: Filing, ears: Ears, shelf: ScriptShelf): Hono {
  const { records } = filing.options;
  const app = new Hono();
  const waiting = (id: string): CoupleRecord | null => {
    const couple = records.couple(id);
    return couple?.pair && isOpen(couple) ? couple : null;
  };

  app.use("/api/*", async (c, next) => {
    if (c.req.method !== "GET" && !fromThisPage(c)) return c.json({ error: "wrong_origin" }, 403);
    await next();
    c.header("cache-control", "no-store");
  });

  app.get("/api/waiting", (c) =>
    c.json({
      waiting: records.waiting().map((couple) => waitingView(couple, objectionsIn(couple))),
      settled: weddingList(filing).finished.filter((wedding) => wedding.settledBy === "owner"),
    } satisfies OwnerView),
  );

  app.get("/api/waiting/:id", (c) => {
    const couple = waiting(c.req.param("id"));
    if (!couple?.pair) return c.json({ error: "not_waiting" }, 404);
    const ceremony = ceremonyFor(couple.id, couple.pair);
    const script = shelf.load(couple.id, "live", (slot) => `/api/waiting/${couple.id}/audio/${slot}.mp3`);
    return c.json({ ...ceremony, script: script ?? stockScript(ceremony) } satisfies CeremonyView);
  });

  app.get("/api/waiting/:id/audio/:file", (c) => {
    const audio = shelf.audio(c.req.param("id"), c.req.param("file").replace(/\.mp3$/, ""));
    return audio ? c.body(audio, 200, { "content-type": "audio/mpeg" }) : c.notFound();
  });

  app.post("/api/answer", bodyLimit({ maxSize: MAX_CLIP }), async (c) => {
    const couple = waiting(c.req.query("couple") ?? "");
    const type = clipType(c.req.header("content-type"));
    const objection =
      couple?.pair &&
      planMerge(couple.pair.older, couple.pair.newer).objections.find((o) => o.id === Number(c.req.query("objection")));
    if (!objection || !type) return c.json({ error: "bad_request" }, 400);
    const clip = new Uint8Array(await c.req.arrayBuffer());
    return c.json((await hearAnswer(ears, clip, type, objection)) satisfies Heard);
  });

  app.post("/api/waiting/:id/settle", bodyLimit({ maxSize: 20_000 }), async (c) => {
    const refuse = (reason: "not_waiting" | "bad_choices" | "called_off") =>
      c.json({ status: "refused", reason } satisfies SettleAnswer, 400);
    if (!c.req.header("content-type")?.startsWith("application/json")) return refuse("bad_choices");
    const couple = records.couple(c.req.param("id"));
    if (!couple?.pair) return refuse("not_waiting");
    const body = readBody(await c.req.json().catch(() => null), ["choices"]);
    const answers = readAnswers(body?.choices);
    const { objections } = planMerge(couple.pair.older, couple.pair.newer);
    const choices = answers && choicesFor(objections, answers);
    if (!choices) return refuse("bad_choices");
    // The same answers again: the first reply was lost on its way to the owner.
    const again = couple.settledBy === "owner" && objections.every((o) => couple.choices?.[o.id] === choices[o.id]);
    if (couple.wedding && again) return c.json({ status: "filed", wedding: couple.wedding } satisfies SettleAnswer);
    if (!isOpen(couple)) return refuse("not_waiting");
    try {
      const wedding = await filing.fileCouple(couple.id, choices, "owner");
      return wedding ? c.json({ status: "filed", wedding } satisfies SettleAnswer) : refuse("called_off");
    } catch {
      return c.json({ status: "unavailable" } satisfies SettleAnswer, 503);
    }
  });

  app.onError((error, c) => {
    console.error("owner:", error.message);
    return c.json({ error: "unavailable" }, 503);
  });
  return app;
}
