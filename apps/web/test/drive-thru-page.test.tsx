// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DRIVE_THRU_NOTICE } from "../src/data/notices.ts";
import { App } from "../src/public/app.tsx";
import { viewOf } from "./weddings.ts";

const view = viewOf("cabin", "window");
const stock = view.script;

const visit = (opening: () => Response, lines: () => Response) => {
  const fetch = vi.fn(async (url: string) => (url === "/api/drive-thru" ? opening() : url === "/api/drive-thru/lines" ? lines() : new Response("", { status: 503 })));
  vi.stubGlobal("fetch", fetch);
  render(
    <MemoryRouter initialEntries={["/drive-thru"]}>
      <App />
    </MemoryRouter>,
  );
  return fetch;
};
const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));
const paste = (older: string, newer: string) => {
  fireEvent.change(screen.getByLabelText(/The older version/), { target: { value: older } });
  fireEvent.change(screen.getByLabelText(/The newer version/), { target: { value: newer } });
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the drive-thru window", () => {
  it("shows where the text goes before anything is sent, and won't send an empty box or a long one", async () => {
    const fetch = visit(() => new Response(), () => new Response());
    expect(screen.getByText(DRIVE_THRU_NOTICE)).toBeTruthy();
    paste("one line", "  ");
    await press("Marry them");
    expect(screen.getByRole("alert").textContent).toBe("Both boxes need some text.");
    for (const long of ["x".repeat(5_001), "x\n".repeat(101)]) {
      paste("one line", long);
      await press("Marry them");
      expect(screen.getByRole("alert").textContent).toContain("too long for the window");
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps the text when the window is stuck or the text is too long", async () => {
    const openings = [new Response("", { status: 503 }), Response.json({ status: "problem", problem: "too_long" }, { status: 400 })];
    visit(() => openings.shift() ?? new Response(), () => new Response());
    paste("one", "two");
    await press("Marry them");
    expect(screen.getByRole("alert").textContent).toContain("The window is stuck");
    await press("Marry them");
    expect(screen.getByRole("alert").textContent).toContain("too long for the window");
    expect(screen.getByLabelText(/The older version/)).toHaveProperty("value", "one");
  });

  it("opens on stock lines and swaps in Dot's own", async () => {
    let arrive: (response: Response) => void = () => undefined;
    const late = new Promise<Response>((resolve) => (arrive = resolve));
    vi.stubGlobal("fetch", (url: string) => (url === "/api/drive-thru" ? Promise.resolve(Response.json({ status: "open", view })) : late));
    render(
      <MemoryRouter initialEntries={["/drive-thru"]}>
        <App />
      </MemoryRouter>,
    );
    paste("one", "two");
    await press("Marry them");
    await press("Start the ceremony");
    expect(screen.getByText(`“${stock.lines["blood-test"]?.text}”`)).toBeTruthy();
    await act(async () => arrive(Response.json({ source: "live", lines: { ...stock.lines, "blood-test": { text: "Well, look who pulled up.", audio: null } } })));
    expect(await screen.findByText("“Well, look who pulled up.”")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Mute" })).toBeTruthy();
  });
});
