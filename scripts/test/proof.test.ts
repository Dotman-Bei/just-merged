import { describe, expect, it } from "vitest";
import { problems, prove, readReport, type Rows, trustedHeaders, writeReport } from "../proof.ts";
import { connected, failed, fakeFly } from "./fake-fly.ts";

const quiet = (): void => undefined;
const visit = async (_: string, sent: Record<string, string>) => ({
  host: "chapel.example",
  "x-forwarded-for": sent["x-forwarded-for"] ? `${sent["x-forwarded-for"]}, 198.51.100.4` : "198.51.100.4",
  "fly-client-ip": "198.51.100.4",
});
const good: Parameters<typeof fakeFly>[0] = [
  [/connectors find -o acme -s chapel box/, JSON.stringify({ match: "restricted" })],
  [/connectors find .* gemini/, connected("gemini")],
  [/connectors find .* deepgram/, connected("deepgram")],
  [/connectors find .* box/, connected("box")],
  [/probe\.mjs gemini/, '{"ok":true,"works":["interactions"]}'],
  [/probe\.mjs deepgram/, '{"ok":true,"heard":"Keep both of them, please."}'],
  [/-s registry .*probe\.mjs box/, '{"ok":true,"rootId":"77","fileId":"8","keptDate":true}'],
  [/-s chapel .*probe\.mjs box/, '{"ok":false,"error":"box failed with 403"}'],
  [/-s chapel .*curl .*clerk--registry/, '{"ok":true,"rootId":"77","fileId":"9"}'],
  [/-s registry .*curl .*127/, '{"ok":true,"page":"Just Merged owner page"}'],
  [/-s chapel .*curl .*http--registry/, failed],
  [/sprites url/, "https://chapel-x1.sprites.app/\n"],
];

describe("the connector proof", () => {
  it("passes when every check does, once the two done by hand are marked", async () => {
    const { fly, commands } = fakeFly(good);
    const said: string[] = [];
    const rows = await prove(fly, "gemini-3.5-flash-lite", visit, (line) => said.push(line));
    expect(problems(rows).map((p) => p[0])).toEqual(["6", "7"]);
    expect(said.join("\n")).toContain("BOX_ROOT_ID=77");
    expect(said.join("\n")).toContain("your address is 198.51.100.4.");
    expect(said.join("\n")).toContain("VISITOR_HEADER=fly-client-ip");
    const cold = commands.indexOf("sprites stop -o acme registry --cold");
    expect(commands.findIndex((c) => c.includes("clerk--registry"))).toBeGreaterThan(cold);
    const byHand: Rows = { 6: { verdict: "PASS", detail: "signed in" }, 7: { verdict: "FAIL", detail: "a link per folder" } };
    expect(problems({ ...rows, ...byHand })).toEqual([]);
  });

  it.each<[string, [RegExp, string], string]>([
    ["chapel can use Box", [/-s chapel box/, connected("box")], "3"],
    ["Box answers chapel anyway", [/-s chapel .*probe\.mjs box/, '{"ok":true}'], "3"],
    ["the clerk can't be reached", [/clerk--registry/, "access denied"], "4"],
    ["chapel can open the owner page", [/http--registry/, "Just Merged owner page"], "5"],
  ])("fails when %s", async (_, wrong, id) => {
    const rows = await prove(fakeFly([wrong, ...good]).fly, "m", visit, quiet);
    expect(rows[Number(id)]?.verdict).toBe("FAIL");
    expect(problems(rows).some((p) => p.startsWith(id))).toBe(true);
  });

  it("trusts only a header that a visitor can't forge", async () => {
    expect(await trustedHeaders(visit, "https://x")).toEqual(["fly-client-ip"]);
    expect(await trustedHeaders(async () => ({ host: "x" }), "https://x")).toEqual([]);
  });

  it("writes a report it can read back, with no address in it", async () => {
    const rows = await prove(fakeFly(good).fly, "m", visit, quiet);
    const markdown = writeReport(rows, new Date(0));
    expect(readReport(markdown)[1]).toEqual(rows[1]);
    expect(readReport(markdown)[6]?.verdict).toBe("PENDING");
    for (const secret of ["198.51.100.4", "conn_1", "sprites.app", "acme"]) expect(markdown).not.toContain(secret);
  });
});
