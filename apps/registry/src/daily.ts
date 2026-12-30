import { readDocx } from "@jm/merge/docx-read";
import { planMerge } from "@jm/merge/plan";
import type { DocLine } from "@jm/merge/types";
import type { BoxItem } from "@jm/shared/box";
import { pacificDay } from "@jm/shared/pacific";
import type { Filing } from "./filing.ts";
import type { CoupleRecord, StoredPair } from "./records.ts";

export interface DailyReport {
  day: string;
  married: string[];
  waiting: string[];
  turnedAway: string[];
  skipped: string[];
  failed: string[];
}

const BOOKED = /^(\d{4}-\d{2}-\d{2})\s+(.+)$/;

const REASONS = {
  identical: "The two files are the same.",
  contains: "One file already has everything in the other.",
  unrelated: "The two files aren't versions of the same document.",
} as const;

/** Older first. Box's modified date decides, and the later name alphabetically breaks a tie. */
export function byAge(files: readonly BoxItem[]): BoxItem[] {
  const time = (file: BoxItem): number => (file.modifiedAt ? Date.parse(file.modifiedAt) : 0);
  return [...files].sort((a, b) => time(a) - time(b) || (a.name < b.name ? -1 : 1));
}

/**
 * Marries every couple that is due and has no result yet, including days that were missed. One bad
 * couple doesn't stop the others. "prepare" gets Dot's lines ready for a couple that has to wait.
 */
export async function runDaily(filing: Filing, prepare: (couple: CoupleRecord) => Promise<void>): Promise<DailyReport> {
  const { box, records } = filing.options;
  const day = pacificDay(filing.now());
  const report: DailyReport = { day, married: [], waiting: [], turnedAway: [], skipped: [], failed: [] };

  const bookings = (await box.list((await filing.folders()).couples))
    .filter((item) => item.type === "folder")
    .map((item) => {
      const [, date, title] = BOOKED.exec(item.name) ?? [];
      return { id: item.id, name: item.name, date: date ?? null, title: title ?? item.name };
    })
    .filter(({ date }) => date === null || date <= day)
    .sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.name.localeCompare(b.name));

  for (const booking of bookings) {
    const known = records.couple(booking.id);
    if (known?.status === "waiting") {
      // Gets Dot's lines ready if the run that found this couple stopped before it could.
      await prepare(known).catch(() => undefined);
      continue;
    }
    if (known && known.status !== "skipped" && known.status !== "filing") continue;
    try {
      const couple: CoupleRecord = known?.status === "filing" ? known : await meet(booking, day);
      // Another run may have met this couple while its files were being read.
      const meanwhile = known?.status === "filing" ? null : records.couple(booking.id);
      if (meanwhile && meanwhile.status !== "skipped") continue;
      if (couple.status === "skipped" || couple.status === "turned-away") {
        records.saveCouple(couple);
        (couple.status === "skipped" ? report.skipped : report.turnedAway).push(booking.name);
        continue;
      }
      if (couple.status === "waiting") {
        // Saved before Dot's lines are written, so the owner can settle it even if that part fails.
        records.saveCouple(couple);
        report.waiting.push(booking.name);
        await prepare(couple).catch(() => undefined);
        continue;
      }
      records.saveCouple(couple);
      const wedding = await filing.fileCouple(couple.id, couple.choices ?? {}, couple.settledBy);
      (wedding ? report.married : report.failed).push(booking.name);
    } catch (error) {
      console.error("daily:", error instanceof Error ? error.message : "failed");
      report.failed.push(booking.name);
    }
  }
  return report;

  async function meet(booking: { id: string; date: string | null; title: string }, today: string): Promise<CoupleRecord> {
    const base: CoupleRecord = {
      id: booking.id,
      title: booking.title,
      date: today,
      names: null,
      status: "skipped",
      reason: null,
      pair: null,
      choices: null,
      settledBy: "agent",
      ticket: null,
      wedding: null,
    };
    const inside = await box.list(booking.id);
    const files = byAge(inside.filter((item) => item.type === "file" && /\.docx$/i.test(item.name)));
    const [older, newer] = files;
    if (!older || !newer || files.length !== 2) return { ...base, reason: `It needs two Word files and has ${files.length}.` };

    const names = { older: older.name, newer: newer.name };
    const lines: DocLine[][] = [];
    for (const file of [older, newer]) {
      const read = readDocx(await box.download(file.id));
      if (!read.ok) return { ...base, names, reason: `${file.name} can't be married: ${read.reason}.` };
      lines.push(read.lines);
    }
    const pair: StoredPair = {
      title: booking.title,
      names,
      older: lines[0] ?? [],
      newer: lines[1] ?? [],
      olderModified: older.modifiedAt ?? "",
      newerModified: newer.modifiedAt ?? "",
    };
    const { bloodTest, objections } = planMerge(pair.older, pair.newer);
    if (bloodTest.verdict !== "related") {
      const keep = bloodTest.keep ? ` Keep ${names[bloodTest.keep]}.` : "";
      return { ...base, names, status: "turned-away", reason: REASONS[bloodTest.verdict] + keep };
    }
    return { ...base, names, pair, status: objections.length > 0 ? "waiting" : "filing" };
  }
}
