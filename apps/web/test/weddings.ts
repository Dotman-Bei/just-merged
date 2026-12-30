import { linesOf, LOBBY } from "@jm/content/couples";
import type { Certificate, Choices } from "@jm/merge/types";
import { marry, type Pair } from "@jm/merge/wedding";
import { ceremonyFor, type CeremonyView } from "@jm/shared/ceremony";
import { stockScript } from "@jm/shared/dot";

/** Real lobby couples for the page tests. */
export function pairOf(coupleId: string): Pair {
  const couple = LOBBY.find((c) => c.id === coupleId);
  if (!couple) throw new Error(`no ${coupleId}`);
  return { title: couple.title, names: { older: couple.olderName, newer: couple.newerName }, ...linesOf(couple) };
}

export function viewOf(coupleId: string, id = coupleId): CeremonyView {
  const ceremony = ceremonyFor(id, pairOf(coupleId));
  return { ...ceremony, script: stockScript(ceremony) };
}

export function certificateOf(coupleId: string, choices: Choices): Certificate {
  const wedding = marry(pairOf(coupleId), choices);
  if (!wedding.ok) throw new Error(wedding.problem);
  return wedding.certificate;
}
