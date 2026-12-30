import { describe, expect, it } from "vitest";
import { BOOKINGS, bookingFolder, linesOf, LOBBY } from "@jm/content/couples";
import { planMerge } from "@jm/merge/plan";
import { marry } from "@jm/merge/wedding";

const planOf = (id: string) => {
  const couple = [...LOBBY, ...BOOKINGS].find((c) => c.id === id);
  if (!couple) throw new Error(`no couple ${id}`);
  const { older, newer } = linesOf(couple);
  return planMerge(older, newer);
};

describe("the thirteen couples", () => {
  it("has four in the lobby and one booking a day from December 31 to January 8", () => {
    expect(LOBBY.map((c) => c.id)).toEqual(["potluck", "cabin", "mirror", "hand-me-down"]);
    expect(BOOKINGS.map((b) => b.date)).toEqual([
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
      "2027-01-07",
      "2027-01-08",
    ]);
    expect(new Set([...LOBBY, ...BOOKINGS].map((c) => c.id)).size).toBe(13);
  });

  it("gives every couple a clear newer file", () => {
    for (const couple of [...LOBBY, ...BOOKINGS]) {
      expect(Date.parse(couple.newerModified), couple.id).toBeGreaterThan(Date.parse(couple.olderModified));
      expect(couple.newerName).not.toBe(couple.olderName);
    }
  });

  it("gives the potluck three objections, with dinner first, and keeps the nut allergy", () => {
    const plan = planOf("potluck");
    expect(plan.objections.map((o) => [o.olderText, o.newerText])).toEqual([
      ["Dinner is at 6:00 pm", "Dinner is at 7:30 pm"],
      ["Headcount: 12", "Headcount: 14"],
      ["Dana brings the ham", "Marcus brings the ham"],
    ]);
    const potluck = LOBBY[0];
    if (!potluck) throw new Error("no potluck");
    const wedding = marry(
      { title: potluck.title, names: { older: potluck.olderName, newer: potluck.newerName }, ...linesOf(potluck) },
      { 1: "newer", 2: "newer", 3: "newer" },
    );
    expect(wedding.ok && wedding.merged.some((line) => line.text.includes("nut allergy"))).toBe(true);
  });

  it("gives the cabin one objection and turns the other two lobby pairs away", () => {
    expect(planOf("cabin").objections.map((o) => o.newerText)).toEqual(["Door code: 4417"]);
    expect(planOf("mirror").bloodTest.verdict).toBe("identical");
    expect(planOf("hand-me-down").bloodTest).toMatchObject({ verdict: "contains", keep: "newer" });
  });

  it.each(BOOKINGS.map((b) => [bookingFolder(b), b] as const))("%s does what the calendar says", (_, booking) => {
    const plan = planOf(booking.id);
    expect(plan.bloodTest.verdict).toBe("related");
    if (booking.expects === "marries") expect(plan.objections).toEqual([]);
    else expect(plan.objections.length).toBeGreaterThan(0);
  });

  it("has seven couples that marry themselves and two that wait", () => {
    expect(BOOKINGS.filter((b) => b.expects === "marries")).toHaveLength(7);
    expect(BOOKINGS.filter((b) => b.expects === "waits").map((b) => b.date)).toEqual(["2026-12-31", "2027-01-03"]);
  });
});
