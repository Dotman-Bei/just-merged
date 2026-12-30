import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSite } from "../sites.ts";

describe("the two sets of pages", () => {
  it.each(["chapel", "registry"] as const)("builds the pages for %s, each asking only its own server", async (sprite) => {
    const into = mkdtempSync(join(tmpdir(), "jm-"));
    await buildSite(sprite, into);
    expect(readFileSync(join(into, "index.html"), "utf8")).toContain('id="root"');
    const script = readdirSync(join(into, "assets")).find((name) => name.endsWith(".js")) ?? "";
    const code = readFileSync(join(into, "assets", script), "utf8");
    // The public bundle must not even mention the owner's API.
    expect(code.includes("/api/waiting")).toBe(sprite === "registry");
  });
});
