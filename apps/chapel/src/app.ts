import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { Choices, Objection } from "@jm/merge/types";
import { certificateDocx, marry, mergedDocx } from "@jm/merge/wedding";
import { choicesFor, clipType, hashesOf, hearAnswer, MAX_CLIP, readAnswers, readBody } from "@jm/shared/answers";
import type { Answer, FileAnswer, FinishView, Heard } from "@jm/shared/api";
import type { CeremonyView } from "@jm/shared/ceremony";
import type { Ears } from "@jm/shared/deepgram";
import { stockScript } from "@jm/shared/dot";
import type { DailyLimits } from "@jm/shared/limits";
import type { ScriptShelf } from "@jm/shared/scripts";
import { cards, lobby, type LobbyCouple } from "./lobby.ts";
import type { Registry } from "./registry.ts";

export interface ChapelTools {
  registry: Registry;
  ears: Ears;
  shelf: ScriptShelf;
  limits: DailyLimits;
  answersPerVisitor: number;
  answers: number;
  /** The request header that carries a visitor's address, if the connector proof found one to trust. */
  visitorHeader: string | null;
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** A scrambled, one-day visitor ID, or null when no header can be trusted. */
export function visitorOf(c: Context, tools: Pick<ChapelTools, "limits" | "visitorHeader">): string | null {
  const address = tools.visitorHeader ? c.req.header(tools.visitorHeader)?.split(",")[0]?.trim() : undefined;
  return address ? tools.limits.visitor(address) : null;
}

/** Counts a spoken answer, then listens. Over the limit it answers like a service that is down: tap instead. */
export async function answerAloud(c: Context, tools: ChapelTools, objection: Objection, clip: Uint8Array, type: string): Promise<Heard> {
  const visitor = visitorOf(c, tools);
  const charges = [{ name: "answers", limit: tools.answers }];
  if (visitor) charges.push({ name: `answers ${visitor}`, limit: tools.answersPerVisitor });
  return tools.limits.take(charges) ? hearAnswer(tools.ears, clip, type, objection) : { heard: null, choice: null };
}

/** Answers travel in download links as "1.newer_2.both". */
export const packAnswers = (answers: readonly Answer[]): string =>
  answers.map(({ objection, choice }) => `${objection}.${choice}`).join("_");

export const unpackAnswers = (packed: string): Answer[] | null =>
  packed === ""
    ? []
    : readAnswers(
        packed.split("_").map((part) => {
          const [objection, choice] = part.split(".");
          return { objection: Number(objection), choice };
        }),
      );

function married(couple: LobbyCouple, answers: readonly Answer[] | null) {
  const choices: Choices | null = answers && choicesFor(couple.ceremony.objections, answers);
  if (!choices) return null;
  const wedding = marry(couple.pair, choices);
  return wedding.ok ? wedding : null;
}

export function chapelApp(tools: ChapelTools): Hono {
  const { registry, shelf } = tools;
  const app = new Hono();

  app.use("/api/*", async (c, next) => {
    await next();
    if (!c.res.headers.has("cache-control")) c.header("cache-control", "no-store");
  });

  app.get("/api/couples", (c) => c.json(cards()));

  app.get("/api/couples/:id", (c) => {
    const couple = lobby.get(c.req.param("id"));
    if (!couple) return c.json({ error: "unknown_couple" }, 404);
    const { ceremony } = couple;
    if (ceremony.bloodTest.verdict === "related") registry.wake();
    const script = shelf.load(ceremony.id, "recorded", (slot) => `/api/couples/${ceremony.id}/audio/${slot}.mp3`);
    return c.json({ ...ceremony, script: script ?? stockScript(ceremony) } satisfies CeremonyView);
  });

  app.get("/api/couples/:id/audio/:file", (c) => {
    const audio = shelf.audio(c.req.param("id"), c.req.param("file").replace(/\.mp3$/, ""));
    if (!audio) return c.notFound();
    return c.body(audio, 200, { "content-type": "audio/mpeg", "cache-control": "public, max-age=300" });
  });

  app.post("/api/answer", bodyLimit({ maxSize: MAX_CLIP }), async (c) => {
    const objections = lobby.get(c.req.query("couple") ?? "")?.ceremony.objections;
    const objection = objections?.find((o) => o.id === Number(c.req.query("objection")));
    const type = clipType(c.req.header("content-type"));
    if (!objection || !type) return c.json({ error: "bad_request" }, 400);
    return c.json(await answerAloud(c, tools, objection, new Uint8Array(await c.req.arrayBuffer()), type));
  });

  app.post("/api/finish", bodyLimit({ maxSize: 4_000 }), async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["coupleId", "choices"]);
    const couple = lobby.get(String(body?.coupleId));
    const answers = readAnswers(body?.choices);
    const wedding = couple && married(couple, answers);
    if (!couple || !answers || !wedding) return c.json({ error: "called_off" }, 400);
    const link = (what: string): string => `/api/couples/${couple.content.id}/${what}.docx?answers=${packAnswers(answers)}`;
    return c.json({
      certificate: wedding.certificate,
      downloads: { merged: link("merged"), certificate: link("certificate") },
    } satisfies FinishView);
  });

  app.get("/api/couples/:id/:file{(merged|certificate)\\.docx}", (c) => {
    const couple = lobby.get(c.req.param("id"));
    const wedding = couple && married(couple, unpackAnswers(c.req.query("answers") ?? ""));
    if (!couple || !wedding) return c.json({ error: "called_off" }, 400);
    const merged = c.req.param("file") === "merged.docx";
    const bytes = merged ? mergedDocx(wedding.merged) : certificateDocx(wedding.certificate);
    const name = `${couple.content.title} - ${merged ? "merged" : "certificate"}.docx`;
    return c.body(bytes as Uint8Array<ArrayBuffer>, 200, {
      "content-type": DOCX,
      "content-disposition": `attachment; filename="${name}"`,
    });
  });

  app.post("/api/file", bodyLimit({ maxSize: 4_000 }), async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["coupleId", "choices"]);
    const couple = lobby.get(String(body?.coupleId));
    const answers = readAnswers(body?.choices);
    const wedding = couple && married(couple, answers);
    if (!couple || !answers || !wedding) {
      return c.json({ status: "refused", reason: "bad_request" } satisfies FileAnswer, 400);
    }
    const seen = hashesOf(wedding.merged, wedding.certificate);
    return c.json(await registry.file({ coupleId: couple.content.id, choices: answers }, seen, visitorOf(c, tools)));
  });

  app.get("/api/registry", async (c) => c.json(await registry.list()));

  app.onError((error, c) => {
    console.error("chapel:", error.name);
    return c.json({ error: "unavailable" }, 503);
  });
  return app;
}
