import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SRC = new URL("../src/", import.meta.url);
const ALLOWED = new Set(["fflate", "@xmldom/xmldom"]);

describe("the merge stays free of AI, network, clock and chance", () => {
  const files = readdirSync(SRC).filter((name) => name.endsWith(".ts"));

  it("finds the package's files", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files)("%s imports only its own files and two parsing libraries", (name) => {
    const source = readFileSync(new URL(name, SRC), "utf8");
    const imports = [...source.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map((m) => m[1] ?? "");
    for (const target of imports) {
      expect(target.startsWith("./") || ALLOWED.has(target), `${name} imports ${target}`).toBe(true);
    }
    expect(source).not.toMatch(/\bfetch\s*\(|Math\.random|Date\.now|new Date\(\)|process\.|WebSocket/);
  });
});
