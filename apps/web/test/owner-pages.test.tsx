// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OwnerList } from "../src/data/api.ts";
import { App } from "../src/owner/app.tsx";
import { certificateOf, pairOf, viewOf } from "./weddings.ts";

const { title, names } = pairOf("cabin");
const links = { merged: "https://box/m", certificate: "https://box/c" };

const visit = (path: string, office: OwnerList, settle: () => Response) => {
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/api/waiting") return Response.json(office);
    if (url === "/api/waiting/d3") return Response.json(viewOf("cabin", "d3"));
    if (url === "/api/waiting/d3/settle") return settle();
    return new Response("", { status: 404 });
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
};
const press = async (name: string | RegExp) => {
  const [button] = await screen.findAllByRole("button", { name });
  await act(async () => void fireEvent.click(button as HTMLElement));
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the back office", () => {
  it("lists who is waiting, and says so when nobody is", async () => {
    visit("/", { waiting: [{ id: "d3", title, names, since: "2026-12-31", objections: 1 }], settled: [] }, () => new Response());
    expect((await screen.findByRole("link", { name: new RegExp(title) })).getAttribute("href")).toBe("/wedding/d3");
    expect(screen.getByText("Since Thu, Dec 31, 1 objection")).toBeTruthy();
    cleanup();
    visit("/", { waiting: [], settled: [] }, () => new Response());
    expect(await screen.findByText(/Nobody is waiting/)).toBeTruthy();
  });

  it("settles a couple, and keeps the answers when the registry is slow", async () => {
    const settled = {
      status: "filed",
      wedding: { id: "d3", title, names, date: "2027-01-01", settledBy: "owner", number: "0007", filedAt: "Jan 1", certificate: certificateOf("cabin", { 1: "newer" }), links, announcement: null },
    };
    const answers = [Response.json({ status: "unavailable" }, { status: 503 }), Response.json(settled)];
    visit("/wedding/d3", { waiting: [], settled: [] }, () => answers.shift() ?? new Response("", { status: 500 }));
    await press("Start the ceremony");
    await press("On to the vows");
    await press("Any objections?");
    await press(/Keep the newer/);
    await press("That settles it");
    await press("Pronounce them merged");
    expect(screen.getByText(/Your answers are still here/)).toBeTruthy();
    await press("Pronounce them merged");
    expect(screen.getByText("No. 0007")).toBeTruthy();
    expect(screen.getByRole("link", { name: "the merged file" }).getAttribute("href")).toBe(links.merged);
    expect(screen.queryByRole("link", { name: /Download/ })).toBeNull();
    expect(screen.getByRole("article").textContent).toContain("Settled by: Their owner");
  });
});
