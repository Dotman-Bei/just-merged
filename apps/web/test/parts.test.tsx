// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Couple, Dot } from "../src/ui/art.tsx";
import { count, dayName, FileLabel, vegasTime, Waiting } from "../src/ui/parts.tsx";

afterEach(cleanup);

describe("the look", () => {
  it("ships every font its tokens name", () => {
    const css = readFileSync("apps/web/src/ui/tokens.css", "utf8");
    const fonts = [...css.matchAll(/url\("\/(fonts\/[^"]+)"\)/g)].map((found) => found[1]);
    expect(fonts).toHaveLength(3);
    for (const font of [...fonts, "fonts/OFL.txt", "icon.svg"]) expect(existsSync(`apps/web/assets/${font}`), font).toBe(true);
  });

  it("says which file is which in words, and keeps drawings away from screen readers", () => {
    const { container } = render(
      <>
        <FileLabel side="older" name="Potluck FINAL.docx" />
        <Dot />
        <Couple joined />
      </>,
    );
    expect(container.textContent).toBe("olderPotluck FINAL.docx");
    for (const drawing of container.querySelectorAll("svg")) expect(drawing.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("writes days, Las Vegas times and counts", () => {
    expect(dayName("2027-01-02")).toBe("Sat, Jan 2");
    expect(vegasTime("2027-01-02T16:00:00Z")).toBe("Jan 2, 8:00 AM PST");
    expect([count(1, "line"), count(2, "line"), count(2, "entry", "entries")]).toEqual(["1 line", "2 lines", "2 entries"]);
  });

  it("offers another try when something can't load", () => {
    const reload = vi.fn();
    render(<Waiting status="failed" what="the couples" reload={reload} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
