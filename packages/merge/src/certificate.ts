import type { Certificate, CertificateEntry, DocLine, Stamp } from "./types.ts";

const heading = (text: string, level = 2): DocLine => ({ kind: "heading", level, text });
const paragraph = (text: string): DocLine => ({ kind: "paragraph", level: 0, text });
const item = (text: string): DocLine => ({ kind: "item", level: 1, text });

function describe(entry: CertificateEntry): string {
  const older = `older line ${entry.olderLine}`;
  const newer = `newer line ${entry.newerLine}`;
  switch (entry.kind) {
    case "shared":
      return `${older}, ${newer}: ${entry.newerText}`;
    case "reworded":
      return `Kept ${newer}: ${entry.newerText} | Also written, ${older}: ${entry.olderText}`;
    case "older-only":
      return `${older}: ${entry.olderText}`;
    case "newer-only":
      return `${newer}: ${entry.newerText}`;
    case "objection":
      if (entry.choice === "both") {
        return `Kept both. ${older}: ${entry.olderText} | ${newer}: ${entry.newerText}`;
      }
      return entry.choice === "older"
        ? `Kept ${older}: ${entry.olderText} | Turned down ${newer}: ${entry.newerText}`
        : `Kept ${newer}: ${entry.newerText} | Turned down ${older}: ${entry.olderText}`;
  }
}

/** The certificate as a document. The stamp is the registry's and is left out of comparisons. */
export function certificateLines(certificate: Certificate, stamp: Stamp | null = null): DocLine[] {
  const { totals, names } = certificate;
  const lines: DocLine[] = [
    heading("JUST MERGED", 1),
    paragraph(`This certifies the marriage of two versions of ${certificate.title}.`),
    paragraph(`Older: ${names.older}`),
    paragraph(`Newer: ${names.newer}`),
    paragraph(
      `Every line is accounted for: ${totals.olderLines} from the older file, ` +
        `${totals.newerLines} from the newer file, ${totals.mergedLines} in the merged file.`,
    ),
  ];
  const groups: [CertificateEntry["kind"], string][] = [
    ["objection", "Settled by the witness"],
    ["older-only", "Only in the older file, kept"],
    ["newer-only", "Only in the newer file, kept"],
    ["reworded", "Same words, written differently"],
    ["shared", "In both files"],
  ];
  for (const [kind, title] of groups) {
    const entries = certificate.entries.filter((entry) => entry.kind === kind);
    if (entries.length === 0) continue;
    lines.push(heading(`${title} (${entries.length})`), ...entries.map((entry) => item(describe(entry))));
  }
  if (stamp) {
    lines.push(heading("Filed"), paragraph(`No. ${stamp.number}, filed ${stamp.filedAt}`));
  }
  return lines;
}
