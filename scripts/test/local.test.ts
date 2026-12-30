import { describe, expect, it } from "vitest";
import type { FileAnswer, PublicList } from "@jm/shared/api";
import type { OwnerView } from "../../apps/registry/src/owner.ts";
import { pretend } from "../local.ts";

const json = (body: unknown) => ({
  method: "POST",
  headers: { "content-type": "application/json", origin: "http://localhost", host: "localhost" },
  body: JSON.stringify(body),
});

describe("the pretend chapel", () => {
  it("has married, waiting and lobby couples, and closes the loop when the owner settles one", async () => {
    const { chapel, owner } = await pretend();
    const list = async () => ((await (await chapel.request("/api/registry")).json()) as PublicList).list;
    expect((await list())?.finished.map((w) => w.title)).toEqual(["Leftovers list", "New Year's Day brunch"]);

    const { waiting } = (await (await owner.request("/api/waiting")).json()) as OwnerView;
    expect(waiting.map((w) => w.objections > 0)).toEqual([true, true]);
    const first = waiting[0];
    const choices = Array.from({ length: first?.objections ?? 0 }, (_, i) => ({ objection: i + 1, choice: "newer" }));
    expect((await owner.request(`/api/waiting/${first?.id}/settle`, json({ choices }))).status).toBe(200);
    expect((await list())?.finished.map((w) => w.settledBy)).toContain("owner");

    const view = (await (await chapel.request("/api/couples/potluck")).json()) as { objections: { id: number }[] };
    const answers = view.objections.map(({ id }) => ({ objection: id, choice: "both" }));
    const filed = await chapel.request("/api/file", json({ coupleId: "potluck", choices: answers }));
    expect(((await filed.json()) as FileAnswer).status).toBe("filed");
  });
});
