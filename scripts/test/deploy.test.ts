import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { deploy } from "../deploy.ts";
import { Fly } from "../fly.ts";
import { rehearse, runDailyNow } from "../jobs.ts";
import { connected, failed, fakeFly } from "./fake-fly.ts";

const env = {
  GEMINI_MODEL: "gemini-3.5-flash-lite",
  GEMINI_API: "interactions",
  BOX_ROOT_ID: "77",
  BOX_FILE_LINK: "https://box.example/s/x/file/{id}",
  BOX_FOLDER_LINK: "https://box.example/s/x",
};
const good: Parameters<typeof fakeFly>[0] = [
  [/connectors find .* gemini/, connected("gemini")],
  [/connectors find .* deepgram/, connected("deepgram")],
  [/-s registry box/, connected("box")],
  [/automations get/, failed],
  [/sprites url/, "https://x.sprites.app"],
];

describe("deploying", () => {
  it("registers each service with only its own settings", () => {
    const { fly, commands } = fakeFly(good);
    deploy(fly, env, () => undefined);
    const service = (start: string): string => commands.find((c) => c.startsWith(`sprites services register -o acme -s ${start}`)) ?? "";
    expect(service("chapel http")).toMatch(/--port 8080 --cwd \/home\/sprite\/app\/current .*--restart always -- \/home\/sprite\/app\/node main\.mjs$/);
    expect(service("chapel http")).not.toContain("BOX");
    expect(service("registry http")).toBe("sprites services register -o acme -s registry http --port 8080");
    expect(service("registry clerk")).toMatch(/--port 8081 --cwd \/home\/sprite\/app\/current .*--restart always -- \/home\/sprite\/app\/node main\.mjs$/);
    expect(service("registry clerk")).toContain("--env BOX_GATEWAY=http://sprite.internal/v1/gateway/box/conn_1");
    expect(commands.indexOf(service("registry http"))).toBeLessThan(commands.indexOf(service("registry clerk")));
    expect(commands).toContain(
      "sprites automations create -o acme registry daily-wedding --cron 0 8 * * * --timezone America/Los_Angeles --exec " +
        "--after sleep_if_woken --timeout 10m -- curl -sS --fail-with-body --retry 3 --retry-delay 20 --retry-connrefused " +
        "-X POST http://127.0.0.1:8082/daily",
    );
    expect(commands.filter((c) => c.includes("--url-auth"))).toEqual(["sprites config update -o acme chapel --url-auth public"]);
  });

  it("can leave the registry alone", () => {
    const { fly, commands } = fakeFly(good);
    deploy(fly, env, () => undefined, true);
    expect(commands.filter((c) => /-s registry|acme registry/.test(c))).toEqual([]);
  });

  it("changes nothing when a setting or a connector is missing", () => {
    const lacking = fakeFly(good);
    expect(() => deploy(lacking.fly, { ...env, BOX_ROOT_ID: "" }, () => undefined)).toThrow("BOX_ROOT_ID");
    const refused = fakeFly([[/chapel deepgram/, '{"match":"restricted"}'], ...good]);
    expect(() => deploy(refused.fly, env, () => undefined)).toThrow("deepgram connector");
    expect([...lacking.commands, ...refused.commands].filter((c) => !c.includes("connectors find"))).toEqual([]);
  });
});

describe("the jobs", () => {
  it("leaves the Jan 1 morning to the schedule", () => {
    const { fly, commands } = fakeFly();
    expect(() => runDailyNow(fly, new Date("2027-01-01T10:00:00+01:00"))).toThrow("not now");
    expect(() => runDailyNow(fly, new Date("2027-01-01T17:14:00+01:00"))).toThrow("not now");
    runDailyNow(fly, new Date("2026-12-31T18:00:00+01:00"));
    runDailyNow(fly, new Date("2027-01-01T18:00:00+01:00"));
    expect(commands).toEqual(Array(2).fill("sprites automations run -o acme registry daily-wedding"));
  });

  it("rehearses one couple or one line, and nothing that isn't a name", () => {
    const { fly, commands } = fakeFly(good);
    expect(() => rehearse(fly, env, ["potluck", "vows"])).toThrow("didn't come back");
    expect(commands.some((c) => c.endsWith("rehearse.mjs potluck vows"))).toBe(true);
    expect(() => rehearse(fly, env, ["potluck; rm -rf /"])).toThrow("couple's ID");
  });

  it("brings the rehearsal back for the repo, wherever the copy lands", () => {
    const into = mkdtempSync(join(tmpdir(), "jm-"));
    const fly = new Fly((args) => {
      const command = args.join(" ");
      if (command.includes("file pull")) {
        mkdirSync("dist/pulled/scripts/potluck", { recursive: true });
        writeFileSync("dist/pulled/scripts/potluck/script.json", "{}");
      }
      return { code: 0, out: command.includes("connectors find") ? connected("x") : "" };
    }, "acme");
    rehearse(fly, env, [], into);
    expect(readFileSync(join(into, "potluck", "script.json"), "utf8")).toBe("{}");
  });
});
