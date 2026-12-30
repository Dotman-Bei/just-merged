import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { certificateLines } from "@jm/merge/certificate";
import { parseText, toText } from "@jm/merge/text";
import { marry, type Pair } from "@jm/merge/wedding";
import { choicesFor, clipType, MAX_CLIP, readAnswers, readBody } from "@jm/shared/answers";
import type { DriveThruFinish, DriveThruOpening, Heard } from "@jm/shared/api";
import { type Ceremony, ceremonyFor, type DotScript, slotsFor } from "@jm/shared/ceremony";
import type { Voice } from "@jm/shared/deepgram";
import { recordLines, stockScript, writeLines } from "@jm/shared/dot";
import type { Writer } from "@jm/shared/gemini";
import { answerAloud, type ChapelTools, visitorOf } from "./app.ts";

export interface DriveThruTools extends ChapelTools {
  writer: Writer;
  voice: Voice;
  weddingsPerVisitor: number;
  weddings: number;
}

const MAX_CHARACTERS = 5_000;
const MAX_LINES = 100;
/** What Dot may say aloud in one wedding. Lines past this keep their captions. */
const MAX_SPOKEN = 1_500;
// Two boxes at four bytes a character, plus JSON escapes and answers.
const MAX_BODY = 100_000;

const NAMES = { older: "First version", newer: "Second version" };

interface Texts {
  older: unknown;
  newer: unknown;
}

/** The two boxes as a pair, or why they can't be used. Nothing here is written down or logged. */
export function readBoxes({ older, newer }: Texts): { pair: Pair; ceremony: Ceremony } | { problem: "empty" | "too_long" } {
  if (typeof older !== "string" || typeof newer !== "string") return { problem: "empty" };
  if (older.length > MAX_CHARACTERS || newer.length > MAX_CHARACTERS) return { problem: "too_long" };
  const pair: Pair = { title: "your document", names: NAMES, older: parseText(older), newer: parseText(newer) };
  if (pair.older.length === 0 || pair.newer.length === 0) return { problem: "empty" };
  if (pair.older.length > MAX_LINES || pair.newer.length > MAX_LINES) return { problem: "too_long" };
  return { pair, ceremony: ceremonyFor("drive-thru", pair) };
}

/** Keeps the lines Dot will have breath for, in the order she says them. */
export function withinBreath(ceremony: Ceremony, lines: Record<string, string>): Record<string, string> {
  let left = MAX_SPOKEN;
  const spoken: Record<string, string> = {};
  for (const slot of slotsFor(ceremony)) {
    const text = lines[slot] ?? "";
    if (text.length > left) break;
    left -= text.length;
    spoken[slot] = text;
  }
  return spoken;
}

/** Adds the drive-thru window. Every request carries the text again, so the server keeps none of it. */
export function addDriveThru(app: Hono, tools: DriveThruTools): void {
  const limit = bodyLimit({ maxSize: MAX_BODY });

  app.post("/api/drive-thru", limit, async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["older", "newer"]);
    const read = readBoxes(body ?? { older: null, newer: null });
    if ("problem" in read) return c.json({ status: "problem", problem: read.problem } satisfies DriveThruOpening, 400);
    const view = { ...read.ceremony, script: stockScript(read.ceremony) };
    return c.json({ status: "open", view } satisfies DriveThruOpening);
  });

  app.post("/api/drive-thru/lines", limit, async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["older", "newer"]);
    const read = readBoxes(body ?? { older: null, newer: null });
    if ("problem" in read) return c.json({ error: read.problem }, 400);
    const { pair, ceremony } = read;
    const visitor = visitorOf(c, tools);
    const charges = [{ name: "drive-thru", limit: tools.weddings }];
    if (visitor) charges.push({ name: `drive-thru ${visitor}`, limit: tools.weddingsPerVisitor });
    if (!tools.limits.take(charges)) return c.json(stockScript(ceremony));

    const written = await writeLines(
      { ceremony, olderLines: pair.older.map((l) => l.text), newerLines: pair.newer.map((l) => l.text), facts: [] },
      tools.writer,
      { takes: 1, timeoutMs: 8_000 },
    );
    // A stock question quotes the visitor's lines word for word, so it stays a caption. A line Gemini
    // wrote is spoken, and may quote some of their words. DRIVE_THRU_NOTICE tells them Deepgram gets those.
    const spoken = Object.entries(withinBreath(ceremony, written.lines)).filter(
      ([slot]) => !(slot.startsWith("objection-") && written.stock.includes(slot)),
    );
    const audio = await recordLines(Object.fromEntries(spoken), tools.voice);
    const script: DotScript = {
      source: written.stock.length === Object.keys(written.lines).length ? "stock" : "live",
      lines: Object.fromEntries(
        Object.entries(written.lines).map(([slot, text]) => {
          const bytes = audio[slot];
          return [slot, { text, audio: bytes ? `data:audio/mpeg;base64,${Buffer.from(bytes).toString("base64")}` : null }];
        }),
      ),
    };
    return c.json(script);
  });

  app.post("/api/drive-thru/answer", bodyLimit({ maxSize: MAX_CLIP + MAX_BODY }), async (c) => {
    const form = await c.req.formData().catch(() => null);
    const clip = form?.get("clip");
    const read = readBoxes({ older: form?.get("older"), newer: form?.get("newer") });
    if ("problem" in read || !(clip instanceof Blob) || clip.size > MAX_CLIP) return c.json({ error: "bad_request" }, 400);
    const type = clipType(clip.type);
    const objection = read.ceremony.objections.find((o) => o.id === Number(form?.get("objection")));
    if (!objection || !type) return c.json({ error: "bad_request" }, 400);
    return c.json((await answerAloud(c, tools, objection, new Uint8Array(await clip.arrayBuffer()), type)) satisfies Heard);
  });

  app.post("/api/drive-thru/finish", limit, async (c) => {
    const body = readBody(await c.req.json().catch(() => null), ["older", "newer", "choices"]);
    const read = readBoxes(body ?? { older: null, newer: null });
    const answers = readAnswers(body?.choices);
    const choices = "problem" in read || !answers ? null : choicesFor(read.ceremony.objections, answers);
    if ("problem" in read || !choices) return c.json({ error: "called_off" }, 400);
    const wedding = marry(read.pair, choices);
    if (!wedding.ok) return c.json({ error: "called_off" }, 400);
    return c.json({
      certificate: wedding.certificate,
      mergedText: toText(wedding.merged),
      certificateText: toText(certificateLines(wedding.certificate)),
    } satisfies DriveThruFinish);
  });
}
