import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { DiskStore } from "@jm/shared/disk";
import { DailyLimits } from "@jm/shared/limits";
import { pacificDay, pacificMoment } from "@jm/shared/pacific";

let folder = "";
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "jm-"));
});

describe("the disk store", () => {
  it("starts empty, keeps changes and leaves no half-written file", () => {
    const store = new DiskStore(join(folder, "deep", "a.json"), () => ({ n: 0 }));
    expect(store.read()).toEqual({ n: 0 });
    store.update((value) => {
      value.n += 1;
    });
    expect(new DiskStore(join(folder, "deep", "a.json"), () => ({ n: 0 })).read()).toEqual({ n: 1 });
    expect(readdirSync(join(folder, "deep"))).toEqual(["a.json"]);
  });
});

describe("Pacific time", () => {
  it("turns the day at midnight in Las Vegas, not in UTC", () => {
    expect(pacificDay(new Date("2027-01-01T07:59:59Z"))).toBe("2026-12-31");
    expect(pacificDay(new Date("2027-01-01T08:00:00Z"))).toBe("2027-01-01");
    expect(pacificMoment(new Date("2027-01-04T17:14:00Z"))).toBe("Jan 4, 2027, 9:14 AM PST");
  });
});

describe("daily limits", () => {
  let now = new Date("2027-01-04T20:00:00Z");
  const open = () => new DailyLimits(join(folder, "limits.json"), () => now);
  beforeEach(() => {
    now = new Date("2027-01-04T20:00:00Z");
  });

  it("takes all charges or none, and survives a restart", () => {
    const charges = [
      { name: "me", limit: 2 },
      { name: "everyone", limit: 3 },
    ];
    expect([open().take(charges), open().take(charges), open().take(charges)]).toEqual([true, true, false]);
    expect(open().used("everyone")).toBe(2);
  });

  it("resets at midnight Pacific", () => {
    expect(open().take([{ name: "a", limit: 1 }])).toBe(true);
    now = new Date("2027-01-05T07:59:00Z");
    expect(open().take([{ name: "a", limit: 1 }])).toBe(false);
    now = new Date("2027-01-05T08:01:00Z");
    expect(open().used("a")).toBe(0);
    expect(open().take([{ name: "a", limit: 1 }])).toBe(true);
  });

  it("scrambles addresses with a key that changes daily, and never stores the address", () => {
    const today = open().visitor("203.0.113.9");
    expect(open().visitor("203.0.113.9")).toBe(today);
    expect(open().visitor("203.0.113.10")).not.toBe(today);
    expect(readFileSync(join(folder, "limits.json"), "utf8")).not.toContain("203.0.113");
    now = new Date("2027-01-05T20:00:00Z");
    expect(open().visitor("203.0.113.9")).not.toBe(today);
  });
});
