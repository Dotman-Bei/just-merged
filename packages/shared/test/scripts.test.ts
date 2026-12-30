import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ScriptShelf } from "@jm/shared/scripts";

describe("the script shelf", () => {
  const dir = mkdtempSync(join(tmpdir(), "jm-"));
  const url = (slot: string): string => `/audio/${slot}.mp3`;
  const now = new Date("2026-12-31T20:00:00Z");

  it("keeps lines and recordings, and one new take leaves the others alone", () => {
    const shelf = new ScriptShelf(dir);
    expect(shelf.load("potluck", "recorded", url)).toBeNull();
    shelf.save("potluck", { lines: { vows: "One.", pronounced: "Two." }, stock: ["vows"], model: "m" }, { vows: null, pronounced: new Uint8Array([7]) }, "v", now);
    shelf.save("potluck", { lines: { vows: "New take." }, stock: [], model: "m" }, { vows: new Uint8Array([8]) }, "v", now);
    expect(new ScriptShelf(dir).load("potluck", "recorded", url)).toEqual({
      source: "recorded",
      lines: { vows: { text: "New take.", audio: "/audio/vows.mp3" }, pronounced: { text: "Two.", audio: "/audio/pronounced.mp3" } },
    });
    expect(shelf.audio("potluck", "vows")).toEqual(new Uint8Array([8]));
  });

  it("never reads outside its folder", () => {
    const shelf = new ScriptShelf(dir);
    expect(shelf.audio("..", "vows")).toBeNull();
    expect(shelf.audio("potluck", "../potluck/vows")).toBeNull();
    expect(shelf.audio("potluck", "missing")).toBeNull();
  });
});
