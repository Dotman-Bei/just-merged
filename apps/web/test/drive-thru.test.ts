import { afterEach, describe, expect, it, vi } from "vitest";
import { driveThruHost, getLines, openWindow } from "../src/data/drive-thru.ts";

afterEach(() => vi.unstubAllGlobals());
const boxes = { older: "a", newer: "b" };

describe("the drive-thru client", () => {
  it("passes on what is wrong with a box", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ status: "problem", problem: "too_long" }, { status: 400 }));
    expect(await openWindow(boxes)).toEqual({ status: "problem", problem: "too_long" });
    await expect(getLines(boxes)).rejects.toThrow("400");
  });

  it("sends the text with each request, makes text downloads and files nothing", async () => {
    const fetch = vi.fn(async (_path: string, _init: RequestInit) => Response.json({ certificate: { title: "x" }, mergedText: "a\nb\n", certificateText: "c" }));
    vi.stubGlobal("fetch", fetch);
    const host = driveThruHost(boxes);
    const finish = await host.finish([{ objection: 1, choice: "both" }]);
    expect(finish?.downloads.merged).toMatch(/^blob:/);
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1].body))).toEqual({ ...boxes, choices: [{ objection: 1, choice: "both" }] });
    await host.listen(1, new Blob(["x"], { type: "audio/webm" }));
    expect([...(fetch.mock.calls[1]?.[1].body as FormData).keys()]).toEqual(["older", "newer", "objection", "clip"]);
    expect(host.file).toBeNull();
  });
});
