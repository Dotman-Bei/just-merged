import { describe, expect, it } from "vitest";
import { BOOKINGS, linesOf } from "@jm/content/couples";
import { marry } from "@jm/merge/wedding";
import type { FinishedWedding } from "@jm/shared/api";
import { checkLine } from "@jm/shared/check";
import type { Writer } from "@jm/shared/gemini";
import { columnist, stockAnnouncement } from "../src/column.ts";

const weddings = BOOKINGS.map((booking): FinishedWedding => {
  const names = { older: booking.olderName, newer: booking.newerName };
  const wedding = marry({ title: booking.title, names, ...linesOf(booking) }, { 1: "newer", 2: "newer" });
  if (!wedding.ok) throw new Error(wedding.problem);
  return {
    id: booking.id,
    title: booking.title,
    names,
    date: booking.date,
    settledBy: booking.expects === "marries" ? "agent" : "owner",
    number: "0001",
    filedAt: "now",
    certificate: wedding.certificate,
    links: { merged: "m", certificate: "c" },
    announcement: null,
  };
});
const leftovers = weddings.find((w) => w.id === "leftovers");
if (!leftovers) throw new Error("no leftovers");
const writer = (...texts: string[]): Writer & { prompts: string[] } => {
  const prompts: string[] = [];
  return {
    model: "m",
    prompts,
    writeJson: async (prompt) => {
      prompts.push(prompt);
      const announcement = texts.shift();
      if (announcement === undefined) throw new Error("down");
      return { announcement };
    },
  };
};

describe("the wedding column", () => {
  it("prints an announcement that passes the check", async () => {
    const text = "The gravy wore a blue jug. Marcus had already finished the pie.";
    expect(await columnist(writer(text))(leftovers)).toBe(text);
  });

  it("asks again after a made-up detail, then prints the stock announcement", async () => {
    const dot = writer("Steve caught the bouquet.", "All 400 guests cried.", "Elvis sang.");
    expect(await columnist(dot)(leftovers)).toBe(stockAnnouncement(leftovers));
    expect(dot.prompts[1]).toContain('"Steve"');
    expect(await columnist(writer())(leftovers)).toBe("Leftovers list: Leftovers and Leftovers (1) are now one file of 7 lines. Nobody objected.");
  });

  it("has a true stock announcement for every booking", () => {
    for (const wedding of weddings) {
      const texts = [wedding.title, wedding.names.older, wedding.names.newer, String(wedding.certificate.totals.mergedLines)];
      expect(checkLine(stockAnnouncement(wedding), { texts }), wedding.id).toEqual({ ok: true });
    }
  });
});
