import { createHash } from "node:crypto";
import { certificateDocx, mergedDocx } from "@jm/merge/wedding";
import type { Certificate, Choices, DocLine, Objection } from "@jm/merge/types";
import type { Answer, Hashes, Heard } from "./api.ts";
import type { Ears } from "./deepgram.ts";
import { hintsFor, matchAnswer } from "./hear.ts";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasOnly = (value: Record<string, unknown>, keys: readonly string[]): boolean =>
  Object.keys(value).length === keys.length && keys.every((key) => key in value);

/** Reads a list of answers, refusing anything but known fields and the three choices. */
export function readAnswers(value: unknown): Answer[] | null {
  if (!Array.isArray(value) || value.length > 200) return null;
  const answers: Answer[] = [];
  for (const item of value as unknown[]) {
    if (!isRecord(item) || !hasOnly(item, ["objection", "choice"])) return null;
    const { objection, choice } = item;
    if (typeof objection !== "number" || !Number.isInteger(objection)) return null;
    if (choice !== "older" && choice !== "newer" && choice !== "both") return null;
    answers.push({ objection, choice });
  }
  return answers;
}

/** Reads a body with exactly these fields, or null. */
export function readBody<K extends string>(value: unknown, keys: readonly K[]): Record<K, unknown> | null {
  return isRecord(value) && hasOnly(value, keys) ? (value as Record<K, unknown>) : null;
}

/** One answer for every objection and nothing else, or null. */
export function choicesFor(objections: readonly Objection[], answers: readonly Answer[]): Choices | null {
  const choices: Choices = {};
  for (const { objection, choice } of answers) {
    if (choices[objection] || !objections.some((o) => o.id === objection)) return null;
    choices[objection] = choice;
  }
  return answers.length === objections.length ? choices : null;
}

const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** What the two Sprites compare: the merged file and the certificate without its stamp. */
export const hashesOf = (merged: readonly DocLine[], certificate: Certificate): Hashes => ({
  merged: sha256(mergedDocx(merged)),
  certificate: sha256(certificateDocx(certificate)),
});

export const MAX_CLIP = 160_000;

/** The recording's type if it is one we take, without codec details. */
export function clipType(header: string | undefined): string | null {
  const type = (header ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  return ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav"].includes(type) ? type : null;
}

/** Turns a recording into an answer. The recording is not kept. */
export async function hearAnswer(ears: Ears, clip: Uint8Array, type: string, objection: Objection): Promise<Heard> {
  try {
    const heard = await ears.listen(clip, type, hintsFor(objection));
    return { heard, choice: matchAnswer(heard, objection) };
  } catch {
    return { heard: null, choice: null };
  }
}
