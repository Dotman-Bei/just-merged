import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { planMerge } from "@jm/merge/plan";
import { readAnswers, readBody } from "@jm/shared/answers";
import type { ClerkAnswer, WeddingList } from "@jm/shared/api";
import { pacificDay } from "@jm/shared/pacific";
import type { Filing } from "./filing.ts";
import { type CoupleRecord, waitingView } from "./records.ts";

export const objectionsIn = (couple: CoupleRecord): number =>
  couple.pair ? planMerge(couple.pair.older, couple.pair.newer).objections.length : 0;

export function weddingList(filing: Filing): WeddingList {
  const state = filing.options.records.read();
  const couples = Object.values(state.couples);
  const today = pacificDay(filing.now());
  return {
    finished: couples
      .flatMap((couple) => (couple.wedding ? [couple.wedding] : []))
      .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)),
    waiting: filing.options.records.waiting().map((couple) => waitingView(couple, objectionsIn(couple))),
    turnedAway: couples
      .filter((couple) => couple.status === "turned-away")
      .map(({ id, title, date, reason }) => ({ id, title, date, reason: reason ?? "" }))
      .sort((a, b) => b.date.localeCompare(a.date)),
    visitorsToday: state.visitors.filter((v) => v.day === today && v.mergedId && v.certificateId).length,
    folderLink: filing.options.folderLink,
    asOf: filing.now().toISOString(),
  };
}

/**
 * The only thing the public Sprite can reach. It can list weddings and file a lobby wedding. Nothing
 * here can settle a waiting couple, and no field can carry free text.
 */
export function clerkApp(filing: Filing): Hono {
  const app = new Hono();
  app.get("/health", (c) => c.json({ ok: true }));
  app.get("/weddings", (c) => c.json(weddingList(filing)));
  app.post("/file", bodyLimit({ maxSize: 4_000 }), async (c) => {
    const refuse = (reason: "bad_request" | "bad_choices") =>
      c.json({ status: "refused", reason } satisfies ClerkAnswer, 400);
    const body = readBody(await c.req.json().catch(() => null), ["coupleId", "choices"]);
    if (!body || typeof body.coupleId !== "string") return refuse("bad_request");
    const answers = readAnswers(body.choices);
    if (!answers) return refuse("bad_choices");
    const answer = await filing.fileVisitor(body.coupleId, answers);
    return c.json(answer, answer.status === "refused" ? 400 : 200);
  });
  app.onError((error, c) => {
    console.error("clerk:", error.message);
    return c.json({ error: "unavailable" }, 503);
  });
  return app;
}
