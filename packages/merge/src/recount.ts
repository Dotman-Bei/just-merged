import type { Certificate, CertificateEntry, DocLine } from "./types.ts";

export type Recount = { ok: true } | { ok: false; problem: string };

const bad = (problem: string): Recount => ({ ok: false, problem });

/**
 * Checks a finished wedding against the two originals, using nothing the merge worked out except the
 * certificate it is checking. Any mismatch calls the wedding off.
 */
export function recount(
  older: readonly DocLine[],
  newer: readonly DocLine[],
  merged: readonly DocLine[],
  certificate: Certificate,
): Recount {
  const seenOlder = older.map(() => 0);
  const seenNewer = newer.map(() => 0);
  const expected: DocLine[] = [];
  const tally = { shared: 0, reworded: 0, objection: 0, "older-only": 0, "newer-only": 0 };

  for (const [k, entry] of certificate.entries.entries()) {
    const where = `entry ${k + 1}`;
    const old = entry.olderLine === null ? null : (older[entry.olderLine - 1] ?? undefined);
    const recent = entry.newerLine === null ? null : (newer[entry.newerLine - 1] ?? undefined);
    if (old === undefined || recent === undefined) return bad(`${where} names a line that isn't there`);
    if ((old?.text ?? null) !== entry.olderText) return bad(`${where} misquotes the older file`);
    if ((recent?.text ?? null) !== entry.newerText) return bad(`${where} misquotes the newer file`);
    if (entry.olderLine !== null) seenOlder[entry.olderLine - 1] = (seenOlder[entry.olderLine - 1] ?? 0) + 1;
    if (entry.newerLine !== null) seenNewer[entry.newerLine - 1] = (seenNewer[entry.newerLine - 1] ?? 0) + 1;

    const lines = keptLines(entry, old, recent);
    if (!lines) return bad(`${where} doesn't fit its group`);
    if (lines.length !== entry.kept.length || lines.some((line, i) => line.text !== entry.kept[i])) {
      return bad(`${where} keeps the wrong words`);
    }
    expected.push(...lines);
    tally[entry.kind] += 1;
  }

  const missedOlder = seenOlder.findIndex((count) => count !== 1);
  if (missedOlder !== -1) return bad(`older line ${missedOlder + 1} is counted ${seenOlder[missedOlder]} times`);
  const missedNewer = seenNewer.findIndex((count) => count !== 1);
  if (missedNewer !== -1) return bad(`newer line ${missedNewer + 1} is counted ${seenNewer[missedNewer]} times`);

  if (merged.length !== expected.length) return bad("the merged file has the wrong number of lines");
  for (const [k, line] of merged.entries()) {
    const want = expected[k];
    if (!want || line.text !== want.text || line.kind !== want.kind || line.level !== want.level) {
      return bad(`merged line ${k + 1} isn't the kept line`);
    }
  }

  const t = certificate.totals;
  const totalsMatch =
    t.olderLines === older.length &&
    t.newerLines === newer.length &&
    t.mergedLines === merged.length &&
    t.shared === tally.shared &&
    t.reworded === tally.reworded &&
    t.settled === tally.objection &&
    t.olderOnly === tally["older-only"] &&
    t.newerOnly === tally["newer-only"];
  return totalsMatch ? { ok: true } : bad("the totals don't add up");
}

function keptLines(
  entry: CertificateEntry,
  old: DocLine | null,
  recent: DocLine | null,
): DocLine[] | null {
  if (entry.kind !== "objection" && entry.choice !== null) return null;
  switch (entry.kind) {
    case "shared":
      return old && recent && old.text === recent.text ? [recent] : null;
    case "reworded":
      return old && recent && old.text !== recent.text ? [recent] : null;
    case "older-only":
      return old && !recent ? [old] : null;
    case "newer-only":
      return recent && !old ? [recent] : null;
    case "objection":
      if (!old || !recent) return null;
      if (entry.choice === "older") return [old];
      if (entry.choice === "newer") return [recent];
      return entry.choice === "both" ? [old, recent] : null;
  }
}
