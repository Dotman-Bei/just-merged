import type {
  Certificate,
  CertificateEntry,
  Choice,
  Choices,
  DocLine,
  FileNames,
  MergePlan,
} from "./types.ts";

export interface Finished {
  merged: DocLine[];
  certificate: Certificate;
}

function lineAt(lines: readonly DocLine[], index: number): DocLine {
  const line = lines[index];
  if (!line) throw new Error(`no line ${index}`);
  return line;
}

/** Builds the merged file from the two originals and the answers. Every objection needs an answer. */
export function finishMerge(
  older: readonly DocLine[],
  newer: readonly DocLine[],
  plan: MergePlan,
  choices: Choices,
  title: string,
  names: FileNames,
): Finished {
  const merged: DocLine[] = [];
  const entries: CertificateEntry[] = plan.entries.map((entry) => {
    const old = entry.older === null ? null : lineAt(older, entry.older);
    const recent = entry.newer === null ? null : lineAt(newer, entry.newer);
    let choice: Choice | null = null;
    let kept: (DocLine | null)[];
    if (entry.objection !== null) {
      choice = choices[entry.objection] ?? null;
      if (choice === null) throw new Error(`objection ${entry.objection} has no answer`);
      kept = choice === "both" ? [old, recent] : [choice === "older" ? old : recent];
    } else {
      kept = [recent ?? old];
    }
    const lines = kept.filter((line): line is DocLine => line !== null);
    merged.push(...lines);
    return {
      kind: entry.kind,
      olderLine: entry.older === null ? null : entry.older + 1,
      newerLine: entry.newer === null ? null : entry.newer + 1,
      olderText: old?.text ?? null,
      newerText: recent?.text ?? null,
      kept: lines.map((line) => line.text),
      choice,
    };
  });
  const count = (kind: CertificateEntry["kind"]): number =>
    entries.filter((entry) => entry.kind === kind).length;
  return {
    merged,
    certificate: {
      title,
      names,
      entries,
      totals: {
        olderLines: older.length,
        newerLines: newer.length,
        mergedLines: merged.length,
        shared: count("shared"),
        reworded: count("reworded"),
        settled: count("objection"),
        olderOnly: count("older-only"),
        newerOnly: count("newer-only"),
      },
    },
  };
}
