import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { CHAPEL, connectorLabel, REGISTRY } from "../config.ts";
import { NODE_SCRIPT, setUp } from "../setup.ts";
import { failed, fakeFly } from "./fake-fly.ts";

const quiet = (): void => undefined;

describe("setting up the Sprites", () => {
  it("creates both Sprites with their labels and limits, and one grant", () => {
    const { fly, commands } = fakeFly([[/^sprites url/, failed], [/grants get/, failed]]);
    setUp(fly, quiet);
    expect(commands.filter((c) => !c.includes(" exec ") && !c.startsWith("sprites url"))).toEqual([
      "sprites create -o acme chapel --label chapel --label just-merged --idle-timeout 30s --skip-console",
      "sprites labels add -o acme chapel chapel",
      "sprites labels add -o acme just-merged chapel",
      "sprites config update -o acme chapel --idle-timeout 30s",
      `sprites spend-limit set -o acme chapel ${CHAPEL.dollars}`,
      "sprites create -o acme registry --label registry --label just-merged --idle-timeout 15s --skip-console",
      "sprites labels add -o acme registry registry",
      "sprites labels add -o acme just-merged registry",
      "sprites config update -o acme registry --idle-timeout 15s",
      `sprites spend-limit set -o acme registry ${REGISTRY.dollars}`,
      "sprites grants get -o acme chapel-to-clerk --service clerk",
      "sprites grants create -o acme chapel-to-clerk --service clerk --source-label chapel --target-label registry",
    ]);
  });

  it("names the one label that lets the right Sprites use each connector", () => {
    const { fly, commands } = fakeFly([[/connectors find/, '{"match":"restricted"}']]);
    setUp(fly, quiet);
    const carriers = (service: string): string[] =>
      [CHAPEL.name, REGISTRY.name].filter((sprite) => commands.includes(`sprites labels add -o acme ${connectorLabel(service)} ${sprite}`));
    expect(carriers("gemini")).toEqual(["chapel", "registry"]);
    expect(carriers("deepgram")).toEqual(["chapel", "registry"]);
    expect(carriers("box")).toEqual(["registry"]);
    expect(() => fly.mustGateway("chapel", "gemini")).toThrow('list the label "just-merged" and no other');
    expect(() => fly.mustGateway("registry", "box")).toThrow('list the label "registry" and no other');
  });

  it("creates nothing twice", () => {
    const { fly, commands } = fakeFly();
    setUp(fly, quiet);
    expect(commands.filter((c) => / create /.test(c))).toEqual([]);
  });

  it("keeps the two limits at $4 or less, because passing $5 bills the whole month", () => {
    expect(Number(CHAPEL.dollars) + Number(REGISTRY.dollars)).toBeLessThanOrEqual(4);
  });

  it("stops at the first command that fails", () => {
    const { fly } = fakeFly([[/spend-limit/, failed]]);
    expect(() => setUp(fly, quiet)).toThrow("spend-limit set failed");
  });

  it("installs Node with a script that a plain shell accepts", () => {
    const checked = spawnSync("sh", ["-n"], { input: NODE_SCRIPT, encoding: "utf8" });
    if (checked.error) return; // no sh on this computer
    expect(checked.stderr).toBe("");
  });
});
