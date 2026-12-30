import { cpSync, existsSync, rmSync } from "node:fs";
import { pacificDay } from "@jm/shared/pacific";
import { CHAPEL, DAILY, HOME, REGISTRY } from "./config.ts";
import { chapelSettings } from "./deploy.ts";
import { type Fly, isMain, openFly } from "./fly.ts";

const PULLED = "dist/pulled";

/** Puts the thirteen couples in Box. */
export const seedBox = (fly: Fly): string => fly.mustSh(REGISTRY.name, "curl -sS --fail-with-body -X POST http://127.0.0.1:8082/seed");

/** Starts the daily run by hand. The Jan 1 couple is for the scheduled run alone, so that morning is off limits. */
export function runDailyNow(fly: Fly, now: Date): string {
  const eight = Date.parse("2027-01-01T08:00:00-08:00");
  if (pacificDay(now) === "2027-01-01" && now.getTime() < eight + 16 * 60_000) {
    throw new Error("not now: the Jan 1 couple must be married by the scheduled run");
  }
  return fly.must("automations run", REGISTRY.name, DAILY);
}

/** Dot writes and records her lobby lines on the chapel Sprite. A copy comes back for the repo. */
export function rehearse(fly: Fly, env: Record<string, string | undefined>, only: readonly string[], into = "rehearsal"): string {
  if (!only.every((word) => /^[a-z0-9-]+$/.test(word))) throw new Error("a couple's ID, then a line's name");
  const { out } = fly.sh(CHAPEL.name, [`cd ${HOME}/current && ${HOME}/node rehearse.mjs`, ...only].join(" "), chapelSettings(fly, env), "20m");
  rmSync(PULLED, { recursive: true, force: true });
  fly.must("file pull", "-s", CHAPEL.name, "--recursive", `${HOME}/data/scripts/`, `./${PULLED}/`);
  // The copy may land in the folder itself or in one named after the source.
  const landed = [PULLED, `${PULLED}/scripts`].find((folder) => existsSync(`${folder}/potluck/script.json`));
  if (!landed) throw new Error(`the rehearsal didn't come back\n${out}`);
  cpSync(landed, into, { recursive: true });
  return out;
}

if (isMain(import.meta.url)) {
  const [job, ...rest] = process.argv.slice(2);
  const fly = openFly();
  if (job === "seed") console.log(seedBox(fly));
  else if (job === "daily") console.log(runDailyNow(fly, new Date()));
  else if (job === "rehearse") console.log(rehearse(fly, process.env, rest));
  else throw new Error("seed, daily or rehearse");
}
