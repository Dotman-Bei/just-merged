import type { FileNames } from "@jm/merge/types";
import { spokenName } from "./ceremony.ts";
import { pacificMoment } from "./pacific.ts";

/** When each file was last changed, in words: "Potluck FINAL was last changed on Dec 12 at 6:04 PM." */
export function changeFacts(names: FileNames, olderModified: string, newerModified: string): string[] {
  const say = (name: string, iso: string): string => {
    const [day = "", , time = ""] = pacificMoment(new Date(iso)).split(", ");
    return `${spokenName(name)} was last changed on ${day} at ${time.replace(/ P[SD]T$/, "")}.`;
  };
  return [say(names.older, olderModified), say(names.newer, newerModified)];
}
