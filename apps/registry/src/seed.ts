import { bookingFolder, BOOKINGS, type CoupleContent, linesOf, LOBBY } from "@jm/content/couples";
import { mergedDocx } from "@jm/merge/wedding";
import type { FileCabinet } from "@jm/shared/box";
import { FOLDERS } from "./filing.ts";

/** Puts the thirteen couples in Box. Files that are already there are left alone. Returns what it added. */
export async function seed(box: FileCabinet, rootId: string): Promise<string[]> {
  const added: string[] = [];
  const put = async (parent: string, folder: string, couple: CoupleContent): Promise<void> => {
    const id = await box.ensureFolder(parent, folder);
    const { older, newer } = linesOf(couple);
    for (const [name, lines, modified] of [
      [couple.olderName, older, couple.olderModified],
      [couple.newerName, newer, couple.newerModified],
    ] as const) {
      const { existed } = await box.upload(id, name, mergedDocx(lines), modified);
      if (!existed) added.push(`${folder}/${name}`);
    }
  };
  const lobby = await box.ensureFolder(rootId, FOLDERS.lobby);
  for (const couple of LOBBY) await put(lobby, couple.title, couple);
  const couples = await box.ensureFolder(rootId, FOLDERS.couples);
  for (const booking of BOOKINGS) await put(couples, bookingFolder(booking), booking);
  return added;
}
