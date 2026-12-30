// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOBBY } from "@jm/content/couples";
import type { CoupleCard, FinishedWedding, PublicList, WeddingList } from "@jm/shared/api";
import { FICTION_NOTICE } from "../src/data/notices.ts";
import { App } from "../src/public/app.tsx";
import { certificateOf, pairOf } from "./weddings.ts";

const couples: CoupleCard[] = LOBBY.map((c) => ({ id: c.id, title: c.title, names: { older: c.olderName, newer: c.newerName } }));
const { title, names } = pairOf("cabin");
const wedding: FinishedWedding = {
  id: "d1",
  title: "Leftovers list",
  names,
  date: "2027-01-02",
  settledBy: "agent",
  number: "0002",
  filedAt: "Jan 2, 2027, 8:00 AM PST",
  certificate: certificateOf("cabin", { 1: "newer" }),
  links: { merged: "https://box/m", certificate: "https://box/c" },
  announcement: null,
};
const list: WeddingList = {
  finished: [wedding],
  waiting: [{ id: "d3", title: "Secret gift swap rules", names, since: "2026-12-31", objections: 1 }],
  turnedAway: [],
  visitorsToday: 4,
  folderLink: "https://box/folder",
  asOf: "2027-01-02T17:00:00Z",
};

const visit = (path: string, registry: PublicList | null) => {
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/api/couples") return Response.json(couples);
    if (url === "/api/registry" && registry) return Response.json(registry);
    return new Response("", { status: 503 });
  });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the lobby", () => {
  it("offers every couple even when the registry can't answer", async () => {
    visit("/", null);
    expect(await screen.findAllByText("Take them down the aisle")).toHaveLength(couples.length);
    expect(await screen.findByText(/we can't show who got married/)).toBeTruthy();
    expect(screen.getByText(FICTION_NOTICE)).toBeTruthy();
    expect(screen.getByRole("link", { name: new RegExp(title) }).getAttribute("href")).toBe("/wedding/cabin");
  });
});

describe("the registry", () => {
  it("shows who is married and who is waiting, and dates an old copy", async () => {
    visit("/registry", { list, stale: true });
    expect((await screen.findByRole("link", { name: "Leftovers list" })).getAttribute("href")).toBe("/registry/d1");
    expect(screen.getByText("Married by the agent")).toBeTruthy();
    expect(screen.getByText("Secret gift swap rules")).toBeTruthy();
    expect(screen.getByText(/our last copy, from Jan 2, 9:00 AM PST/)).toBeTruthy();
  });

  it("leaves no gap without an announcement, and shows one when there is one", async () => {
    visit("/registry", { list, stale: false });
    await screen.findByText("Married by the agent");
    expect(document.querySelector(".entry .big")).toBeNull();
    cleanup();
    visit("/registry", { list: { ...list, finished: [{ ...wedding, announcement: "They met in Downloads." }] }, stale: false });
    expect(await screen.findByText("They met in Downloads.")).toBeTruthy();
  });

  it("says so when nobody has married yet", async () => {
    visit("/registry", { list: { ...list, finished: [], waiting: [] }, stale: false });
    expect(await screen.findByText(/Nobody yet/)).toBeTruthy();
    expect(screen.getByText("Nobody is waiting.")).toBeTruthy();
  });

  it("opens a stamped certificate, and knows when there isn't one", async () => {
    visit("/registry/d1", { list, stale: false });
    expect((await screen.findByRole("article")).textContent).toContain("No. 0002");
    expect(screen.getByRole("link", { name: "Open the merged file in Box" }).getAttribute("href")).toBe("https://box/m");
    cleanup();
    visit("/registry/nobody", { list, stale: false });
    expect(await screen.findByText("No such wedding")).toBeTruthy();
  });
});
