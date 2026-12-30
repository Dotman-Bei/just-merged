import { certificateLines } from "./certificate.ts";
import { writeDocx } from "./docx-write.ts";
import { finishMerge } from "./finish.ts";
import { planMerge } from "./plan.ts";
import { recount } from "./recount.ts";
import type { Certificate, Choices, DocLine, FileNames, Stamp } from "./types.ts";

export interface Pair {
  title: string;
  names: FileNames;
  older: DocLine[];
  newer: DocLine[];
}

export type Wedding =
  | { ok: true; merged: DocLine[]; certificate: Certificate }
  | { ok: false; problem: string };

/** Merge, then recount. Nothing may be filed or downloaded unless this returns ok. */
export function marry(pair: Pair, choices: Choices): Wedding {
  const plan = planMerge(pair.older, pair.newer);
  if (plan.bloodTest.verdict !== "related") {
    return { ok: false, problem: `no wedding: ${plan.bloodTest.verdict}` };
  }
  const unanswered = plan.objections.find((objection) => !choices[objection.id]);
  if (unanswered) return { ok: false, problem: `objection ${unanswered.id} has no answer` };
  const { merged, certificate } = finishMerge(
    pair.older,
    pair.newer,
    plan,
    choices,
    pair.title,
    pair.names,
  );
  const check = recount(pair.older, pair.newer, merged, certificate);
  return check.ok ? { ok: true, merged, certificate } : { ok: false, problem: check.problem };
}

export const mergedDocx = (merged: readonly DocLine[]): Uint8Array => writeDocx(merged);

export const certificateDocx = (certificate: Certificate, stamp: Stamp | null = null): Uint8Array =>
  writeDocx(certificateLines(certificate, stamp));
