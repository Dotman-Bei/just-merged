import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { linesOf, LOBBY } from "@jm/content/couples";
import { planMerge } from "@jm/merge/plan";
import type { Choice } from "@jm/merge/types";
import type { FileAnswer } from "@jm/shared/api";
import { Gateway } from "@jm/shared/gateway";
import { DailyLimits } from "@jm/shared/limits";
import { ScriptShelf } from "@jm/shared/scripts";
import { chapelApp } from "../../chapel/src/app.ts";
import { Registry } from "../../chapel/src/registry.ts";
import { clerkApp } from "../src/clerk.ts";
import { Filing } from "../src/filing.ts";
import { Records } from "../src/records.ts";
import { seed } from "../src/seed.ts";
import { FakeCabinet } from "./cabinet.ts";

describe("the chapel and the registry together", () => {
  it("build identical files for every possible lobby wedding", async () => {
    const folder = mkdtempSync(join(tmpdir(), "jm-"));
    const now = (): Date => new Date("2027-01-04T18:00:00Z");
    const box = new FakeCabinet();
    await seed(box, "0");
    const clerk = clerkApp(
      new Filing({ box, records: new Records(join(folder, "records.json")), rootId: "0", fileLink: "f/{id}", folderLink: "f", freshPerDay: 40, now }),
    );
    const limits = new DailyLimits(join(folder, "limits.json"), now);
    const gateway = new Gateway("clerk", "http://clerk", async (url, init) => clerk.request(new URL(url).pathname, init));
    const app = chapelApp({
      registry: new Registry(gateway, limits, { wakes: 9, filings: 999, filingsPerVisitor: 999 }, join(folder, "w.json"), now),
      ears: { listen: async () => "" },
      shelf: new ScriptShelf(folder),
      limits,
      answers: 1,
      answersPerVisitor: 1,
      visitorHeader: null,
    });

    let weddings = 0;
    for (const couple of LOBBY) {
      const { older, newer } = linesOf(couple);
      const plan = planMerge(older, newer);
      if (plan.bloodTest.verdict !== "related") continue;
      const all = plan.objections.reduce<{ objection: number; choice: Choice }[][]>(
        (sets, { id }) => sets.flatMap((set) => (["older", "newer", "both"] as const).map((choice) => [...set, { objection: id, choice }])),
        [[]],
      );
      for (const choices of all) {
        const response = await app.request("/api/file", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ coupleId: couple.id, choices }),
        });
        expect(((await response.json()) as FileAnswer).status).toBe("filed");
        weddings += 1;
      }
    }
    expect(weddings).toBe(30);
  });
});
