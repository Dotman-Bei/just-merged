# Frontend UI Implementation Plan

**Goal:** Give the chapel its look: every page in the Frontend contract, on a phone and on a computer.
**Architecture:** One stylesheet of tokens and parts, and one ceremony component shared by the lobby, the owner and the drive-thru. Pages only fetch, choose words and arrange parts. All data, state, recording and sound come from the `frontend-data` plan.
**Tech Stack:** React 19.3.1, React Router 8.5.5, Vite 8.4.6, TypeScript 7.1.2, Vitest 5.1.2, happy-dom 21.0.4, @testing-library/react 16.3.3, playwright-core 1.66.1 (Tasks 5 and 7 to 9 only)
**Source spec:** docs/superpowers/specs/2026-12-30-just-merged-design.md

> **Cut gate: Thursday, December 31, 18:00 WAT.** Tasks 1 to 5 and 8 are the lobby wedding, the registry and the owner’s pages, and `release:6` waits for them. Tasks 6 and 7 belong to the drive-thru: cut them with that plan.

Notes for whoever runs this plan:

- Spec §9. The look is decided in `docs/design/frontend-reference.md`. The code below is that look, finished; copy it as it is, including the words.
- No page task is needed for the wedding column. The registry page already shows an announcement when there is one, and leaves no gap when there isn’t.
- `drive-thru:4` waits for Task 7, because without Task 6 there is no window to put live.
- In the pretend chapel, hold-to-speak always hears "the newer one", which settles nothing. Task 5 answers in its place, to show what a settled answer looks like.
- To see the pages by hand, run `npm run local` and open <http://localhost:5180> and <http://localhost:5190>. Stop it before running `npm run fits` or `npm run shots`.
- Task 8 was added after Tasks 1 to 4 were built, and Task 5 waits for it. That is why it sits before Task 5 and changes the stylesheet from Task 2.
- Task 9 was added after the pages went live. The live site needs another `npm run deploy` once it is built. Task 7 waits for it.

`Task N` means a task in this file. `Task merge:4` means Task 4 of the `merge` plan, by its manifest ID. All code below has been run: each task was built in order on top of the plans it needs, and its gate failed before the change and passed after it.

---

### Task 1: The look

**Files:**
- Create: `apps/web/src/ui/tokens.css`
- Create: `apps/web/src/ui/parts.css`
- Create: `apps/web/src/ui/art.tsx`
- Create: `apps/web/src/ui/parts.tsx`
- Create: `apps/web/assets/icon.svg`
- Create: `apps/web/assets/fonts/caprasimo.woff2`
- Create: `apps/web/assets/fonts/hanken-grotesk.woff2`
- Create: `apps/web/assets/fonts/azeret-mono.woff2`
- Create: `apps/web/assets/fonts/OFL.txt`
- Test:   `apps/web/test/parts.test.tsx`

**Depends on:** Task scaffold-proof:1
**Effort:** low
**Provides:** `apps/web/src/ui/art: Sticker(props: { children: ReactNode; dark?: boolean; className?: string }): JSX.Element`, `apps/web/src/ui/art: const Burst: () => JSX.Element`, `apps/web/src/ui/art: Dot(props: { talking?: boolean; halo?: boolean; className?: string }): JSX.Element`, `apps/web/src/ui/art: FileFace(props: { side: "older" | "newer"; className?: string }): JSX.Element`, `apps/web/src/ui/art: const Couple: (props: { joined?: boolean; className?: string }) => JSX.Element`, `apps/web/src/ui/art: const Star: () => JSX.Element`, `apps/web/src/ui/parts: useTitle(title: string): void`, `apps/web/src/ui/parts: type Shape = "round" | "cut" | "wavy"`, `apps/web/src/ui/parts: const Plate: (props: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => JSX.Element`, `apps/web/src/ui/parts: const FileLabel: (props: { side: "older" | "newer"; name: string }) => JSX.Element`, `apps/web/src/ui/parts: const WAVY = "wavy"`, `apps/web/src/ui/parts: Marquee(props: { words: readonly string[] }): JSX.Element`, `apps/web/src/ui/parts: dayName(day: string): string`, `apps/web/src/ui/parts: vegasTime(iso: string): string`, `apps/web/src/ui/parts: const count: (n: number, one: string, many?: string) => string`, `apps/web/src/ui/parts: const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element`, `apps/web/src/ui/parts: Waiting(props: { status: "loading" | "failed"; what: string; reload: () => void }): JSX.Element`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

Design tokens, the drawings and the small parts. The three fonts and their licence are already in the repo; copy them, don’t download anything.

- [ ] **Step 1: Write the failing test**

`apps/web/test/parts.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/parts.test.tsx`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Copy the fonts**

```powershell
New-Item -ItemType Directory -Force apps/web/assets/fonts
Copy-Item docs/design/fonts/* apps/web/assets/fonts/
```

- [ ] **Step 4: Write `apps/web/assets/icon.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#ffe845"/><g stroke="#000" stroke-width="4" stroke-linejoin="round"><path d="M10 16h22l6 6v28H10z" fill="#ef8c09" transform="rotate(-8 24 33)"/><path d="M26 16h22l6 6v28H26z" fill="#da59e1" transform="rotate(8 40 33)"/></g></svg>
```

- [ ] **Step 5: Write `apps/web/src/ui/tokens.css`**

```css
@font-face { font-family: "Caprasimo"; src: url("/fonts/caprasimo.woff2") format("woff2"); font-display: swap; }
@font-face { font-family: "Hanken Grotesk"; src: url("/fonts/hanken-grotesk.woff2") format("woff2"); font-weight: 100 900; font-display: swap; }
@font-face { font-family: "Azeret Mono"; src: url("/fonts/azeret-mono.woff2") format("woff2"); font-weight: 700; font-display: swap; }

:root {
  --yellow: #ffe845;
  --ink: #000;
  --cream: #fbfaf2;
  --white: #fff;
  /* The two files, everywhere: the older one is orange with cut corners, the newer one purple with wavy edges. */
  --older: #ef8c09;
  --newer: #da59e1;
  /* The stamp and bad news. */
  --red: #e93a05;
  --line: 3px;
  --rule: var(--line) solid var(--ink);
  --round: 36px;
  --gap: clamp(16px, 2.6vw, 40px);
  --edge: clamp(14px, 1.9vw, 28px);
  --band: clamp(40px, 6vw, 84px);
  --fat: "Caprasimo", "Cooper Black", Georgia, serif;
  --plain: "Hanken Grotesk", Arial, sans-serif;
  --mono: "Azeret Mono", "Courier New", monospace;
  --ease: 0.4s ease-in-out;
}

*, *::before, *::after { box-sizing: border-box; }
html { background: var(--yellow); -webkit-text-size-adjust: 100%; }
body { margin: 0; color: var(--ink); background: var(--yellow); font: 400 18px/1.35 var(--plain); letter-spacing: -0.01em; }
h1, h2, h3, p, ul, ol, dl, dd, figure, blockquote { margin: 0; padding: 0; }
ul, ol { list-style: none; }
h1, h2, h3 { font: 400 clamp(34px, 6.3vw, 91px)/1.05 var(--fat); letter-spacing: -0.028em; text-wrap: balance; }
h3 { font-size: clamp(24px, 2.6vw, 38px); }
a { color: inherit; text-underline-offset: 0.18em; text-decoration-thickness: 2px; }
button { font: inherit; color: inherit; letter-spacing: inherit; }
svg { display: block; }
:focus-visible { outline: 4px solid var(--ink); outline-offset: 4px; }
::selection { color: var(--yellow); background: var(--ink); }

.mono { font: 700 13px/1.35 var(--mono); letter-spacing: 0.02em; text-transform: uppercase; }
.lead { font-size: clamp(24px, 3.9vw, 56px); line-height: 1.18; letter-spacing: -0.045em; text-wrap: balance; }
.big { font-size: clamp(19px, 1.9vw, 27px); line-height: 1.22; letter-spacing: -0.03em; }
.break { overflow-wrap: anywhere; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}
```

- [ ] **Step 6: Write `apps/web/src/ui/parts.css`**

```css
.hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 18px; margin-top: 28px; }
.actions-center { justify-content: center; }
.band { position: relative; padding: var(--band) var(--edge); border-bottom: var(--rule); text-align: center; }
.band-white { background: var(--white); }
.band > .big { max-width: 34em; margin: 18px auto 0; text-wrap: balance; }
.notice { max-width: 44em; margin: 24px auto 0; font-size: 16px; }
.notice-bad { padding: 14px 18px; font-size: 19px; background: var(--white); border: var(--rule); border-left: 16px solid var(--red); text-align: left; }
.waiting { display: grid; justify-items: center; align-content: center; gap: 24px; min-height: 46vh; padding: var(--band) var(--edge); text-align: center; }
.plain { padding: 10px 2px; background: none; border: 0; border-bottom: var(--rule); cursor: pointer; }

/* The wavy button. Its shape sits on a layer behind the words, so the focus ring is never cut off. */
.wavy {
  --wave: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 8' preserveAspectRatio='none'%3E%3Cpath d='M0 8V4Q7-3 14 4T28 4V8Z'/%3E%3C/svg%3E");
  --wave-low: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 8' preserveAspectRatio='none'%3E%3Cpath d='M0 0V4Q7-3 14 4T28 4V0Z'/%3E%3C/svg%3E");
  position: relative; isolation: isolate; display: inline-flex; align-items: center; justify-content: center;
  min-height: 60px; padding: 16px 28px; color: var(--yellow); background: none; border: 0; cursor: pointer;
  font: 500 clamp(18px, 1.9vw, 27px)/1 var(--plain); letter-spacing: -0.03em; text-transform: uppercase; text-decoration: none; text-align: center;
}
.wavy::before {
  content: ""; position: absolute; inset: 0; z-index: -1; background: var(--ink);
  mask: var(--wave) 0 0 / 28px 8px repeat-x, var(--wave-low) 0 100% / 28px 8px repeat-x, linear-gradient(#000 0 0) 0 50% / 100% calc(100% - 15px) no-repeat;
}
.wavy:hover::before, .wavy:focus-visible::before { animation: wave 0.9s linear infinite; }
@keyframes wave { to { mask-position: 28px 0, 28px 100%, 0 50%; } }
.wavy-plain { color: var(--ink); }
.wavy-plain::before { background: var(--cream); }
.band:not(.band-white) .wavy-plain::before, .booth .wavy-plain::before { background: var(--white); }
.band-white .wavy-plain::before { background: var(--yellow); }
.wavy-huge { min-height: 96px; padding: 28px 44px; font-size: clamp(24px, 3.4vw, 48px); }
.wavy:disabled { cursor: not-allowed; opacity: 0.38; }
.wavy:disabled::before { animation: none; }

/* Labels: rounded, cut-cornered, wavy. */
.plate { --fill: var(--yellow); position: relative; isolation: isolate; display: inline-flex; max-width: 100%; padding: 7px 12px; }
.tone-older { --fill: var(--older); }
.tone-newer { --fill: var(--newer); }
.plate::before, .plate::after { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--ink); }
.plate::after { inset: var(--line); background: var(--fill); }
.plate-round::before { border-radius: 14px; }
.plate-round::after { border-radius: 11px; }
.plate-cut::before { --cut: 10px; clip-path: polygon(var(--cut) 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)), 0 var(--cut)); }
.plate-cut::after { --cut: 8px; clip-path: polygon(var(--cut) 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)), 0 var(--cut)); }
.plate-wavy { padding-block: 9px; }
.plate-wavy::before, .plate-wavy::after {
  --up: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 6' preserveAspectRatio='none'%3E%3Cpath d='M0 6V3Q4-2 8 3T16 3V6Z'/%3E%3C/svg%3E");
  --down: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 6' preserveAspectRatio='none'%3E%3Cpath d='M0 0V3Q4-2 8 3T16 3V0Z'/%3E%3C/svg%3E");
  mask: var(--up) 0 0 / 16px 6px repeat-x, var(--down) 0 100% / 16px 6px repeat-x, linear-gradient(#000 0 0) 0 50% / 100% calc(100% - 11px) no-repeat;
}
.plate-wavy::after { mask-position: -3px 0, -3px 100%, 0 50%; }
.file-label { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; text-align: left; line-height: 1.2; }
.file-label .plate { flex: none; min-width: 78px; justify-content: center; }

.sticker { position: relative; display: inline-grid; place-items: center; width: 168px; aspect-ratio: 1; transform: rotate(-12deg); transition: transform 0.5s cubic-bezier(0.51, 0.73, 0.28, 1.2); }
.sticker > * { grid-area: 1 / 1; }
.sticker .mono { position: relative; width: 58%; text-align: center; }
.sticker .burst { fill: var(--yellow); }
.sticker-dark { color: var(--yellow); }
.sticker-dark .burst { fill: var(--ink); }
.sticker:hover { transform: rotate(8deg) scale(1.06); }
.burst { width: 100%; height: 100%; stroke: var(--ink); }

.marquee { display: flex; overflow: hidden; padding: 18px 0; border-bottom: var(--rule); }
.marquee-strip { display: flex; flex: none; animation: slide 40s linear infinite; }
.marquee-strip > span { display: flex; align-items: center; gap: 28px; padding-right: 28px; white-space: nowrap; }
.star { width: 1.2em; height: 1.2em; }
@keyframes slide { to { transform: translateX(-100%); } }

.tilted { white-space: nowrap; }
.tilted > [aria-hidden] > span { display: inline-block; color: var(--yellow); -webkit-text-stroke: 0.075em var(--ink); paint-order: stroke fill; transform: rotate(-9deg) translateY(-0.03em); }
.tilted > [aria-hidden] > span:nth-child(even) { transform: rotate(7deg) translateY(0.05em); }
.tilted > [aria-hidden] > span:nth-child(3n) { transform: rotate(-3deg) translateY(0.02em); }

/* The two files, and the moment they become one. */
.couple { display: flex; justify-content: center; }
.couple .file { width: 46%; }
.couple .file-older { transform: rotate(-7deg) translateX(5%); }
.couple .file-newer { transform: rotate(7deg) translateX(-5%); }
.couple-joined .file-older { transform: rotate(-5deg) translateX(32%); }
.couple-joined .file-newer { transform: rotate(5deg) translateX(-32%); }
.dot-mouth { transform-box: fill-box; transform-origin: 50% 0; }
.dot-talking .dot-mouth { animation: talk 0.26s ease-in-out infinite alternate; }
@keyframes talk { from { transform: scaleY(0.35); } to { transform: scaleY(1.1); } }

.tally { display: grid; grid-template-columns: repeat(3, 1fr); margin: 36px 0; border-block: var(--rule); }
.tally > div { display: flex; flex-direction: column; justify-content: space-between; gap: 8px; padding: 14px 10px 6px; }
.tally > div + div { border-left: var(--rule); }
.tally dd { font: 400 clamp(48px, 8vw, 116px)/1 var(--fat); letter-spacing: -0.03em; }

.certificate { max-width: 1080px; margin: 40px auto; padding: clamp(20px, 4vw, 56px); background: var(--white); border: var(--rule); outline: var(--rule); outline-offset: 7px; text-align: left; }
.certificate header { position: relative; display: grid; justify-items: center; gap: 16px; text-align: center; }
.certificate header .couple { width: 190px; }
.certificate header .big { max-width: 30em; }
.certificate-count { text-align: center; }
.certificate section { margin-top: 40px; }
.certificate h3 { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 20px; padding-bottom: 8px; border-bottom: var(--rule); }
.certificate li { padding: 12px 0; border-bottom: 1px solid var(--ink); }
.cert-line { display: grid; grid-template-columns: 218px 1fr; gap: 2px 18px; align-items: baseline; }
.certificate footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 24px; margin-top: 40px; }
.stamp { display: grid; justify-items: center; gap: 2px; padding: 12px 22px 14px; color: var(--red); border: 5px solid var(--red); border-radius: 14px; background: var(--white); transform: rotate(-7deg); animation: thud 0.35s cubic-bezier(0.3, 0, 0.4, 1.4); }
.stamp-word { font: 400 46px/1 var(--fat); text-transform: uppercase; }
@keyframes thud { from { opacity: 0; transform: rotate(4deg) scale(2.1); } }

@media (max-width: 640px) {
  .cert-line { grid-template-columns: 1fr; }
  .cert-line + .cert-line { margin-top: 10px; }
  .sticker { width: 138px; }
  .sticker .mono { font-size: 12px; }
}
```

- [ ] **Step 7: Write `apps/web/src/ui/art.tsx`**

```tsx
import type { ReactNode } from "react";

/** A starburst: spikes joined by shallow hollows. */
function burst(spikes: number, tip: number, dip: number, center = 100): string {
  const at = (turn: number, radius: number): string => {
    const angle = (turn / spikes) * 2 * Math.PI - Math.PI / 2;
    return `${(center + radius * Math.cos(angle)).toFixed(1)} ${(center + radius * Math.sin(angle)).toFixed(1)}`;
  };
  const sides = Array.from({ length: spikes }, (_, i) => `Q${at(i + 0.5, dip)} ${at(i + 1, tip)}`);
  return `M${at(0, tip)}${sides.join("")}Z`;
}

const BURST = burst(14, 96, 70);
const HALO = burst(22, 98, 80);

/** A sticker. The words inside are real text. */
export function Sticker({ children, dark = false, className = "" }: { children: ReactNode; dark?: boolean; className?: string }) {
  return (
    <span className={`sticker ${dark ? "sticker-dark" : ""} ${className}`}>
      <Burst />
      <span className="mono">{children}</span>
    </span>
  );
}

export const Burst = () => (
  <svg className="burst" viewBox="0 0 200 200" aria-hidden="true">
    <path d={BURST} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
  </svg>
);

/** The Reverend Dot Docx: a page with a beehive and cat-eye glasses. "talking" moves her mouth. */
export function Dot({ talking = false, halo = false, className = "" }: { talking?: boolean; halo?: boolean; className?: string }) {
  return (
    <svg className={`dot ${talking ? "dot-talking" : ""} ${className}`} viewBox="0 0 400 440" aria-hidden="true">
      {halo && <path d={HALO} transform="translate(0 0) scale(2)" fill="var(--yellow)" stroke="#000" strokeWidth="4" strokeLinejoin="round" />}
      <g stroke="#000" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
        <path d="M112 176h178v176l-46 46H112z" fill="var(--cream)" />
        <path d="M290 352h-46v46z" fill="var(--yellow)" />
        <path d="M104 190C62 150 92 104 116 92c-10-46 40-78 84-78s98 30 86 78c26 14 52 60 12 98-26-22-62-28-98-28s-70 6-96 28z" />
        <path d="M132 98c40-24 104-22 142 2M118 142c50-24 116-24 164 0M152 58c30-14 68-12 96 4" fill="none" stroke="var(--yellow)" strokeWidth="6" />
        <path d="M94 206l92 12c4 36-14 52-40 52-28 0-44-18-42-44z" fill="var(--white)" />
        <path d="M308 206l-92 12c-4 36 14 52 40 52 28 0 44-18 42-44z" fill="var(--white)" />
        <path d="M184 226c10-8 22-8 34 0" fill="none" />
      </g>
      <g className="dot-eyes">
        <ellipse cx="156" cy="240" rx="12" ry="17" />
        <ellipse cx="266" cy="240" rx="12" ry="17" />
        <circle cx="161" cy="233" r="4.5" fill="#fff" />
        <circle cx="271" cy="233" r="4.5" fill="#fff" />
      </g>
      <circle cx="150" cy="318" r="6" />
      <g className="dot-mouth">
        <path d="M168 304c24 10 56 8 84-12-2 40-24 56-46 54-22-2-36-18-38-42z" />
        <path d="M184 330c14-10 32-10 42-2-6 10-14 14-22 13-8 0-15-5-20-11z" fill="var(--red)" />
      </g>
      <g stroke="#000" strokeWidth="7" strokeLinejoin="round">
        <path d="M196 400l-52-26v52zM204 400l52-26v52z" fill="var(--red)" />
        <circle cx="200" cy="400" r="11" fill="var(--yellow)" />
      </g>
    </svg>
  );
}

/** One of the two files, with a face. */
export function FileFace({ side, className = "" }: { side: "older" | "newer"; className?: string }) {
  const look = side === "older" ? 5 : -5;
  return (
    <svg className={`file file-${side} ${className}`} viewBox="0 0 160 200" aria-hidden="true">
      <g stroke="#000" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 10h104l36 36v144H10z" fill={`var(--${side})`} />
        <path d="M114 10v36h36z" fill="var(--cream)" />
        <path d="M34 142h92M34 160h92M34 178h56" fill="none" />
        <ellipse cx="58" cy="78" rx="15" ry="20" fill="#fff" />
        <ellipse cx="102" cy="78" rx="15" ry="20" fill="#fff" />
        {side === "older" ? <path d="M38 50l28 6M122 56l-26-4M62 116c12-8 24-8 36 0" fill="none" /> : <path d="M42 46c8-6 20-6 28 0M90 46c8-6 20-6 28 0M58 110c12 14 32 14 44 0" fill="none" />}
      </g>
      <circle cx={58 + look} cy="82" r="7.5" />
      <circle cx={102 + look} cy="82" r="7.5" />
    </svg>
  );
}

/** The two files side by side. "joined" slides them into one another. */
export const Couple = ({ joined = false, className = "" }: { joined?: boolean; className?: string }) => (
  <span className={`couple ${joined ? "couple-joined" : ""} ${className}`} aria-hidden="true">
    <FileFace side="older" />
    <FileFace side="newer" />
  </span>
);

export const Star = () => (
  <svg className="star" viewBox="0 0 200 200" aria-hidden="true">
    <path d={burst(8, 98, 44)} fill="currentColor" />
  </svg>
);
```

- [ ] **Step 8: Write `apps/web/src/ui/parts.tsx`**

```tsx
import { type ReactNode, useEffect } from "react";
import { Star } from "./art.tsx";

/** The browser tab's title. */
export function useTitle(title: string): void {
  useEffect(() => {
    document.title = title === "" ? "Just Merged" : `${title} | Just Merged`;
  }, [title]);
}

export type Shape = "round" | "cut" | "wavy";

/** A label off the shelf: rounded, cut-cornered or wavy. */
export const Plate = ({ shape = "round", tone = "", children }: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => (
  <span className={`plate plate-${shape} ${tone && `tone-${tone}`}`}>
    <span>{children}</span>
  </span>
);

/** A file's name on its own label. The shape and the word say which file it is, not only the colour. */
export const FileLabel = ({ side, name }: { side: "older" | "newer"; name: string }) => (
  <span className="file-label">
    <Plate shape={side === "older" ? "cut" : "wavy"} tone={side}>
      <span className="mono">{side}</span>
    </Plate>
    <span className="break">{name}</span>
  </span>
);

/** The wavy black button every action uses. Put it on a <button>, <a> or <Link>. */
export const WAVY = "wavy";

export function Marquee({ words }: { words: readonly string[] }) {
  const strip = (
    <span className="marquee-strip">
      {[...words, ...words, ...words].map((word, i) => (
        <span key={i}>
          {word}
          <Star />
        </span>
      ))}
    </span>
  );
  return (
    <div className="marquee mono" aria-hidden="true">
      {strip}
      {strip}
    </div>
  );
}

/** "Sat, Jan 2" from "2027-01-02". */
export function dayName(day: string): string {
  const at = new Date(`${day.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(at.getTime()) ? day : at.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
}

/** A moment in Las Vegas, where the chapel is. */
export function vegasTime(iso: string): string {
  const at = new Date(iso);
  return Number.isNaN(at.getTime())
    ? iso
    : at.toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}

export const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

export const Notice = ({ children, tone = "" }: { children: ReactNode; tone?: "" | "bad" }) => (
  <p className={`notice ${tone && `notice-${tone}`}`}>{children}</p>
);

/** Shown while something loads, and when it can't. */
export function Waiting({ status, what, reload }: { status: "loading" | "failed"; what: string; reload: () => void }) {
  return (
    <div className="waiting" role="status">
      {status === "loading" ? (
        <p className="lead">One moment. Finding {what}.</p>
      ) : (
        <>
          <p className="lead">We couldn't reach {what}.</p>
          <button type="button" className={WAVY} onClick={reload}>
            Try again
          </button>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 9: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/parts.test.tsx`
Expected: PASS

- [ ] **Step 10: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): add the chapel look`


### Task 2: The ceremony

**Files:**
- Create: `apps/web/src/ui/certificate.tsx`
- Create: `apps/web/src/ui/speak.tsx`
- Create: `apps/web/src/ui/ceremony.tsx`
- Create: `apps/web/src/ui/ceremony.css`
- Create: `apps/web/test/weddings.ts`
- Test:   `apps/web/test/ceremony-stage.test.tsx`

**Depends on:** Task merge:1, Task merge:4, Task merge:5, Task shared:3, Task shared:4, Task frontend-data:1, Task frontend-data:2, Task 1
**Effort:** medium
**Provides:** `apps/web/src/ui/certificate: interface Stamped { number: string; filedAt: string }`, `apps/web/src/ui/certificate: const FiledStamp: (props: Stamped) => JSX.Element`, `apps/web/src/ui/certificate: CertificateSheet(props: { certificate: Certificate; stamp: Stamped | null; settledBy: string }): JSX.Element`, `apps/web/src/ui/speak: HoldToSpeak(props: { hearing: CeremonyState["hearing"]; onHold: () => void; onClip: (clip: Blob) => void }): JSX.Element`, `apps/web/src/ui/ceremony: interface CeremonyProps { view: CeremonyView; host: CeremonyHost; witness: string; exit: ReactNode; smallPrint?: string; script?: DotScript | null; sound?: () => ChapelSound }`, `apps/web/src/ui/ceremony: CeremonyStage(props: CeremonyProps): JSX.Element`, `apps/web/test/weddings: pairOf(coupleId: string): Pair`, `apps/web/test/weddings: viewOf(coupleId: string, id?: string): CeremonyView`, `apps/web/test/weddings: certificateOf(coupleId: string, choices: Choices): Certificate`
**Requires:** `@jm/content/couples: const LOBBY: readonly CoupleContent[]`, `@jm/content/couples: const linesOf: (couple: CoupleContent) => CoupleLines`, `@jm/merge/types: interface Certificate { title: string; names: FileNames; entries: CertificateEntry[]; totals: CertificateTotals }`, `@jm/merge/types: interface CertificateEntry { kind: EntryKind; olderLine: number | null; newerLine: number | null; olderText: string | null; newerText: string | null; kept: string[]; choice: Choice | null }`, `@jm/merge/types: interface Objection { id: number; olderText: string; newerText: string; reason: "similar" | "same-spot"; numbersDiffer: boolean; staged: boolean }`, `@jm/merge/types: type Choice = Side | "both"`, `@jm/merge/types: type Choices = Record<number, Choice>`, `@jm/merge/types: type EntryKind = "shared" | "reworded" | "objection" | "older-only" | "newer-only"`, `@jm/merge/wedding: interface Pair { title: string; names: FileNames; older: DocLine[]; newer: DocLine[] }`, `@jm/merge/wedding: marry(pair: Pair, choices: Choices): Wedding`, `@jm/shared/api: interface Answer { objection: number; choice: Choice }`, `@jm/shared/api: interface FinishView { certificate: Certificate; downloads: Links }`, `@jm/shared/api: type FileAnswer = ClerkAnswer | { status: "unavailable" } | { status: "limit" } | { status: "mismatch" }`, `@jm/shared/ceremony: ceremonyFor(id: string, pair: Pair): Ceremony`, `@jm/shared/ceremony: interface CeremonyView extends Ceremony { script: DotScript }`, `@jm/shared/ceremony: interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }`, `@jm/shared/dot: const stockScript: (ceremony: Ceremony) => DotScript`, `apps/web/src/data/api: interface CeremonyHost { listen(objection: number, clip: Blob): Promise<Heard>; finish(answers: Answer[]): Promise<FinishView | null>; file: ((answers: Answer[]) => Promise<FileAnswer>) | null }`, `apps/web/src/data/ceremony: const currentObjection: (state: CeremonyState) => Objection | null`, `apps/web/src/data/ceremony: const staged: (state: CeremonyState) => Objection[]`, `apps/web/src/data/ceremony: const tapList: (state: CeremonyState) => Objection[]`, `apps/web/src/data/ceremony: const unanswered: (state: CeremonyState) => Objection[]`, `apps/web/src/data/ceremony: interface CeremonyState { view: CeremonyView; step: Step; current: number; answers: Record<number, Choice>; hearing: "idle" | "working" | Heard; finish: "idle" | "working" | "called-off" | "failed" | FinishView; filing: "idle" | "working" | FileAnswer }`, `apps/web/src/data/ceremony: lineFor(state: CeremonyState): (DotLine & { slot: string }) | null`, `apps/web/src/data/notices: const RECORDED_LABEL = "Recorded earlier"`, `apps/web/src/data/notices: const RECORDING_NOTICE = "Your recording goes to Deepgram to be turned into text. We don't keep it. You can tap instead."`, `apps/web/src/data/sound: createSound(context?: AudioContext): ChapelSound`, `apps/web/src/data/sound: interface ChapelSound { startOrgan(): void; stopOrgan(): void; ringBells(): void; say(url: string): Promise<void>; hush(): void; setMuted(muted: boolean): void }`, `apps/web/src/data/use-ceremony: interface CeremonyControls { state: CeremonyState; next(): void; choose(objection: number, choice: Choice): void; revisit(objection: number): void; speak(clip: Blob): Promise<void>; pronounce(): Promise<void>; retryFiling(): Promise<void>; setScript(script: DotScript): void }`, `apps/web/src/data/use-ceremony: useCeremony(view: CeremonyView, host: CeremonyHost): CeremonyControls`, `apps/web/src/data/use-recorder: useRecorder(onClip: (clip: Blob) => void): Recorder`, `apps/web/src/ui/art: Dot(props: { talking?: boolean; halo?: boolean; className?: string }): JSX.Element`, `apps/web/src/ui/art: Sticker(props: { children: ReactNode; dark?: boolean; className?: string }): JSX.Element`, `apps/web/src/ui/art: const Burst: () => JSX.Element`, `apps/web/src/ui/art: const Couple: (props: { joined?: boolean; className?: string }) => JSX.Element`, `apps/web/src/ui/parts: const FileLabel: (props: { side: "older" | "newer"; name: string }) => JSX.Element`, `apps/web/src/ui/parts: const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element`, `apps/web/src/ui/parts: const Plate: (props: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => JSX.Element`, `apps/web/src/ui/parts: const WAVY = "wavy"`, `apps/web/src/ui/parts: const count: (n: number, one: string, many?: string) => string`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

One component runs every ceremony: the lobby’s, the owner’s and the drive-thru’s. The recording notice is part of the hold-to-speak control, so no page can show one without the other. Dot’s pronouncement and the bells wait until the count has come out right.

From earlier tasks, exactly as they are:

```ts
// @jm/content/couples
const LOBBY: readonly CoupleContent[]
const linesOf: (couple: CoupleContent) => CoupleLines
// @jm/merge/types
interface Certificate { title: string; names: FileNames; entries: CertificateEntry[]; totals: CertificateTotals }
interface CertificateEntry { kind: EntryKind; olderLine: number | null; newerLine: number | null; olderText: string | null; newerText: string | null; kept: string[]; choice: Choice | null }
interface Objection { id: number; olderText: string; newerText: string; reason: "similar" | "same-spot"; numbersDiffer: boolean; staged: boolean }
type Choice = Side | "both"
type Choices = Record<number, Choice>
type EntryKind = "shared" | "reworded" | "objection" | "older-only" | "newer-only"
// @jm/merge/wedding
interface Pair { title: string; names: FileNames; older: DocLine[]; newer: DocLine[] }
marry(pair: Pair, choices: Choices): Wedding
// @jm/shared/api
interface Answer { objection: number; choice: Choice }
interface FinishView { certificate: Certificate; downloads: Links }
type FileAnswer = ClerkAnswer | { status: "unavailable" } | { status: "limit" } | { status: "mismatch" }
// @jm/shared/ceremony
ceremonyFor(id: string, pair: Pair): Ceremony
interface CeremonyView extends Ceremony { script: DotScript }
interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }
// @jm/shared/dot
const stockScript: (ceremony: Ceremony) => DotScript
// apps/web/src/data/api
interface CeremonyHost { listen(objection: number, clip: Blob): Promise<Heard>; finish(answers: Answer[]): Promise<FinishView | null>; file: ((answers: Answer[]) => Promise<FileAnswer>) | null }
// apps/web/src/data/ceremony
const currentObjection: (state: CeremonyState) => Objection | null
const staged: (state: CeremonyState) => Objection[]
const tapList: (state: CeremonyState) => Objection[]
const unanswered: (state: CeremonyState) => Objection[]
interface CeremonyState { view: CeremonyView; step: Step; current: number; answers: Record<number, Choice>; hearing: "idle" | "working" | Heard; finish: "idle" | "working" | "called-off" | "failed" | FinishView; filing: "idle" | "working" | FileAnswer }
lineFor(state: CeremonyState): (DotLine & { slot: string }) | null
// apps/web/src/data/notices
const RECORDED_LABEL = "Recorded earlier"
const RECORDING_NOTICE = "Your recording goes to Deepgram to be turned into text. We don't keep it. You can tap instead."
// apps/web/src/data/sound
createSound(context?: AudioContext): ChapelSound
interface ChapelSound { startOrgan(): void; stopOrgan(): void; ringBells(): void; say(url: string): Promise<void>; hush(): void; setMuted(muted: boolean): void }
// apps/web/src/data/use-ceremony
interface CeremonyControls { state: CeremonyState; next(): void; choose(objection: number, choice: Choice): void; revisit(objection: number): void; speak(clip: Blob): Promise<void>; pronounce(): Promise<void>; retryFiling(): Promise<void>; setScript(script: DotScript): void }
useCeremony(view: CeremonyView, host: CeremonyHost): CeremonyControls
// apps/web/src/data/use-recorder
useRecorder(onClip: (clip: Blob) => void): Recorder
// apps/web/src/ui/art
Dot(props: { talking?: boolean; halo?: boolean; className?: string }): JSX.Element
Sticker(props: { children: ReactNode; dark?: boolean; className?: string }): JSX.Element
const Burst: () => JSX.Element
const Couple: (props: { joined?: boolean; className?: string }) => JSX.Element
// apps/web/src/ui/parts
const FileLabel: (props: { side: "older" | "newer"; name: string }) => JSX.Element
const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element
const Plate: (props: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => JSX.Element
const WAVY = "wavy"
const count: (n: number, one: string, many?: string) => string
```

- [ ] **Step 1: Write the failing test**

`apps/web/test/weddings.ts`:

```ts
import { linesOf, LOBBY } from "@jm/content/couples";
import type { Certificate, Choices } from "@jm/merge/types";
import { marry, type Pair } from "@jm/merge/wedding";
import { ceremonyFor, type CeremonyView } from "@jm/shared/ceremony";
import { stockScript } from "@jm/shared/dot";

/** Real lobby couples for the page tests. */
export function pairOf(coupleId: string): Pair {
  const couple = LOBBY.find((c) => c.id === coupleId);
  if (!couple) throw new Error(`no ${coupleId}`);
  return { title: couple.title, names: { older: couple.olderName, newer: couple.newerName }, ...linesOf(couple) };
}

export function viewOf(coupleId: string, id = coupleId): CeremonyView {
  const ceremony = ceremonyFor(id, pairOf(coupleId));
  return { ...ceremony, script: stockScript(ceremony) };
}

export function certificateOf(coupleId: string, choices: Choices): Certificate {
  const wedding = marry(pairOf(coupleId), choices);
  if (!wedding.ok) throw new Error(wedding.problem);
  return wedding.certificate;
}
```

`apps/web/test/ceremony-stage.test.tsx`:

```tsx
// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Answer, FileAnswer, FinishView } from "@jm/shared/api";
import type { CeremonyHost } from "../src/data/api.ts";
import { RECORDING_NOTICE } from "../src/data/notices.ts";
import type { ChapelSound } from "../src/data/sound.ts";
import { CeremonyStage } from "../src/ui/ceremony.tsx";
import { certificateOf, viewOf } from "./weddings.ts";

const finishOf = (id: string, answers: Answer[]): FinishView => ({
  certificate: certificateOf(id, Object.fromEntries(answers.map((a) => [a.objection, a.choice]))),
  downloads: { merged: "/files/merged.docx", certificate: "/files/certificate.docx" },
});
const filed: FileAnswer = { status: "filed", number: "0003", filedAt: "Jan 3", links: { merged: "https://box/m", certificate: "https://box/c" }, hashes: { merged: "", certificate: "" } };

const heardSound = {
  startOrgan: vi.fn(),
  stopOrgan: vi.fn(),
  ringBells: vi.fn(),
  say: vi.fn(async () => undefined),
  hush: vi.fn(),
  setMuted: vi.fn(),
} satisfies ChapelSound;

const open = (id: string, host: Partial<CeremonyHost> = {}) =>
  render(
    <CeremonyStage
      view={viewOf(id)}
      host={{ listen: async () => ({ heard: "", choice: null }), finish: async (answers) => finishOf(id, answers), file: async () => filed, ...host }}
      witness="You, the witness"
      exit={<a href="/">Back to the lobby</a>}
      sound={() => heardSound}
    />,
  );
const press = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getAllByRole("button", { name })[0] as HTMLElement));
const toObjections = async () => {
  await press("Start the ceremony");
  await press("On to the vows");
  await press("Any objections?");
};
const settleAll = async () => {
  for (let i = 0; i < 9 && screen.queryByRole("button", { name: "Pronounce them merged" }) === null; i += 1) {
    await press(/Keep the newer/);
    await press(/^Next objection|^That settles it/);
  }
};

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the ceremony", () => {
  it("walks a couple from the door to the stamp", async () => {
    open("potluck");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Potluck list");
    expect(heardSound.startOrgan).not.toHaveBeenCalled();
    await toObjections();
    expect(heardSound.startOrgan).toHaveBeenCalledTimes(1);
    expect(heardSound.stopOrgan).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Next objection" })).toHaveProperty("disabled", true);
    await settleAll();
    expect(screen.queryByText(/I now pronounce/)).toBeNull();
    await press("Pronounce them merged");
    expect(heardSound.ringBells).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Just merged");
    expect(screen.getByText("No. 0003")).toBeTruthy();
    expect(screen.getByRole("article", { name: "Certificate for Potluck list" }).textContent).toContain("Settled by: You, the witness");
    expect(screen.getByRole("link", { name: "Download the merged file" }).getAttribute("href")).toBe("/files/merged.docx");
  });

  it("shows the recording notice before the first press, and still takes taps without a microphone", async () => {
    vi.stubGlobal("MediaRecorder", undefined);
    open("potluck");
    await toObjections();
    expect(screen.getByText(RECORDING_NOTICE)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hold to speak" })).toHaveProperty("disabled", true);
    expect(screen.getByText(/No microphone, no problem/)).toBeTruthy();
    await press("Keep both");
    expect(screen.getByRole("button", { name: "Next objection" })).toHaveProperty("disabled", false);
  });

  it("keeps the wedding when filing fails, and files on the second try", async () => {
    const file = vi.fn<NonNullable<CeremonyHost["file"]>>().mockRejectedValueOnce(new Error("down")).mockResolvedValue(filed);
    open("potluck", { file });
    await toObjections();
    await settleAll();
    await press("Pronounce them merged");
    expect(screen.getByText("Married, but not on file yet")).toBeTruthy();
    expect(screen.queryByText("Filed", { selector: ".stamp-word" })).toBeNull();
    await press("Try filing again");
    await waitFor(() => expect(screen.getByText("Filed", { selector: ".stamp-word" })).toBeTruthy());
  });

  it("calls the wedding off without a certificate, a download or a stamp", async () => {
    const file = vi.fn(async () => filed);
    open("potluck", { finish: async () => null, file });
    await toObjections();
    await settleAll();
    await press("Pronounce them merged");
    expect(screen.getByText(/The wedding is off/)).toBeTruthy();
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.queryByRole("link", { name: /Download/ })).toBeNull();
    expect(file).not.toHaveBeenCalled();
    expect(heardSound.ringBells).not.toHaveBeenCalled();
  });

  it("refuses a file marrying its own copy, without the organ", async () => {
    open("mirror");
    await press("Start the ceremony");
    await press("And the verdict is");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("No wedding today");
    expect(screen.getByText(/Same file, two names|It already has every line|These aren't two versions/)).toBeTruthy();
    expect(heardSound.startOrgan).not.toHaveBeenCalled();
  });

  it("says nothing was filed when this ceremony doesn't file", async () => {
    open("potluck", { file: null });
    expect(screen.queryByText("Filed")).toBeNull();
    await toObjections();
    await settleAll();
    await press("Pronounce them merged");
    expect(screen.getByText(/Nothing here was kept or filed/)).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/ceremony-stage.test.tsx`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `apps/web/src/ui/certificate.tsx`**

```tsx
import type { Certificate, CertificateEntry, EntryKind } from "@jm/merge/types";
import { Couple } from "./art.tsx";
import { count } from "./parts.tsx";

const GROUPS: readonly [EntryKind, string][] = [
  ["objection", "Settled by the witness"],
  ["older-only", "Only in the older file, and kept"],
  ["newer-only", "Only in the newer file, and kept"],
  ["reworded", "Same words, written differently"],
  ["shared", "In both files"],
];

export interface Stamped {
  number: string;
  filedAt: string;
}

type Fate = "kept" | "turned down" | "also written";

const Side = ({ side, line, text, fate }: { side: "older" | "newer"; line: number | null; text: string | null; fate: Fate }) =>
  text === null ? null : (
    <p className="cert-line">
      <span className="mono">
        {side} {line} {fate}
      </span>
      {fate === "turned down" ? <s className="break">{text}</s> : <span className="break">{text}</span>}
    </p>
  );

function Row({ entry }: { entry: CertificateEntry }) {
  const { kind, choice, olderLine, newerLine, olderText, newerText } = entry;
  if (kind === "shared") {
    return (
      <li>
        <p className="cert-line">
          <span className="mono">
            older {olderLine}, newer {newerLine}
          </span>
          <span className="break">{newerText}</span>
        </p>
      </li>
    );
  }
  const fate = (side: "older" | "newer"): Fate => (kind !== "objection" || choice === side || choice === "both" ? "kept" : "turned down");
  return (
    <li>
      <Side side="older" line={olderLine} text={olderText} fate={kind === "reworded" ? "also written" : fate("older")} />
      <Side side="newer" line={newerLine} text={newerText} fate={fate("newer")} />
    </li>
  );
}

export const FiledStamp = ({ number, filedAt }: Stamped) => (
  <p className="stamp">
    <span className="stamp-word">Filed</span>
    <span className="mono">No. {number}</span>
    <span className="mono">{filedAt}</span>
  </p>
);

/** Every line of both files, where it went, and who decided. */
export function CertificateSheet({ certificate, stamp, settledBy }: { certificate: Certificate; stamp: Stamped | null; settledBy: string }) {
  const { totals, names, entries } = certificate;
  return (
    <article className="certificate" aria-label={`Certificate for ${certificate.title}`}>
      <header>
        <p className="mono">Just Merged, open 24 hours</p>
        <Couple joined />
        <h2>Certificate of Merger</h2>
        <p className="big">
          This certifies that <strong className="break">{names.older}</strong> and <strong className="break">{names.newer}</strong> are now one file,
          for better, for worse, for printing.
        </p>
        {stamp && <FiledStamp {...stamp} />}
      </header>
      <dl className="tally">
        <div>
          <dt className="mono">Older file</dt>
          <dd>{totals.olderLines}</dd>
        </div>
        <div>
          <dt className="mono">Newer file</dt>
          <dd>{totals.newerLines}</dd>
        </div>
        <div>
          <dt className="mono">Merged file</dt>
          <dd>{totals.mergedLines}</dd>
        </div>
      </dl>
      <p className="certificate-count big">Every line is accounted for. We counted twice, because we've met files before.</p>
      {GROUPS.map(([kind, title]) => {
        const rows = entries.filter((entry) => entry.kind === kind);
        return rows.length === 0 ? null : (
          <section key={kind}>
            <h3>
              {title} <span className="mono">{count(rows.length, "entry", "entries")}</span>
            </h3>
            <ul>
              {rows.map((entry) => (
                <Row key={`${entry.olderLine}-${entry.newerLine}`} entry={entry} />
              ))}
            </ul>
          </section>
        );
      })}
      <footer className="mono">
        <span>Officiant: Reverend Dot Docx</span>
        <span>Settled by: {settledBy}</span>
        <span>Void if renamed FINAL (2)</span>
      </footer>
    </article>
  );
}
```

- [ ] **Step 4: Write `apps/web/src/ui/speak.tsx`**

```tsx
import { type KeyboardEvent, type PointerEvent, useState } from "react";
import type { CeremonyState } from "../data/ceremony.ts";
import { RECORDING_NOTICE } from "../data/notices.ts";
import { useRecorder } from "../data/use-recorder.ts";
import { Burst } from "./art.tsx";

function statusOf(hearing: CeremonyState["hearing"], blocked: boolean, recording: boolean): string {
  if (blocked) return "No microphone, no problem. Tap the line you want.";
  if (recording) return "Go on, honey. Let go when you've said it.";
  if (hearing === "working") return "Working out what you said.";
  if (hearing === "idle") return "Hold it, say your answer, let go. “Both” counts.";
  if (hearing.heard === null) return "Dot can't hear anyone right now. Tap the line you want.";
  if (hearing.heard === "") return "Not a peep. Try again, or tap the line you want.";
  if (!hearing.choice) return `Heard “${hearing.heard}”. That doesn't settle it. Try again, or tap a line.`;
  return `Heard “${hearing.heard}”. Keeping ${hearing.choice === "both" ? "both lines" : `the ${hearing.choice} line`}.`;
}

/** The big starburst: hold it to speak, by finger, mouse, Space or Enter. Its notice is always beside it. */
export function HoldToSpeak({ hearing, onHold, onClip }: { hearing: CeremonyState["hearing"]; onHold: () => void; onClip: (clip: Blob) => void }) {
  const recorder = useRecorder(onClip);
  const [down, setDown] = useState(false);
  const blocked = recorder.status === "blocked";
  const recording = recorder.status === "recording";
  const press = (): void => {
    onHold();
    setDown(true);
    recorder.press();
  };
  const release = (): void => {
    setDown(false);
    recorder.release();
  };
  const isKey = (event: KeyboardEvent): boolean => event.key === " " || event.key === "Enter";
  return (
    <div className="speak">
      <button
        type="button"
        className={`speak-button ${down ? "speak-down" : ""} ${recording ? "speak-live" : ""}`}
        disabled={blocked || hearing === "working"}
        aria-describedby="speak-notice"
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(event) => {
          if (!isKey(event)) return;
          event.preventDefault();
          if (!event.repeat) press();
        }}
        onKeyUp={(event) => isKey(event) && release()}
        onBlur={release}
        onContextMenu={(event) => event.preventDefault()}
      >
        <Burst />
        <span>{recording ? "Listening" : "Hold to speak"}</span>
      </button>
      <div className="speak-words">
        <p className="big" role="status">
          {statusOf(hearing, blocked, recording)}
        </p>
        <p id="speak-notice" className="speak-notice">
          {RECORDING_NOTICE}
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Write `apps/web/src/ui/ceremony.tsx`**

```tsx
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Choice, Objection } from "@jm/merge/types";
import type { FileAnswer, FinishView } from "@jm/shared/api";
import type { CeremonyView, DotScript } from "@jm/shared/ceremony";
import type { CeremonyHost } from "../data/api.ts";
import { currentObjection, lineFor, staged, tapList, unanswered } from "../data/ceremony.ts";
import { RECORDED_LABEL } from "../data/notices.ts";
import { type ChapelSound, createSound } from "../data/sound.ts";
import { type CeremonyControls, useCeremony } from "../data/use-ceremony.ts";
import { Couple, Dot, Sticker } from "./art.tsx";
import { CertificateSheet, FiledStamp } from "./certificate.tsx";
import { count, FileLabel, Notice, Plate, WAVY } from "./parts.tsx";
import { HoldToSpeak } from "./speak.tsx";

export interface CeremonyProps {
  view: CeremonyView;
  host: CeremonyHost;
  /** Who the certificate says settled it. */
  witness: string;
  /** Where "leave" goes. */
  exit: ReactNode;
  /** Small print under the couple, such as the notice that they are made up. */
  smallPrint?: string;
  /** Dot's own lines, when they arrive after the ceremony has opened. */
  script?: DotScript | null;
  sound?: () => ChapelSound;
}

const openSound = (make: () => ChapelSound): ChapelSound | null => {
  try {
    return make();
  } catch {
    return null;
  }
};

/** The line with the words that the other line doesn't have marked. */
function Marked({ text, other }: { text: string; other: string }) {
  const bare = (word: string): string => word.toLowerCase().replace(/[.,]+$/, "");
  const theirs = new Set(other.split(" ").map(bare));
  return (
    <>
      {text.split(" ").map((word, i) => (
        <span key={i}>
          {i > 0 && " "}
          {theirs.has(bare(word)) ? word : <mark>{word}</mark>}
        </span>
      ))}
    </>
  );
}

function Choices({ objection, answer, choose, small = false }: { objection: Objection; answer: Choice | undefined; choose: (choice: Choice) => void; small?: boolean }) {
  const { olderText, newerText } = objection;
  const button = (choice: Choice, body: ReactNode) => (
    <button
      type="button"
      className={`choice choice-${choice} ${answer && answer !== choice && answer !== "both" ? "choice-dropped" : ""}`}
      aria-pressed={answer === choice}
      onClick={() => choose(choice)}
    >
      {body}
    </button>
  );
  const line = (side: "older" | "newer", text: string, other: string) =>
    button(
      side,
      <>
        <span className="mono">The {side} file says</span>
        <span className="choice-text break">
          <Marked text={text} other={other} />
        </span>
        <span className="mono choice-do">{answer === side || answer === "both" ? "Kept" : answer ? "Turned down" : `Keep the ${side}`}</span>
      </>,
    );
  return (
    <div className={`choices ${small ? "choices-small" : ""}`} role="group" aria-label={`Objection ${objection.id}`}>
      {line("older", olderText, newerText)}
      {button("both", <span>{answer === "both" ? "Keeping both" : "Keep both"}</span>)}
      {line("newer", newerText, olderText)}
    </div>
  );
}

const STEPS = ["Blood test", "Vows", "Objections", "Pronounced", "Filed"] as const;

function StepBar({ at, files }: { at: number; files: boolean }) {
  const steps = files ? STEPS : STEPS.slice(0, 4);
  return (
    <ol className="steps mono" aria-label="The ceremony">
      {steps.map((step, i) => (
        <li key={step} className={i === at ? "step-now" : i < at ? "step-done" : ""} aria-current={i === at ? "step" : undefined}>
          <span className="step-number">{i + 1}</span> <span className="step-name">{step}</span>
        </li>
      ))}
    </ol>
  );
}

const Lines = ({ side, name, lines }: { side: "older" | "newer"; name: string; lines: readonly string[] }) => (
  <section className={`vow vow-${side}`}>
    <FileLabel side={side} name={name} />
    <h3>{lines.length === 0 ? "Brings nothing new" : `Brings ${count(lines.length, "line")} of its own`}</h3>
    <ul>
      {lines.map((line, i) => (
        <li key={i} className="big break">
          {line}
        </li>
      ))}
    </ul>
  </section>
);

const REFUSED: Record<string, string> = {
  original_changed: "Somebody has changed an original in Box since the rehearsal, so the registry won't file this one.",
};

function Filing({ filing, retry }: { filing: "idle" | "working" | FileAnswer; retry: () => void }) {
  if (filing === "idle") return null;
  if (filing === "working") {
    return (
      <div className="filing" role="status">
        <h3>Running it over to the registry</h3>
        <p className="big">If the registrar was asleep, this can take up to a minute.</p>
      </div>
    );
  }
  if (filing.status === "filed" || filing.status === "already_on_file") {
    return (
      <div className="filing filing-done" role="status">
        <FiledStamp {...filing} />
        <div>
          <h3>{filing.status === "filed" ? "It's on file" : "This exact wedding is already on file"}</h3>
          <p className="big">
            Both papers are in the agent's Box folder:{" "}
            <a href={filing.links.merged} target="_blank" rel="noopener">
              the merged file
            </a>{" "}
            and{" "}
            <a href={filing.links.certificate} target="_blank" rel="noopener">
              the certificate
            </a>
            .
          </p>
        </div>
      </div>
    );
  }
  const [title, body] = {
    unavailable: ["Married, but not on file yet", "The registry isn't answering. The wedding stands, and your downloads work."],
    limit: ["Married, but not filed today", "The registry has filed all it can for one day. Your downloads work."],
    mismatch: ["No stamp for this one", "The registry's copy didn't match this one exactly, so nobody stamps anything."],
    refused: ["The registry said no", (filing.status === "refused" && REFUSED[filing.reason]) || "It didn't accept this wedding, so there is no stamp."],
  }[filing.status] as [string, string];
  return (
    <div className="filing" role="status">
      <h3>{title}</h3>
      <p className="big">{body}</p>
      {filing.status === "unavailable" && (
        <button type="button" className={WAVY} onClick={retry}>
          Try filing again
        </button>
      )}
    </div>
  );
}

const fileName = (title: string, what: string, href: string): string => `${title} - ${what}.${href.startsWith("blob:") ? "txt" : "docx"}`;

function Married({ finish, controls, files, witness }: { finish: FinishView; controls: CeremonyControls; files: boolean; witness: string }) {
  const { certificate, downloads } = finish;
  const { filing } = controls.state;
  // The owner's papers are already in Box, and the filing note links to them.
  const here = /^(\/|blob:)/.test(downloads.merged);
  return (
    <div className="married">
      {here && (
        <div className="actions">
          <a className={WAVY} href={downloads.merged} download={fileName(certificate.title, "merged", downloads.merged)}>
            Download the merged file
          </a>
          <a className={`${WAVY} wavy-plain`} href={downloads.certificate} download={fileName(certificate.title, "certificate", downloads.certificate)}>
            Download the certificate
          </a>
        </div>
      )}
      {files ? <Filing filing={filing} retry={() => void controls.retryFiling()} /> : <Notice>Nothing here was kept or filed. Take your papers with you.</Notice>}
      <CertificateSheet certificate={certificate} stamp={null} settledBy={witness} />
    </div>
  );
}

/** Runs one ceremony from the blood test to the stamp. Give it a key with the couple's ID. */
export function CeremonyStage({ view, host, witness, exit, smallPrint, script = null, sound: make = createSound }: CeremonyProps) {
  const controls = useCeremony(view, host);
  const { state, next, choose, revisit, speak, pronounce, setScript } = controls;
  const { step, finish } = state;
  const [begun, setBegun] = useState(false);
  const [muted, setMuted] = useState(false);
  const [talking, setTalking] = useState(false);
  const sound = useRef<ChapelSound | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const files = host.file !== null;
  const married = typeof finish === "object" ? finish : null;

  useEffect(() => {
    if (script) setScript(script);
  }, [script, setScript]);

  // Dot pronounces them only once the count has come out right.
  const line = begun && (step !== "pronounced" || married) ? lineFor(state) : null;
  const audio = line?.audio ?? null;
  const slot = line?.slot ?? null;
  useEffect(() => {
    const chapel = sound.current;
    if (!chapel || !audio) return;
    let here = true;
    const say = (): void => {
      setTalking(true);
      void chapel.say(audio).then(() => here && setTalking(false));
    };
    // Let the bells have a moment first.
    const wait = setTimeout(say, slot === "pronounced" ? 1_800 : 0);
    return () => {
      here = false;
      clearTimeout(wait);
      chapel.hush();
      setTalking(false);
    };
  }, [audio, slot]);

  // The organ plays until somebody might object, and never over a refusal.
  const quiet = step === "objections" || step === "tap-list" || step === "refused";
  useEffect(() => {
    if (quiet) sound.current?.stopOrgan();
  }, [quiet]);
  const isMarried = married !== null;
  useEffect(() => {
    if (!isMarried) return;
    sound.current?.stopOrgan();
    sound.current?.ringBells();
  }, [isMarried]);
  useEffect(
    () => () => {
      sound.current?.stopOrgan();
      sound.current?.hush();
    },
    [],
  );

  // Each new step starts at its heading, for the eye and for screen readers.
  const place = `${begun} ${step} ${state.current} ${isMarried}`;
  const first = useRef(place);
  useEffect(() => {
    if (first.current === place) return;
    first.current = "";
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView?.({ block: "start" });
  }, [place]);

  const begin = (): void => {
    const chapel = openSound(make);
    sound.current = chapel;
    chapel?.setMuted(muted);
    if (view.bloodTest.verdict === "related") chapel?.startOrgan();
    setBegun(true);
  };
  const mute = (): void => {
    setMuted(!muted);
    sound.current?.setMuted(!muted);
  };

  const objection = currentObjection(state);
  const asked = staged(state);
  const at = !begun ? -1 : step === "blood-test" || step === "refused" ? 0 : step === "vows" ? 1 : step === "pronounced" ? (isMarried && files ? 4 : 3) : 2;
  const heading = !begun
    ? view.title
    : {
        "blood-test": "Blood test",
        refused: "No wedding today",
        vows: "The vows",
        objections: `Speak now: objection ${state.current + 1} of ${asked.length}`,
        "tap-list": "A few more objections",
        pronounced: isMarried ? "Just merged" : "Last call",
      }[step];

  return (
    <div className="ceremony">
      <div className="ceremony-bar">
        <StepBar at={at} files={files} />
        <button type="button" className="mute mono" aria-pressed={muted} onClick={mute}>
          {muted ? "Sound is off" : "Mute"}
        </button>
      </div>

      <section className="stage">
        <h1 ref={top} tabIndex={-1} className={begun ? "stage-step mono" : "stage-title"}>
          {heading}
        </h1>
        {begun && (
          <div className="dot-says" aria-live="polite">
            {line ? (
              <>
                <blockquote className={line.text.length > 110 ? "quote quote-long" : "quote"}>“{line.text}”</blockquote>
                <p className="mono">Reverend Dot Docx{view.script.source === "recorded" && line.audio ? `, ${RECORDED_LABEL.toLowerCase()}` : ""}</p>
              </>
            ) : (
              <p className="quote">{finish === "working" ? "Hush. We're counting every line." : "Nobody move. This is the part that's final."}</p>
            )}
          </div>
        )}
        <Dot talking={talking} className="stage-dot" />
      </section>

      <section className="booth">
        {!begun && (
          <div className="doors">
            <Couple />
            <div>
              <FileLabel side="older" name={view.names.older} />
              <FileLabel side="newer" name={view.names.newer} />
              <p className="big">It takes about a minute. There is an organ. You can mute it, and you can skip ahead.</p>
              <div className="actions">
                <button type="button" className={WAVY} onClick={begin}>
                  Start the ceremony
                </button>
                {exit}
              </div>
              {smallPrint && <Notice>{smallPrint}</Notice>}
            </div>
          </div>
        )}

        {begun && step === "blood-test" && (
          <div className="blood">
            <p className="blood-number">
              {view.bloodTest.percent}
              <small>%</small>
            </p>
            <div>
              <p className="lead">of the lines in these two files are the same.</p>
              <button type="button" className={WAVY} onClick={next}>
                {view.bloodTest.verdict === "related" ? "On to the vows" : "And the verdict is"}
              </button>
            </div>
          </div>
        )}

        {begun && step === "refused" && (
          <div className="doors">
            <Couple joined={view.bloodTest.verdict === "identical"} />
            <div>
              <p className="lead">
                {view.bloodTest.verdict === "contains"
                  ? `Keep ${view.names[view.bloodTest.keep ?? "newer"]}. It already has every line.`
                  : view.bloodTest.verdict === "identical"
                    ? "Same file, two names. Keep either one."
                    : "These aren't two versions of one document."}
              </p>
              <div className="actions">{exit}</div>
            </div>
          </div>
        )}

        {begun && step === "vows" && (
          <>
            <div className="vows">
              <Lines side="older" name={view.names.older} lines={view.vows.older} />
              <Lines side="newer" name={view.names.newer} lines={view.vows.newer} />
            </div>
            <div className="actions actions-center">
              <button type="button" className={WAVY} onClick={next}>
                {asked.length > 0 ? "Any objections?" : "No objections. Carry on"}
              </button>
            </div>
          </>
        )}

        {objection && (
          <>
            <Choices objection={objection} answer={state.answers[objection.id]} choose={(choice) => choose(objection.id, choice)} />
            <div className="answer">
              <HoldToSpeak key={objection.id} hearing={state.hearing} onHold={() => sound.current?.hush()} onClip={(clip) => void speak(clip)} />
              <button type="button" className={WAVY} disabled={!state.answers[objection.id]} onClick={next}>
                {state.current + 1 < asked.length ? "Next objection" : "That settles it"}
              </button>
            </div>
          </>
        )}

        {begun && step === "tap-list" && (
          <>
            {tapList(state).map((o) => (
              <Choices key={o.id} small objection={o} answer={state.answers[o.id]} choose={(choice) => choose(o.id, choice)} />
            ))}
            <div className="actions actions-center">
              <button type="button" className={WAVY} disabled={unanswered(state).length > 0} onClick={next}>
                {unanswered(state).length > 0 ? `${unanswered(state).length} to go` : "That settles it"}
              </button>
            </div>
          </>
        )}

        {begun && step === "pronounced" && !married && (
          <div className="last-call">
            {view.objections.length > 0 && (
              <ul className="answers">
                {view.objections.map((o) => {
                  const choice = state.answers[o.id];
                  return (
                    <li key={o.id}>
                      <Plate shape={choice === "older" ? "cut" : choice === "newer" ? "wavy" : "round"} tone={choice === "both" || !choice ? "" : choice}>
                        <span className="mono">{choice}</span>
                      </Plate>
                      <span className="big break">{choice === "older" ? o.olderText : choice === "newer" ? o.newerText : `${o.olderText} / ${o.newerText}`}</span>
                      <button type="button" className="plain mono" disabled={finish === "working"} onClick={() => revisit(o.id)}>
                        Change <span className="hidden">answer {o.id}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div role="status">
              {finish === "called-off" && <Notice tone="bad">The wedding is off. The recount didn't come out right, so nothing was filed or offered.</Notice>}
              {finish === "failed" && <Notice tone="bad">That didn't go through. Your answers are still here. Try again.</Notice>}
            </div>
            {finish !== "called-off" && (
              <button type="button" className={`${WAVY} wavy-huge`} disabled={finish === "working"} onClick={() => void pronounce()}>
                {finish === "working" ? "Counting every line" : "Pronounce them merged"}
              </button>
            )}
          </div>
        )}

        {married && (
          <>
            <div className="just-merged">
              <Couple joined />
              <Sticker dark>Just merged!</Sticker>
            </div>
            <Married finish={married} controls={controls} files={files} witness={witness} />
            <div className="actions actions-center">{exit}</div>
          </>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 6: Write `apps/web/src/ui/ceremony.css`**

```css
.ceremony-bar { display: flex; border-bottom: var(--rule); }
.steps { display: flex; flex: 1; }
.steps li { display: flex; flex: 1; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 8px; border-right: var(--rule); }
.steps .step-now { color: var(--yellow); background: var(--ink); }
.steps .step-done { background: var(--white); }
.mute { min-width: 104px; padding: 8px 14px; background: none; border: 0; cursor: pointer; }
.mute[aria-pressed="true"] { background: var(--white); }

.stage { position: relative; display: grid; align-content: center; justify-items: center; gap: clamp(16px, 2vw, 28px); min-height: clamp(220px, 22vw, 330px); padding: clamp(28px, 3vw, 44px) clamp(var(--edge), 15vw, 230px); overflow: clip; border-bottom: var(--rule); text-align: center; }
.stage h1 { outline: none; scroll-margin-top: 24px; }
.stage-title { font-size: clamp(52px, 10vw, 150px); }
.stage-step { font-size: 16px; }
.quote { font: 400 clamp(32px, 6.3vw, 91px)/1.05 var(--fat); letter-spacing: -0.028em; text-wrap: balance; }
.quote-long, .stage .quote { font-size: clamp(27px, 3.9vw, 58px); }
.stage .quote-long { font-size: clamp(23px, 3vw, 44px); }
.dot-says { display: grid; gap: 20px; }
.stage-dot { position: absolute; right: -1vw; bottom: -1.6vw; width: 17vw; max-width: 260px; transform: rotate(-9deg); }

.booth { padding: clamp(28px, 3vw, 44px) var(--edge) var(--band); }
.doors { display: grid; grid-template-columns: 1fr 1.2fr; gap: var(--gap); align-items: center; max-width: 1200px; margin: 0 auto; }
.doors .couple { max-width: 460px; width: 100%; margin: 0 auto; }
.doors .big { margin-top: 24px; }
.doors .notice { margin-inline: 0; }

.blood { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0 clamp(20px, 4vw, 64px); }
.blood-number { font: 400 clamp(130px, 30vw, 430px)/0.95 var(--fat); letter-spacing: -0.05em; }
.blood-number small { font-size: 0.42em; }
.blood > div { display: grid; justify-items: start; gap: 28px; max-width: 480px; }

.vows { display: grid; grid-template-columns: 1fr 1fr; gap: var(--gap); }
.vow { padding: clamp(18px, 2.4vw, 34px); background: var(--cream); border: var(--rule); border-radius: var(--round); }
.vow h3 { margin: 10px 0 14px; }
.vow li { padding: 12px 0; border-top: var(--rule); }

/* Two lines, one choice. */
.choices { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: clamp(12px, 1.6vw, 24px); }
.choice { cursor: pointer; border: 0; background: none; }
.choice-older, .choice-newer { position: relative; isolation: isolate; display: grid; gap: 14px; align-content: space-between; justify-items: start; height: 100%; min-height: clamp(180px, 16vw, 236px); padding: clamp(22px, 2.4vw, 34px); text-align: left; transition: transform var(--ease); }
.choice-older::before, .choice-older::after, .choice-newer::before, .choice-newer::after { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--ink); }
.choice-older::after { inset: var(--line); background: var(--older); }
.choice-newer::after { inset: var(--line); background: var(--newer); }
.choice-older::before { --cut: 38px; }
.choice-older::after { --cut: 36px; }
.choice-older::before, .choice-older::after { clip-path: polygon(var(--cut) 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)), 0 var(--cut)); }
.choice-newer::before, .choice-newer::after {
  --up: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 12' preserveAspectRatio='none'%3E%3Cpath d='M0 12V6Q10-5 20 6T40 6V12Z'/%3E%3C/svg%3E");
  --down: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 12' preserveAspectRatio='none'%3E%3Cpath d='M0 0V6Q10-5 20 6T40 6V0Z'/%3E%3C/svg%3E");
  mask: var(--up) 0 0 / 40px 12px repeat-x, var(--down) 0 100% / 40px 12px repeat-x, linear-gradient(#000 0 0) 0 50% / 100% calc(100% - 23px) no-repeat;
}
.choice-newer::after { mask-position: -3px 0, -3px 100%, 0 50%; }
.choice:hover { transform: rotate(-0.8deg); }
.choice-newer:hover { transform: rotate(0.8deg); }
.choice-text { font: 400 clamp(26px, 3.5vw, 52px)/1.06 var(--fat); letter-spacing: -0.02em; }
.choice mark { padding: 0 0.14em; color: var(--yellow); background: var(--ink); }
.choice-do { padding-bottom: 3px; border-bottom: var(--rule); }
.choice[aria-pressed="true"] .choice-do { padding: 6px 12px; color: var(--yellow); background: var(--ink); }
.choice-dropped .choice-text { text-decoration: line-through; text-decoration-thickness: 3px; }
.choice-dropped mark { color: inherit; background: none; }
.choice-dropped::after { background: var(--cream); }
.choice-both { min-height: 56px; max-width: 8em; padding: 18px 20px; line-height: 1.05; background: var(--white); border: var(--rule); border-radius: 14px; font-size: clamp(18px, 1.9vw, 27px); text-transform: uppercase; }
.choice-both[aria-pressed="true"] { color: var(--yellow); background: var(--ink); }
.choices-small { padding: 28px 0; border-bottom: var(--rule); }
.choices-small .choice-older, .choices-small .choice-newer { min-height: 150px; }
.choices-small .choice-text { font-size: clamp(20px, 2.2vw, 30px); }

.answer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px var(--gap); margin-top: 28px; padding-top: 28px; border-top: var(--rule); }
.speak { display: flex; flex: 1 1 560px; align-items: center; gap: clamp(16px, 2.4vw, 36px); }
.speak-button { position: relative; display: grid; flex: none; place-items: center; width: clamp(148px, 17vw, 236px); aspect-ratio: 1; padding: 0; color: var(--yellow); background: none; border: 0; border-radius: 50%; cursor: pointer; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.speak-button > * { grid-area: 1 / 1; }
.speak-button .burst { fill: var(--ink); transition: transform 0.2s ease-out, fill 0.2s; }
.speak-button span { position: relative; width: 58%; font: 400 clamp(20px, 2.3vw, 33px)/1 var(--fat); }
.speak-button:hover .burst { transform: rotate(8deg); }
.speak-down .burst { transform: scale(0.93); }
.speak-live .burst { fill: var(--red); animation: spin 5s linear infinite; }
.speak-button:disabled { cursor: not-allowed; opacity: 0.35; }
.speak-words { max-width: 30em; }
.speak-notice { margin-top: 10px; font-size: 16px; }
@keyframes spin { to { transform: rotate(360deg); } }

.last-call { display: grid; justify-items: center; gap: 32px; }
.answers { width: 100%; max-width: 1000px; border-top: var(--rule); }
.answers li { display: grid; grid-template-columns: 96px 1fr auto; gap: 18px; align-items: center; padding: 16px 0; border-bottom: var(--rule); }
.answers .plate { justify-content: center; }

.just-merged { position: relative; width: min(420px, 82vw); margin: 0 auto; }
.just-merged .file-older { animation: join-left 1s cubic-bezier(0.5, 0, 0.3, 1.25); }
.just-merged .file-newer { animation: join-right 1s cubic-bezier(0.5, 0, 0.3, 1.25); }
.just-merged .sticker { position: absolute; right: -34px; bottom: -34px; }
@keyframes join-left { from { transform: translateX(-90%) rotate(-24deg); } }
@keyframes join-right { from { transform: translateX(90%) rotate(24deg); } }
.married > .actions { justify-content: center; margin-top: 56px; }
.filing { display: grid; justify-items: center; gap: 14px; max-width: 820px; margin: 36px auto 0; padding: clamp(20px, 3vw, 36px); background: var(--cream); border: var(--rule); border-radius: var(--round); text-align: center; }
.filing-done { grid-template-columns: auto 1fr; align-items: center; gap: 32px; text-align: left; }

@media (max-width: 760px) {
  .steps li:not(.step-now) .step-name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .steps li:not(.step-now) { flex: 0 0 34px; }
  .steps li { min-height: 46px; }
  .mute { min-width: 74px; padding-inline: 10px; }
  .stage { padding-inline: var(--edge); padding-bottom: 104px; }
  .stage-dot { right: 12px; bottom: -14px; width: 112px; }
  .doors, .vows { grid-template-columns: 1fr; }
  .doors .couple { max-width: 280px; }
  .choices { gap: 14px; grid-template-columns: 1fr; }
  .choice-both { justify-self: center; order: 3; max-width: none; padding: 12px 32px; }
  .choice-older, .choice-newer { min-height: 0; gap: 10px; padding: 20px 24px; }
  .answer { flex-direction: column; align-items: stretch; }
  .speak { flex: none; align-items: flex-start; }
  .answers li { grid-template-columns: 1fr auto; }
  .answers li .plate { justify-self: start; }
  .answers li .big { grid-row: 2; grid-column: 1 / -1; }
  .filing-done { grid-template-columns: 1fr; justify-items: center; text-align: center; }
  .just-merged { width: 70vw; }
}
```

- [ ] **Step 7: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/ceremony-stage.test.tsx`
Expected: PASS

- [ ] **Step 8: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): stage the ceremony`


### Task 3: The public pages

**Files:**
- Create: `apps/web/src/ui/shell.tsx`
- Create: `apps/web/src/ui/tile.tsx`
- Create: `apps/web/src/ui/pages.css`
- Create: `apps/web/src/ui/chapel.css`
- Create: `apps/web/src/public/app.tsx`
- Create: `apps/web/src/public/lobby.tsx`
- Create: `apps/web/src/public/wedding.tsx`
- Create: `apps/web/src/public/registry.tsx`
- Modify: `apps/web/src/public/index.html`
- Modify: `apps/web/src/public/main.tsx`
- Test:   `apps/web/test/public-pages.test.tsx`

**Depends on:** Task merge:5, Task shared:4, Task frontend-data:1, Task frontend-data:2, Task frontend-data:3, Task 1, Task 2
**Effort:** medium
**Provides:** `apps/web/src/ui/shell: interface NavItem { to: string; label: string }`, `apps/web/src/ui/shell: Shell(props: { sign: string; left: readonly NavItem[]; right: readonly NavItem[]; children: ReactNode }): JSX.Element`, `apps/web/src/ui/tile: CoupleTile(props: { couple: CoupleCard; index: number; to: string; action: string }): JSX.Element`, `apps/web/src/public/app: const App: () => JSX.Element`
**Requires:** `@jm/content/couples: const LOBBY: readonly CoupleContent[]`, `@jm/shared/api: interface CoupleCard { id: string; title: string; names: FileNames }`, `@jm/shared/api: interface FinishedWedding { id: string; title: string; names: FileNames; date: string; settledBy: "agent" | "owner"; number: string; filedAt: string; certificate: Certificate; links: Links; announcement: string | null }`, `@jm/shared/api: interface PublicList { list: WeddingList | null; stale: boolean }`, `@jm/shared/api: interface WaitingCouple { id: string; title: string; names: FileNames; since: string; objections: number }`, `@jm/shared/api: interface WeddingList { finished: FinishedWedding[]; waiting: WaitingCouple[]; turnedAway: TurnedAway[]; visitorsToday: number; folderLink: string; asOf: string }`, `apps/web/src/data/api: const getCeremony: (id: string) => Promise<CeremonyView>`, `apps/web/src/data/api: const getCouples: () => Promise<CoupleCard[]>`, `apps/web/src/data/api: const getRegistry: () => Promise<PublicList>`, `apps/web/src/data/api: const lobbyHost: (id: string) => CeremonyHost`, `apps/web/src/data/notices: const FICTION_NOTICE = "These files and people are made up."`, `apps/web/src/data/use-load: type Load<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "failed" }`, `apps/web/src/data/use-load: useLoad<T>(load: () => Promise<T>): Load<T> & { reload: () => void }`, `apps/web/src/ui/art: Dot(props: { talking?: boolean; halo?: boolean; className?: string }): JSX.Element`, `apps/web/src/ui/art: FileFace(props: { side: "older" | "newer"; className?: string }): JSX.Element`, `apps/web/src/ui/art: Sticker(props: { children: ReactNode; dark?: boolean; className?: string }): JSX.Element`, `apps/web/src/ui/art: const Couple: (props: { joined?: boolean; className?: string }) => JSX.Element`, `apps/web/src/ui/art: const Star: () => JSX.Element`, `apps/web/src/ui/ceremony: CeremonyStage(props: CeremonyProps): JSX.Element`, `apps/web/src/ui/certificate: CertificateSheet(props: { certificate: Certificate; stamp: Stamped | null; settledBy: string }): JSX.Element`, `apps/web/src/ui/parts: Marquee(props: { words: readonly string[] }): JSX.Element`, `apps/web/src/ui/parts: Waiting(props: { status: "loading" | "failed"; what: string; reload: () => void }): JSX.Element`, `apps/web/src/ui/parts: const FileLabel: (props: { side: "older" | "newer"; name: string }) => JSX.Element`, `apps/web/src/ui/parts: const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element`, `apps/web/src/ui/parts: const Plate: (props: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => JSX.Element`, `apps/web/src/ui/parts: const WAVY = "wavy"`, `apps/web/src/ui/parts: const count: (n: number, one: string, many?: string) => string`, `apps/web/src/ui/parts: dayName(day: string): string`, `apps/web/src/ui/parts: type Shape = "round" | "cut" | "wavy"`, `apps/web/src/ui/parts: useTitle(title: string): void`, `apps/web/src/ui/parts: vegasTime(iso: string): string`, `apps/web/test/weddings: certificateOf(coupleId: string, choices: Choices): Certificate`, `apps/web/test/weddings: pairOf(coupleId: string): Pair`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

Lobby, ceremony, registry and certificate. `main.tsx` and `index.html` replace the bare ones from `frontend-data:3`. The gate also builds both sites again, to check that the public code still never mentions the owner’s API.

From earlier tasks, exactly as they are:

```ts
// @jm/content/couples
const LOBBY: readonly CoupleContent[]
// @jm/shared/api
interface CoupleCard { id: string; title: string; names: FileNames }
interface FinishedWedding { id: string; title: string; names: FileNames; date: string; settledBy: "agent" | "owner"; number: string; filedAt: string; certificate: Certificate; links: Links; announcement: string | null }
interface PublicList { list: WeddingList | null; stale: boolean }
interface WaitingCouple { id: string; title: string; names: FileNames; since: string; objections: number }
interface WeddingList { finished: FinishedWedding[]; waiting: WaitingCouple[]; turnedAway: TurnedAway[]; visitorsToday: number; folderLink: string; asOf: string }
// apps/web/src/data/api
const getCeremony: (id: string) => Promise<CeremonyView>
const getCouples: () => Promise<CoupleCard[]>
const getRegistry: () => Promise<PublicList>
const lobbyHost: (id: string) => CeremonyHost
// apps/web/src/data/notices
const FICTION_NOTICE = "These files and people are made up."
// apps/web/src/data/use-load
type Load<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "failed" }
useLoad<T>(load: () => Promise<T>): Load<T> & { reload: () => void }
// apps/web/src/ui/art
Dot(props: { talking?: boolean; halo?: boolean; className?: string }): JSX.Element
FileFace(props: { side: "older" | "newer"; className?: string }): JSX.Element
Sticker(props: { children: ReactNode; dark?: boolean; className?: string }): JSX.Element
const Couple: (props: { joined?: boolean; className?: string }) => JSX.Element
const Star: () => JSX.Element
// apps/web/src/ui/ceremony
CeremonyStage(props: CeremonyProps): JSX.Element
// apps/web/src/ui/certificate
CertificateSheet(props: { certificate: Certificate; stamp: Stamped | null; settledBy: string }): JSX.Element
// apps/web/src/ui/parts
Marquee(props: { words: readonly string[] }): JSX.Element
Waiting(props: { status: "loading" | "failed"; what: string; reload: () => void }): JSX.Element
const FileLabel: (props: { side: "older" | "newer"; name: string }) => JSX.Element
const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element
const Plate: (props: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => JSX.Element
const WAVY = "wavy"
const count: (n: number, one: string, many?: string) => string
dayName(day: string): string
type Shape = "round" | "cut" | "wavy"
useTitle(title: string): void
vegasTime(iso: string): string
// apps/web/test/weddings
certificateOf(coupleId: string, choices: Choices): Certificate
pairOf(coupleId: string): Pair
```

- [ ] **Step 1: Write the failing test**

`apps/web/test/public-pages.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/public-pages.test.tsx scripts/test/sites.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `apps/web/src/ui/shell.tsx`**

```tsx
import { type ReactNode, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { Couple, Star } from "./art.tsx";

export interface NavItem {
  to: string;
  label: string;
}

/** The sign, the counter and the exit: every page sits between these. */
export function Shell({ sign, left, right, children }: { sign: string; left: readonly NavItem[]; right: readonly NavItem[]; children: ReactNode }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const links = (items: readonly NavItem[], className: string) => (
    <ul className={className}>
      {items.map(({ to, label }) => (
        <li key={to}>
          <NavLink to={to} end>
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="shell">
      <a className="skip mono" href="#main">
        Skip to the page
      </a>
      <p className="sign mono">
        <Star /> {sign} <Star />
      </p>
      <header>
        <nav className="nav" aria-label="Main">
          {links(left, "nav-left")}
          <Link className="nav-logo" to="/" aria-label="Just Merged, lobby">
            <Couple joined />
          </Link>
          {links(right, "nav-right")}
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="foot">
        <p className="lead">Two versions walk in. One walks out.</p>
        <ul className="mono">
          {[...left, ...right].map(({ to, label }) => (
            <li key={to}>
              <Link to={to}>{label}</Link>
            </li>
          ))}
        </ul>
        <p>The couples in the lobby are made up. The merging is real. Runs on Fly.io Sprites with Box, Gemini and Deepgram.</p>
      </footer>
    </div>
  );
}
```

- [ ] **Step 4: Write `apps/web/src/ui/tile.tsx`**

```tsx
import { Link } from "react-router";
import type { CoupleCard } from "@jm/shared/api";
import { Couple } from "./art.tsx";
import { FileLabel, Plate, type Shape } from "./parts.tsx";

const SHAPES: readonly Shape[] = ["round", "cut", "wavy", "round"];

export function CoupleTile({ couple, index, to, action }: { couple: CoupleCard; index: number; to: string; action: string }) {
  const shape = SHAPES[index % SHAPES.length] ?? "round";
  return (
    <li className="tile">
      <Link to={to}>
        <span className={`tile-frame tile-${shape === "cut" ? "cut" : "round"}`}>
          <Couple />
          <Plate shape={shape}>{couple.title}</Plate>
        </span>
        <FileLabel side="older" name={couple.names.older} />
        <FileLabel side="newer" name={couple.names.newer} />
        <span className="mono tile-do">{action}</span>
      </Link>
    </li>
  );
}
```

- [ ] **Step 5: Write `apps/web/src/ui/pages.css`**

```css
.shell { min-height: 100vh; overflow-x: clip; border-inline: var(--rule); }
.skip { position: absolute; left: -999px; z-index: 9; padding: 12px; color: var(--yellow); background: var(--ink); }
.skip:focus { left: 8px; top: 8px; }
.sign { display: flex; align-items: center; justify-content: center; gap: 14px; min-height: 34px; padding: 6px 12px; color: var(--yellow); background: var(--ink); text-align: center; }
.nav { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; min-height: 76px; padding: 0 var(--edge); border-bottom: var(--rule); font-size: clamp(18px, 2.1vw, 30px); letter-spacing: -0.03em; text-transform: uppercase; }
.nav ul { display: flex; gap: clamp(16px, 4vw, 64px); }
.nav-right { justify-content: flex-end; }
.nav a { display: block; padding: 12px 0; text-decoration: none; }
.nav li a:hover, .nav li a[aria-current="page"] { font-family: var(--fat); text-transform: none; }
.nav-logo { width: 74px; }
.nav-logo:hover .file-older { transform: rotate(-9deg) translateX(14%); }
.nav-logo:hover .file-newer { transform: rotate(9deg) translateX(-14%); }
.nav-logo .file { transition: transform var(--ease); }

.hero { padding: 26px 0 40px; border-bottom: var(--rule); overflow: clip; }
.hero-altar { display: flex; align-items: flex-end; justify-content: center; gap: 1vw; }
.hero-altar .dot { width: clamp(210px, 33vw, 490px); }
.hero-altar .file { width: clamp(76px, 15vw, 230px); margin-bottom: 4%; }
.hero-altar .file-older { transform: rotate(-8deg); }
.hero-altar .file-newer { transform: rotate(8deg); }
.hero h1 { margin-top: -0.24em; font-size: 16.4vw; line-height: 0.95; letter-spacing: -0.035em; text-align: center; white-space: nowrap; -webkit-text-stroke: 0.022em var(--ink); }
.pitch .lead { max-width: 24em; margin: 0 auto; }
.pitch-title { margin-top: clamp(64px, 8vw, 110px); }
.pitch-sticker { position: absolute; right: 4vw; margin-top: -10px; }

.tiles { --between: clamp(16px, 2.2vw, 32px); display: grid; grid-template-columns: repeat(auto-fit, calc((100% - 3 * var(--between)) / 4)); justify-content: center; gap: 44px var(--between); margin-top: 40px; text-align: left; }
.tile a { display: block; text-decoration: none; }
.tile-frame { position: relative; isolation: isolate; display: grid; place-items: center; aspect-ratio: 3 / 3.7; margin-bottom: 20px; padding: 12px; }
.tile-frame::before, .tile-frame::after { content: ""; position: absolute; inset: 0; z-index: -1; background: var(--ink); border-radius: var(--round); }
.tile-frame::after { inset: var(--line); background: var(--cream); border-radius: calc(var(--round) - 3px); }
.tile-cut::before, .tile-cut::after { --cut: 42px; border-radius: 0; clip-path: polygon(var(--cut) 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, var(--cut) 100%, 0 calc(100% - var(--cut)), 0 var(--cut)); }
.tile-cut::after { --cut: 40px; }
.tile-frame .couple { width: 92%; margin-top: -22%; }
.tile-frame .file { transition: transform var(--ease); }
.tile:nth-child(4n + 2) .file-older { transform: rotate(9deg) translateX(3%); }
.tile:nth-child(4n + 2) .file-newer { transform: rotate(-9deg) translateX(-3%); }
.tile:nth-child(4n + 3) .file-older { transform: translateX(4%); }
.tile:nth-child(4n + 3) .file-newer { transform: scaleX(-1) translateX(4%); }
.tile:nth-child(4n) .file-older { transform: rotate(-4deg) translate(14%, 9%) scale(0.76); }
.tile:nth-child(4n) .file-newer { transform: rotate(4deg) translateX(-7%) scale(1.06); }
.tiles .tile a:hover .file-older { transform: rotate(-3deg) translateX(14%); }
.tiles .tile a:hover .file-newer { transform: rotate(3deg) translateX(-14%); }
.tile-frame > .plate { position: absolute; bottom: 8%; max-width: 86%; padding: 15px 18px; font-size: clamp(20px, 2vw, 30px); line-height: 1; letter-spacing: -0.04em; text-transform: uppercase; text-align: center; }
.tile-do { display: inline-block; margin-top: 6px; padding-bottom: 3px; border-bottom: var(--rule); }

.sampler { display: grid; justify-items: center; gap: 26px; overflow: clip; padding-inline: clamp(var(--edge), 12vw, 180px); }
.sampler-dot { position: absolute; right: -4vw; top: 12%; width: 15vw; transform: rotate(-14deg); }
.recents { display: flex; flex-wrap: wrap; justify-content: center; gap: 32px var(--gap); margin-top: 44px; text-align: left; }
.recent { flex: 0 1 calc((100% - 2 * var(--gap)) / 3); }
.recent a { display: grid; gap: 8px; text-decoration: none; }
.recent-frame { display: grid; place-items: center; aspect-ratio: 1.5; margin-bottom: 8px; background: var(--cream); border: var(--rule); border-radius: 30px; }
.recent-frame .couple { width: 56%; }
.recent a:hover .big { text-decoration: underline; }
.list-state { display: grid; justify-items: center; }

.ledger { margin: 36px 0; border-top: var(--rule); text-align: left; }
.ledger li { display: grid; grid-template-columns: 1fr 2.6fr 1fr; gap: 6px 20px; align-items: baseline; padding: 18px 0; border-bottom: var(--rule); }
.ledger li > :last-child { text-align: right; }
.ledger-title { font: 400 clamp(24px, 3.6vw, 52px)/1.05 var(--fat); letter-spacing: -0.028em; }

.entries { border-top: var(--rule); text-align: left; }
.entry { display: grid; grid-template-columns: 150px 1fr auto; gap: 10px 28px; align-items: start; padding: 28px 0; border-bottom: var(--rule); }
.entry h3 { font-size: clamp(30px, 4.4vw, 64px); }
.entry h3 a { text-decoration: none; }
.entry h3 a:hover { text-decoration: underline; text-decoration-thickness: 4px; }
.entry div > p { max-width: 40em; margin-top: 10px; }
.paper > .actions { justify-content: center; }

main > .band:last-child { border-bottom: 0; }
.foot { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 28px var(--gap); padding: var(--band) var(--edge); border-top: var(--rule); }
.foot .lead { font-size: clamp(24px, 2.6vw, 38px); }
.foot li { margin-bottom: 12px; }

@media (max-width: 1080px) {
  .tiles { grid-template-columns: repeat(auto-fit, calc((100% - var(--between)) / 2)); }
  .tile-frame { aspect-ratio: 1.15; }
  .tile-frame .couple { width: 66%; margin-top: -14%; }
}
@media (max-width: 640px) {
  .nav { min-height: 60px; }
  .nav-logo { width: 58px; }
  .hero h1 { margin-top: -0.12em; font-size: 26vw; line-height: 0.82; white-space: normal; }
  .hero h1 span { display: block; }
  .hero-altar .dot { width: 62vw; margin-inline: -9vw; }
  .hero-altar .file { width: 26vw; }
  .pitch-sticker { position: relative; right: auto; margin: 28px auto 0; }
  .pitch-title { margin-top: 48px; }
  .tiles, .foot { grid-template-columns: 1fr; }
  .recent { flex-basis: 100%; }
  .sign { font-size: 11px; }
  .sampler { padding-bottom: 150px; }
  .sampler-dot { right: 14px; top: auto; bottom: -40px; width: 150px; }
  .ledger li, .entry { grid-template-columns: 1fr; }
  .ledger li > :last-child { text-align: left; }
  .entry .plate { justify-self: start; }
  .tally .mono { font-size: 11px; overflow-wrap: anywhere; }
}
```

- [ ] **Step 6: Write `apps/web/src/ui/chapel.css`**

```css
@import "./tokens.css";
@import "./parts.css";
@import "./ceremony.css";
@import "./pages.css";
```

- [ ] **Step 7: Write `apps/web/src/public/lobby.tsx`**

```tsx
import { Link } from "react-router";
import type { FinishedWedding, WaitingCouple } from "@jm/shared/api";
import { getCouples, getRegistry } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { useLoad } from "../data/use-load.ts";
import { Couple, Dot, FileFace, Sticker } from "../ui/art.tsx";
import { count, dayName, Marquee, Notice, useTitle, vegasTime, Waiting, WAVY } from "../ui/parts.tsx";
import { CoupleTile } from "../ui/tile.tsx";

/** Until the finished list loads, and when it can't. The couples never wait for it. */
export function ListState({ loading, stale, asOf, reload }: { loading: boolean; stale: boolean; asOf: string | null; reload: () => void }) {
  if (loading) return <Notice>Asking the registry who got married.</Notice>;
  if (!stale) return null;
  return (
    <div className="list-state">
      <Notice>
        {asOf ? `The registry isn't answering. This is our last copy, from ${vegasTime(asOf)}.` : "The registry isn't answering, so we can't show who got married. The lobby is still open."}
      </Notice>
      <button type="button" className="plain mono" onClick={reload}>
        Ask again
      </button>
    </div>
  );
}

const Recent = ({ wedding }: { wedding: FinishedWedding }) => (
  <li className="recent">
    <Link to={`/registry/${encodeURIComponent(wedding.id)}`}>
      <span className="recent-frame">
        <Couple joined />
      </span>
      <span className="mono">
        {dayName(wedding.date)}, {wedding.settledBy === "agent" ? "married by the agent" : "settled by the owner"}
      </span>
      <span className="big">{wedding.title}</span>
    </Link>
  </li>
);

export const ColdFeet = ({ waiting }: { waiting: readonly WaitingCouple[] }) => (
  <ul className="ledger">
    {waiting.map((couple) => (
      <li key={couple.id}>
        <span className="mono">Since {dayName(couple.since)}</span>
        <span className="ledger-title">{couple.title}</span>
        <span className="mono">{count(couple.objections, "objection")}</span>
      </li>
    ))}
  </ul>
);

export function Lobby() {
  useTitle("");
  const couples = useLoad(getCouples);
  const registry = useLoad(getRegistry);
  const { list = null, stale = true } = registry.status === "ready" ? registry.data : {};
  return (
    <>
      <section className="hero">
        <div className="hero-altar">
          <FileFace side="older" />
          <Dot halo />
          <FileFace side="newer" />
        </div>
        <h1>
          <span>Just</span> <span>Merged</span>
        </h1>
      </section>

      <section className="band pitch">
        <p className="lead">
          The 24-hour Vegas wedding chapel for your files. Bring FINAL and FINAL (1). The Reverend Dot Docx makes them one document, and only stops
          the music when you have to choose.
        </p>
        <Sticker className="pitch-sticker">Walk-ins welcome</Sticker>
        <h2 className="pitch-title">Pick a couple</h2>
        {couples.status === "ready" ? (
          <ul className="tiles">
            {couples.data.map((couple, i) => (
              <CoupleTile key={couple.id} couple={couple} index={i} to={`/wedding/${couple.id}`} action="Take them down the aisle" />
            ))}
          </ul>
        ) : (
          <Waiting status={couples.status} what="the couples" reload={couples.reload} />
        )}
        <Notice>{FICTION_NOTICE}</Notice>
      </section>

      <section className="band sampler">
        <p className="mono">The sign over the door</p>
        <p className="quote">“If anyone knows why these two should not be one file, speak now.”</p>
        <p className="mono">You can say it out loud. We have a microphone.</p>
        <Dot className="sampler-dot" />
      </section>

      <Marquee words={["Every line accounted for", "Every guest recounted", "No paragraph left at the altar"]} />

      <section className="band band-white">
        <h2>
          The <Tilted word="latest" /> weddings
        </h2>
        <ListState loading={registry.status === "loading"} stale={stale} asOf={list?.asOf ?? null} reload={registry.reload} />
        {list && list.finished.length === 0 && <p className="lead">Nobody yet. The first morning wedding is at 8:00 AM Pacific.</p>}
        {list && list.finished.length > 0 && (
          <ul className="recents">
            {list.finished.slice(0, 3).map((wedding) => (
              <Recent key={wedding.id} wedding={wedding} />
            ))}
          </ul>
        )}
        <div className="actions actions-center">
          <Link className={WAVY} to="/registry">
            See the whole registry
          </Link>
          {list && (
            <a className={`${WAVY} wavy-plain`} href={list.folderLink} target="_blank" rel="noopener">
              Open the Box folder
            </a>
          )}
        </div>
      </section>

      {list && (
        <section className="band">
          <h2>Cold feet</h2>
          {list.waiting.length > 0 ? (
            <>
              <p className="big">These couples have an objection that only their owner can settle. The agent won't guess.</p>
              <ColdFeet waiting={list.waiting} />
            </>
          ) : (
            <p className="big">Nobody is waiting. Everyone who came in got settled.</p>
          )}
        </section>
      )}
    </>
  );
}

/** One word of a heading in outlined letters that won't sit still. */
export const Tilted = ({ word }: { word: string }) => (
  <span className="tilted">
    <span className="hidden">{word}</span>
    <span aria-hidden="true">
      {[...word].map((letter, i) => (
        <span key={i}>{letter}</span>
      ))}
    </span>
  </span>
);
```

- [ ] **Step 8: Write `apps/web/src/public/wedding.tsx`**

```tsx
import { useCallback, useMemo } from "react";
import { Link, useParams } from "react-router";
import { getCeremony, lobbyHost } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { useLoad } from "../data/use-load.ts";
import { CeremonyStage } from "../ui/ceremony.tsx";
import { useTitle, Waiting } from "../ui/parts.tsx";

function Ceremony({ id }: { id: string }) {
  const couple = useLoad(useCallback(() => getCeremony(id), [id]));
  const host = useMemo(() => lobbyHost(id), [id]);
  useTitle(couple.status === "ready" ? couple.data.title : "Ceremony");
  if (couple.status !== "ready") return <Waiting status={couple.status} what="this couple" reload={couple.reload} />;
  return (
    <CeremonyStage
      view={couple.data}
      host={host}
      witness="You, the witness"
      smallPrint={FICTION_NOTICE}
      exit={
        <Link className="wavy wavy-plain" to="/">
          Back to the lobby
        </Link>
      }
    />
  );
}

export function WeddingPage() {
  const { coupleId = "" } = useParams();
  return <Ceremony key={coupleId} id={coupleId} />;
}
```

- [ ] **Step 9: Write `apps/web/src/public/registry.tsx`**

```tsx
import { Link, useParams } from "react-router";
import type { FinishedWedding, PublicList } from "@jm/shared/api";
import { getRegistry } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { type Load, useLoad } from "../data/use-load.ts";
import { CertificateSheet } from "../ui/certificate.tsx";
import { count, dayName, Notice, Plate, useTitle, Waiting, WAVY } from "../ui/parts.tsx";
import { ColdFeet, ListState, Tilted } from "./lobby.tsx";

const settled = ({ settledBy }: FinishedWedding): string => (settledBy === "agent" ? "Married by the agent" : "Settled by the owner");

const Entry = ({ wedding }: { wedding: FinishedWedding }) => (
  <li className="entry">
    <p className="mono">
      {dayName(wedding.date)}
      <br />
      No. {wedding.number}
    </p>
    <div>
      <h3>
        <Link to={`/registry/${encodeURIComponent(wedding.id)}`}>{wedding.title}</Link>
      </h3>
      {wedding.announcement && <p className="big">{wedding.announcement}</p>}
      <p className="break">
        {wedding.names.older} and {wedding.names.newer}, now {count(wedding.certificate.totals.mergedLines, "line")} long.
      </p>
    </div>
    <Plate shape={wedding.settledBy === "agent" ? "round" : "wavy"}>
      <span className="mono">{settled(wedding)}</span>
    </Plate>
  </li>
);

export function RegistryPage() {
  useTitle("Registry");
  const registry = useLoad(getRegistry);
  const { list = null, stale = true }: Partial<PublicList> = registry.status === "ready" ? registry.data : {};
  return (
    <>
      <section className="band band-white">
        <h1>
          The <Tilted word="registry" />
        </h1>
        <p className="big">Everyone the agent married while you were asleep, and everyone who needed a word with their owner first.</p>
        <ListState loading={registry.status === "loading"} stale={stale} asOf={list?.asOf ?? null} reload={registry.reload} />
        {list && (
          <>
            <dl className="tally">
              <div>
                <dt className="mono">Married</dt>
                <dd>{list.finished.length}</dd>
              </div>
              <div>
                <dt className="mono">Waiting</dt>
                <dd>{list.waiting.length}</dd>
              </div>
              <div>
                <dt className="mono">Visitors' weddings today</dt>
                <dd>{list.visitorsToday}</dd>
              </div>
            </dl>
            {list.finished.length === 0 ? (
              <p className="lead">Nobody yet. The first morning wedding is at 8:00 AM Pacific.</p>
            ) : (
              <ul className="entries">
                {list.finished.map((wedding) => (
                  <Entry key={wedding.id} wedding={wedding} />
                ))}
              </ul>
            )}
            <div className="actions actions-center">
              <a className={WAVY} href={list.folderLink} target="_blank" rel="noopener">
                Open the Box folder
              </a>
            </div>
            <Notice>{FICTION_NOTICE}</Notice>
          </>
        )}
      </section>
      {list && (
        <section className="band">
          <h2>Cold feet</h2>
          {list.waiting.length > 0 ? (
            <>
              <p className="big">Only the owner can settle these, on a private page. The agent won't guess.</p>
              <ColdFeet waiting={list.waiting} />
            </>
          ) : (
            <p className="big">Nobody is waiting.</p>
          )}
          {list.turnedAway.length > 0 && (
            <>
              <h2>Turned away</h2>
              <ul className="ledger">
                {list.turnedAway.map((couple) => (
                  <li key={couple.id}>
                    <span className="mono">{dayName(couple.date)}</span>
                    <span className="ledger-title">{couple.title}</span>
                    <span>{couple.reason}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </>
  );
}

function Certificate({ id, registry }: { id: string; registry: Load<PublicList> & { reload: () => void } }) {
  const wedding = registry.status === "ready" ? registry.data.list?.finished.find((w) => w.id === id) : undefined;
  useTitle(wedding ? `${wedding.title}, certificate` : "Certificate");
  if (registry.status !== "ready" || !registry.data.list) {
    return <Waiting status={registry.status === "loading" ? "loading" : "failed"} what="this certificate" reload={registry.reload} />;
  }
  if (!wedding) {
    return (
      <div className="waiting">
        <h1>No such wedding</h1>
        <p className="big">There is no certificate by that name in the registry.</p>
      </div>
    );
  }
  return (
    <>
      <h1>{wedding.title}</h1>
      <div className="actions">
        <a className={WAVY} href={wedding.links.merged} target="_blank" rel="noopener">
          Open the merged file in Box
        </a>
        <a className={`${WAVY} wavy-plain`} href={wedding.links.certificate} target="_blank" rel="noopener">
          Open the certificate in Box
        </a>
      </div>
      <CertificateSheet certificate={wedding.certificate} stamp={wedding} settledBy={wedding.settledBy === "agent" ? "Nobody had to. The agent married them" : "Their owner"} />
      <Notice>{FICTION_NOTICE}</Notice>
    </>
  );
}

export function CertificatePage() {
  const { id = "" } = useParams();
  const registry = useLoad(getRegistry);
  return (
    <section className="band paper">
      <Certificate id={id} registry={registry} />
      <div className="actions">
        <Link className={`${WAVY} wavy-plain`} to="/registry">
          Back to the registry
        </Link>
      </div>
    </section>
  );
}
```

- [ ] **Step 10: Write `apps/web/src/public/app.tsx`**

```tsx
import { Link, Route, Routes } from "react-router";
import { useTitle, WAVY } from "../ui/parts.tsx";
import { type NavItem, Shell } from "../ui/shell.tsx";
import { Lobby } from "./lobby.tsx";
import { CertificatePage, RegistryPage } from "./registry.tsx";
import { WeddingPage } from "./wedding.tsx";

const LEFT: NavItem[] = [{ to: "/", label: "Lobby" }];
const RIGHT: NavItem[] = [{ to: "/registry", label: "Registry" }];

function Lost() {
  useTitle("Wrong door");
  return (
    <div className="waiting">
      <h1>Wrong door</h1>
      <p className="big">That's the ice machine. The chapel is back this way.</p>
      <Link className={WAVY} to="/">
        Back to the lobby
      </Link>
    </div>
  );
}

export const App = () => (
  <Shell sign="Open 24 hours. Bring both copies." left={LEFT} right={RIGHT}>
    <Routes>
      <Route path="/" element={<Lobby />} />
      <Route path="/wedding/:coupleId" element={<WeddingPage />} />
      <Route path="/registry" element={<RegistryPage />} />
      <Route path="/registry/:id" element={<CertificatePage />} />
      <Route path="*" element={<Lost />} />
    </Routes>
  </Shell>
);
```

- [ ] **Step 11: Replace `apps/web/src/public/main.tsx`**

`apps/web/src/public/main.tsx`:

```tsx
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./app.tsx";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  );
}
```

- [ ] **Step 12: Replace `apps/web/src/public/index.html`**

`apps/web/src/public/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Just Merged</title>
    <meta name="description" content="A 24-hour Vegas wedding chapel for your files. Two versions walk in, one walks out." />
    <meta name="theme-color" content="#000000" />
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
    <link rel="preload" href="/fonts/caprasimo.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="../ui/chapel.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 13: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/public-pages.test.tsx scripts/test/sites.test.ts`
Expected: PASS

- [ ] **Step 14: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): open the lobby and the registry`


### Task 4: The owner’s pages

**Files:**
- Create: `apps/web/src/owner/app.tsx`
- Modify: `apps/web/src/owner/index.html`
- Modify: `apps/web/src/owner/main.tsx`
- Test:   `apps/web/test/owner-pages.test.tsx`

**Depends on:** Task frontend-data:1, Task frontend-data:2, Task frontend-data:3, Task 1, Task 2, Task 3
**Effort:** low
**Provides:** `apps/web/src/owner/app: const App: () => JSX.Element`
**Requires:** `apps/web/src/data/api: const getWaiting: () => Promise<OwnerList>`, `apps/web/src/data/api: const getWaitingCeremony: (id: string) => Promise<CeremonyView>`, `apps/web/src/data/api: interface OwnerList { waiting: WaitingCouple[]; settled: FinishedWedding[] }`, `apps/web/src/data/api: ownerHost(id: string): CeremonyHost`, `apps/web/src/data/notices: const FICTION_NOTICE = "These files and people are made up."`, `apps/web/src/data/use-load: useLoad<T>(load: () => Promise<T>): Load<T> & { reload: () => void }`, `apps/web/src/ui/ceremony: CeremonyStage(props: CeremonyProps): JSX.Element`, `apps/web/src/ui/parts: Waiting(props: { status: "loading" | "failed"; what: string; reload: () => void }): JSX.Element`, `apps/web/src/ui/parts: const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element`, `apps/web/src/ui/parts: const WAVY = "wavy"`, `apps/web/src/ui/parts: const count: (n: number, one: string, many?: string) => string`, `apps/web/src/ui/parts: dayName(day: string): string`, `apps/web/src/ui/parts: useTitle(title: string): void`, `apps/web/src/ui/shell: Shell(props: { sign: string; left: readonly NavItem[]; right: readonly NavItem[]; children: ReactNode }): JSX.Element`, `apps/web/src/ui/shell: interface NavItem { to: string; label: string }`, `apps/web/src/ui/tile: CoupleTile(props: { couple: CoupleCard; index: number; to: string; action: string }): JSX.Element`, `apps/web/test/weddings: certificateOf(coupleId: string, choices: Choices): Certificate`, `apps/web/test/weddings: pairOf(coupleId: string): Pair`, `apps/web/test/weddings: viewOf(coupleId: string, id?: string): CeremonyView`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

The same shell and ceremony. Here pronouncing is filing, so a slow registry keeps the answers and offers another try.

From earlier tasks, exactly as they are:

```ts
// apps/web/src/data/api
const getWaiting: () => Promise<OwnerList>
const getWaitingCeremony: (id: string) => Promise<CeremonyView>
interface OwnerList { waiting: WaitingCouple[]; settled: FinishedWedding[] }
ownerHost(id: string): CeremonyHost
// apps/web/src/data/notices
const FICTION_NOTICE = "These files and people are made up."
// apps/web/src/data/use-load
useLoad<T>(load: () => Promise<T>): Load<T> & { reload: () => void }
// apps/web/src/ui/ceremony
CeremonyStage(props: CeremonyProps): JSX.Element
// apps/web/src/ui/parts
Waiting(props: { status: "loading" | "failed"; what: string; reload: () => void }): JSX.Element
const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element
const WAVY = "wavy"
const count: (n: number, one: string, many?: string) => string
dayName(day: string): string
useTitle(title: string): void
// apps/web/src/ui/shell
Shell(props: { sign: string; left: readonly NavItem[]; right: readonly NavItem[]; children: ReactNode }): JSX.Element
interface NavItem { to: string; label: string }
// apps/web/src/ui/tile
CoupleTile(props: { couple: CoupleCard; index: number; to: string; action: string }): JSX.Element
// apps/web/test/weddings
certificateOf(coupleId: string, choices: Choices): Certificate
pairOf(coupleId: string): Pair
viewOf(coupleId: string, id?: string): CeremonyView
```

- [ ] **Step 1: Write the failing test**

`apps/web/test/owner-pages.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/owner-pages.test.tsx scripts/test/sites.test.ts`
Expected: FAIL — the files below don’t exist yet

- [ ] **Step 3: Write `apps/web/src/owner/app.tsx`**

```tsx
import { useCallback, useMemo } from "react";
import { Link, Route, Routes, useParams } from "react-router";
import { getWaiting, getWaitingCeremony, ownerHost } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { useLoad } from "../data/use-load.ts";
import { CeremonyStage } from "../ui/ceremony.tsx";
import { count, dayName, Notice, useTitle, Waiting, WAVY } from "../ui/parts.tsx";
import { type NavItem, Shell } from "../ui/shell.tsx";
import { CoupleTile } from "../ui/tile.tsx";

const LEFT: NavItem[] = [{ to: "/", label: "Back office" }];

function Office() {
  useTitle("Back office");
  const office = useLoad(getWaiting);
  if (office.status !== "ready") return <Waiting status={office.status} what="the waiting couples" reload={office.reload} />;
  const { waiting, settled } = office.data;
  return (
    <>
      <section className="band">
        <h1>Waiting on you</h1>
        <p className="big">
          {waiting.length === 0
            ? "Nobody is waiting. Go have breakfast."
            : `${count(waiting.length, "couple")} with an objection that only you can settle. Pronounce them and both papers go into Box.`}
        </p>
        <ul className="tiles">
          {waiting.map((couple, i) => (
            <CoupleTile key={couple.id} couple={couple} index={i} to={`/wedding/${encodeURIComponent(couple.id)}`} action={`Since ${dayName(couple.since)}, ${count(couple.objections, "objection")}`} />
          ))}
        </ul>
        <Notice>{FICTION_NOTICE}</Notice>
      </section>
      <section className="band band-white">
        <h2>Already settled</h2>
        {settled.length === 0 ? (
          <p className="big">Nothing yet.</p>
        ) : (
          <ul className="ledger">
            {settled.map((wedding) => (
              <li key={wedding.id}>
                <span className="mono">
                  {dayName(wedding.date)}, No. {wedding.number}
                </span>
                <span className="ledger-title">{wedding.title}</span>
                <a className="mono" href={wedding.links.certificate} target="_blank" rel="noopener">
                  Certificate in Box
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Settle({ id }: { id: string }) {
  const couple = useLoad(useCallback(() => getWaitingCeremony(id), [id]));
  const host = useMemo(() => ownerHost(id), [id]);
  useTitle(couple.status === "ready" ? couple.data.title : "Ceremony");
  if (couple.status !== "ready") return <Waiting status={couple.status} what="this couple" reload={couple.reload} />;
  return (
    <CeremonyStage
      view={couple.data}
      host={host}
      witness="Their owner"
      smallPrint={FICTION_NOTICE}
      exit={
        <Link className={`${WAVY} wavy-plain`} to="/">
          Back to the office
        </Link>
      }
    />
  );
}

function SettlePage() {
  const { id = "" } = useParams();
  return <Settle key={id} id={id} />;
}

export const App = () => (
  <Shell sign="Staff only. Owner's entrance." left={LEFT} right={[]}>
    <Routes>
      <Route path="/wedding/:id" element={<SettlePage />} />
      <Route path="*" element={<Office />} />
    </Routes>
  </Shell>
);
```

- [ ] **Step 4: Replace `apps/web/src/owner/main.tsx`**

`apps/web/src/owner/main.tsx`:

```tsx
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./app.tsx";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  );
}
```

- [ ] **Step 5: Replace `apps/web/src/owner/index.html`**

`apps/web/src/owner/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Just Merged</title>
    <meta name="description" content="A 24-hour Vegas wedding chapel for your files. Two versions walk in, one walks out." />
    <meta name="theme-color" content="#000000" />
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
    <link rel="preload" href="/fonts/caprasimo.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="../ui/chapel.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/owner-pages.test.tsx scripts/test/sites.test.ts`
Expected: PASS

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): open the back office`


### Task 8: Fit an objection in one window

**Files:**
- Create: `scripts/fits.ts`
- Modify: `apps/web/src/ui/ceremony.css`
- Modify: `package.json`
- Modify: `package-lock.json`

**Depends on:** Task scaffold-proof:3, Task shared:3, Task release:2, Task 2, Task 3, Task 4
**Effort:** low
**Model tier:** standard
**Provides:** `scripts/fits: const CHAPEL = "http://localhost:5180"`, `scripts/fits: const OWNER = "http://localhost:5190"`, `scripts/fits: const SIZES: { readonly desktop: { readonly width: 1440; readonly height: 900 }; readonly mobile: { readonly width: 360; readonly height: 740 } }`, `scripts/fits: inChrome(work: (browser: Browser) => Promise<void>): Promise<void>`, `scripts/fits: tooLow(page: Page): Promise<string[]>`, `scripts/fits: const tooWide: (page: Page) => Promise<number>`, `scripts/fits: type Size = "desktop" | "mobile"`
**Requires:** `@jm/shared/ceremony: interface CeremonyView extends Ceremony { script: DotScript }`, `@jm/shared/check: const MAX_LINE = 240`, `scripts/fly: const isMain: (url: string) => boolean`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

The reference wants all of an objection inside 1440 by 900. Hold-to-speak, its notice and the next button ended below that. “Listening” also sat off the middle of its starburst, and the “%” touched its number.

`npm run fits` measures all three in Chrome against the pretend chapel from `release:2`. It goes through every couple there that has an objection, wide and narrow, with Dot’s stock lines and with lines of 110, 111, 200 and 240 characters, which is the most the code allows. It needs Google Chrome on this computer, and ports 5180 and 5190 free. It takes about 35 seconds.

From earlier tasks, exactly as they are:

```ts
// @jm/shared/ceremony
interface CeremonyView extends Ceremony { script: DotScript }
// @jm/shared/check
const MAX_LINE = 240
// scripts/fly
const isMain: (url: string) => boolean
```

- [ ] **Step 1: Change `package.json`**

In `package.json`:

Replace

```json
    "local": "tsx scripts/local.ts",
```

with

```json
    "local": "tsx scripts/local.ts",
    "fits": "tsx scripts/fits.ts",
```

Replace

```json
    "happy-dom": "21.0.4",
```

with

```json
    "happy-dom": "21.0.4",
    "playwright-core": "1.66.1",
```

Then install, which also updates `package-lock.json`:

```
npm install
```

- [ ] **Step 2: Write `scripts/fits.ts`**

```ts
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import type { CeremonyView } from "@jm/shared/ceremony";
import { MAX_LINE } from "@jm/shared/check";
import { chromium, type Browser, type Page } from "playwright-core";
import { isMain } from "./fly.ts";

export const CHAPEL = "http://localhost:5180";
export const OWNER = "http://localhost:5190";
export const SIZES = { desktop: { width: 1440, height: 900 }, mobile: { width: 360, height: 740 } } as const;
export type Size = keyof typeof SIZES;

/** What the reference wants in the first 900 pixels of an objection. */
const MUST_FIT = {
  "Dot's line": ".stage .quote",
  "the older answer": ".choice-older",
  "the newer answer": ".choice-newer",
  "hold-to-speak": ".speak-button",
  "the recording notice": ".speak-notice",
  "the next button": ".answer > .wavy",
};

/** How far down the page each part of an objection ends, however far the page is scrolled. */
const bottoms = (page: Page): Promise<[string, number][]> =>
  page.evaluate(
    (parts) =>
      Object.entries(parts).map(([part, selector]): [string, number] => [
        part,
        Math.ceil((document.querySelector(selector)?.getBoundingClientRect().bottom ?? Infinity) + scrollY),
      ]),
    MUST_FIT,
  );

/** The parts of an objection that end below the window at 1440 by 900. */
export async function tooLow(page: Page): Promise<string[]> {
  const { height } = SIZES.desktop;
  return (await bottoms(page)).filter(([, end]) => end > height).map(([part, end]) => `${part} ends at ${end}px, below ${height}px`);
}

export const tooWide = (page: Page): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

const answers = (url: string): Promise<boolean> => fetch(url).then((r) => r.ok, () => false);

/** Starts the pretend chapel from "npm run local" and Chrome, and stops both afterwards. */
export async function inChrome(work: (browser: Browser) => Promise<void>): Promise<void> {
  if (await answers(CHAPEL)) throw new Error("something is already running on port 5180. Stop npm run local first.");
  const server = spawn(process.execPath, ["--import", "tsx", "scripts/local.ts"], { stdio: ["ignore", "ignore", "inherit"] });
  try {
    for (let i = 0; !((await answers(CHAPEL)) && (await answers(OWNER))); i += 1) {
      if (i > 240 || server.exitCode !== null) throw new Error("npm run local didn't start");
      await sleep(250);
    }
    // Chrome itself, so there is no browser to download.
    const browser = await chromium.launch({ channel: "chrome", args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
    await work(browser).finally(() => browser.close());
  } finally {
    server.kill();
  }
}

/** Dot's stock line, the last length in her big type, the first in her smaller type, the most Gemini is asked for, and the most the code lets through. */
const LENGTHS = [0, 110, 111, MAX_LINE - 40, MAX_LINE];
const GOSSIP =
  " Honey, one of them was up past midnight changing that, and the whole folder has talked about nothing else since." +
  " Somebody has to choose, and the punch bowl can't, so it had better be you there in the front row.";
const spoken = (line: string, length: number): string => (length <= line.length ? line : (line + GOSSIP).slice(0, length - 1).trimEnd().padEnd(length, "!"));

/** The fewest pixels between the ink of the last digit and the ink of the "%", looking along every row. */
const percentGap = (page: Page): Promise<number> =>
  page.locator(".blood-number").evaluate((number) => {
    const digits = number.firstChild as Text;
    const sign = number.querySelector("small") as HTMLElement;
    const place = document.createRange();
    place.selectNode(digits);
    const left = place.getBoundingClientRect().left;
    const width = 1_200;
    const height = 500;
    const [before, after] = [
      { of: number, text: digits.data, x: 0 },
      { of: sign, text: "%", x: sign.getBoundingClientRect().left - left },
    ].map(({ of, text, x }) => {
      const pen = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d") as CanvasRenderingContext2D;
      const { font, letterSpacing } = getComputedStyle(of);
      Object.assign(pen, { font, letterSpacing });
      pen.fillText(text, 20 + x, 400);
      const { data } = pen.getImageData(0, 0, width, height);
      return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, i) => (data[(y * width + i) * 4 + 3] ?? 0) > 127));
    }) as [boolean[][], boolean[][]];
    return Math.min(...before.map((row, y) => (row.includes(true) && after[y]?.includes(true) ? after[y].indexOf(true) - row.lastIndexOf(true) - 1 : Infinity)));
  });

/** How far the words on the starburst sit from its middle, and how much of its width they take. */
const wordsOnBurst = (page: Page): Promise<{ off: number; share: number }> =>
  page.locator(".speak-button").evaluate((button) => {
    const place = document.createRange();
    place.selectNodeContents(button.querySelector("span") as HTMLElement);
    const words = place.getBoundingClientRect();
    const burst = button.getBoundingClientRect();
    return { off: Math.round(Math.abs(words.x + words.width / 2 - burst.x - burst.width / 2)), share: words.width / burst.width };
  });

/** One wedding up to its last objection, with Dot's lines made `length` characters long. */
async function attend(browser: Browser, size: Size, url: string, length: number, ends: Map<string, number>, problems: string[]): Promise<void> {
  const context = await browser.newContext({ viewport: SIZES[size], reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const lines = length === 0 ? "stock lines" : `${length} characters`;
  const wrong = (what: string): number => problems.push(`${size}, ${new URL(url).pathname}, ${lines}: ${what}`);
  const press = (name: string | RegExp): Promise<void> => page.getByRole("button", { name }).first().click();
  const look = async (when: string): Promise<void> => {
    const extra = await tooWide(page);
    if (extra > 0) wrong(`${when} scrolls sideways by ${extra}px`);
    if (size === "mobile" || !when.startsWith("objection")) return;
    for (const low of await tooLow(page)) wrong(`${when}: ${low}`);
    for (const [part, end] of await bottoms(page)) ends.set(`${lines}: ${part}`, Math.max(end, ends.get(`${lines}: ${part}`) ?? 0));
  };
  await context.route(/\/api\/(couples|waiting)\/[^/]+$/, async (route) => {
    const response = await route.fetch();
    const view = (await response.json()) as CeremonyView;
    for (const [slot, line] of Object.entries(view.script.lines)) if (/^(objection|reply)-/.test(slot)) line.text = spoken(line.text, length);
    await route.fulfill({ response, json: view });
  });
  try {
    await page.goto(url, { waitUntil: "networkidle" });
    await press("Start the ceremony");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await look("the blood test");
    const gap = await percentGap(page);
    if (length === 0 && gap < 2) wrong(`the % is ${gap}px from its number`);
    await press("On to the vows");
    await press("Any objections?");
    await page.getByRole("button", { name: "Hold to speak" }).hover();
    await page.mouse.down();
    await page.getByText("Listening", { exact: true }).waitFor();
    const { off, share } = await wordsOnBurst(page);
    if (length === 0 && (off > 1 || share > 0.72)) wrong(`“Listening” is ${off}px off centre and takes ${Math.round(share * 100)}% of the starburst`);
    await look("objection 1, listening");
    await page.mouse.up();
    await page.getByText(/^Heard/).waitFor();
    for (let i = 1, more = true; more; i += 1) {
      await look(`objection ${i}`);
      await press(/^The newer file says/);
      await page.mouse.move(0, 0);
      await look(`objection ${i}, answered`);
      more = await page.getByRole("button", { name: "Next objection" }).isVisible();
      await press(/^Next objection|^That settles it/);
    }
  } catch (error) {
    wrong(error instanceof Error ? error.message : String(error));
  } finally {
    await context.close();
  }
}

if (isMain(import.meta.url)) {
  const problems: string[] = [];
  const ends = new Map<string, number>();
  await inChrome(async (browser) => {
    const { waiting } = (await (await fetch(`${OWNER}/api/waiting`)).json()) as { waiting: { id: string }[] };
    const urls = [`${CHAPEL}/wedding/potluck`, `${CHAPEL}/wedding/cabin`, ...waiting.map(({ id }) => `${OWNER}/wedding/${id}`)];
    for (const length of LENGTHS) {
      await Promise.all((Object.keys(SIZES) as Size[]).flatMap((size) => urls.map((url) => attend(browser, size, url, length, ends, problems))));
    }
  });
  for (const [part, end] of ends) console.log(`${part} ends at ${end}px`);
  for (const problem of problems) console.error(problem);
  console.log(problems.length === 0 ? "FITS: PASS" : `FITS: FAIL (${problems.length})`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
```

- [ ] **Step 3: Run to confirm it fails**

Run: `npm run fits`
Expected: FAIL — it lists what is too low, off centre or touching, such as “hold-to-speak ends at 1087px, below 900px”, and ends with “FITS: FAIL”

- [ ] **Step 4: Change `apps/web/src/ui/ceremony.css`**

In `apps/web/src/ui/ceremony.css`:

Replace

```css
.blood-number small { font-size: 0.42em; }
```

with

```css
.blood-number small { margin-left: 0.07em; font-size: 0.42em; }
```

Replace

```css
.speak-button span { position: relative; width: 58%;
```

with

```css
.speak-button span { position: relative; width: 74%;
```

Replace

```css
@keyframes spin { to { transform: rotate(360deg); } }
```

with

```css
@keyframes spin { to { transform: rotate(360deg); } }

/* Only an objection has an .answer row, and all of it fits in a 1440 by 900 window. "npm run fits" measures it. */
@media (min-width: 761px) {
  .ceremony:has(.answer) .stage { gap: 10px; min-height: clamp(200px, 17.5vw, 252px); padding-block: 20px; }
  .ceremony:has(.answer) .dot-says { gap: 10px; }
  .ceremony:has(.answer) .quote { font-size: clamp(27px, 3.5vw, 51px); }
  .ceremony:has(.answer) .quote-long { font-size: clamp(27px, 2.5vw, 36px); }
  .ceremony:has(.answer) .booth { padding-block: 20px 28px; }
  .ceremony:has(.answer) :is(.choice-older, .choice-newer) { gap: 8px; min-height: 0; padding-block: 22px; }
  .ceremony:has(.answer) .choice-text { font-size: clamp(26px, 3.1vw, 45px); }
  .answer { margin-top: 16px; padding-top: 16px; }
  .speak-button { width: clamp(148px, 12.2vw, 176px); }
  .speak-button span { font-size: clamp(20px, 1.8vw, 26px); }
}
```

- [ ] **Step 5: Run to confirm it passes**

Run: `npm run fits`
Expected: FITS: PASS

- [ ] **Step 6: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `fix(web): fit an objection in one window`


### Task 5: Look at every page

**Files:**
- Create: `scripts/shots.ts`
- Create: `docs/design/build/lobby-desktop.png`
- Create: `docs/design/build/lobby-mobile.png`
- Create: `docs/design/build/lost-desktop.png`
- Create: `docs/design/build/lost-mobile.png`
- Create: `docs/design/build/wedding-door-desktop.png`
- Create: `docs/design/build/wedding-door-mobile.png`
- Create: `docs/design/build/wedding-blood-test-desktop.png`
- Create: `docs/design/build/wedding-blood-test-mobile.png`
- Create: `docs/design/build/wedding-vows-desktop.png`
- Create: `docs/design/build/wedding-vows-mobile.png`
- Create: `docs/design/build/wedding-objection-desktop.png`
- Create: `docs/design/build/wedding-objection-mobile.png`
- Create: `docs/design/build/wedding-listening-desktop.png`
- Create: `docs/design/build/wedding-listening-mobile.png`
- Create: `docs/design/build/wedding-heard-desktop.png`
- Create: `docs/design/build/wedding-heard-mobile.png`
- Create: `docs/design/build/wedding-last-call-desktop.png`
- Create: `docs/design/build/wedding-last-call-mobile.png`
- Create: `docs/design/build/wedding-married-desktop.png`
- Create: `docs/design/build/wedding-married-mobile.png`
- Create: `docs/design/build/wedding-refused-desktop.png`
- Create: `docs/design/build/wedding-refused-mobile.png`
- Create: `docs/design/build/registry-desktop.png`
- Create: `docs/design/build/registry-mobile.png`
- Create: `docs/design/build/certificate-desktop.png`
- Create: `docs/design/build/certificate-mobile.png`
- Create: `docs/design/build/owner-desktop.png`
- Create: `docs/design/build/owner-mobile.png`
- Create: `docs/design/build/owner-wedding-desktop.png`
- Create: `docs/design/build/owner-wedding-mobile.png`
- Modify: `package.json`

**Depends on:** Task scaffold-proof:1, Task frontend-data:1, Task release:2, Task 3, Task 4, Task 8
**Effort:** medium
**Model tier:** top
**Requires:** `apps/web/src/data/notices: const RECORDING_NOTICE = "Your recording goes to Deepgram to be turned into text. We don't keep it. You can tap instead."`, `scripts/fits: const CHAPEL = "http://localhost:5180"`, `scripts/fits: const OWNER = "http://localhost:5190"`, `scripts/fits: const SIZES: { readonly desktop: { readonly width: 1440; readonly height: 900 }; readonly mobile: { readonly width: 360; readonly height: 740 } }`, `scripts/fits: inChrome(work: (browser: Browser) => Promise<void>): Promise<void>`, `scripts/fits: tooLow(page: Page): Promise<string[]>`, `scripts/fits: const tooWide: (page: Page) => Promise<number>`, `scripts/fits: type Size = "desktop" | "mobile"`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

Walks every page in Chrome against the pretend chapel from `release:2`, at 1440 and 360 pixels wide. It fails on a page error, on sideways scrolling, when the recording notice is missing, and when any part of an objection ends below a 1440 by 900 window. It needs Google Chrome on this computer, and ports 5180 and 5190 free. It takes about 20 seconds.

From earlier tasks, exactly as they are:

```ts
// apps/web/src/data/notices
const RECORDING_NOTICE = "Your recording goes to Deepgram to be turned into text. We don't keep it. You can tap instead."
// scripts/fits
const CHAPEL = "http://localhost:5180"
const OWNER = "http://localhost:5190"
const SIZES: { readonly desktop: { readonly width: 1440; readonly height: 900 }; readonly mobile: { readonly width: 360; readonly height: 740 } }
inChrome(work: (browser: Browser) => Promise<void>): Promise<void>
tooLow(page: Page): Promise<string[]>
const tooWide: (page: Page) => Promise<number>
type Size = "desktop" | "mobile"
```

- [ ] **Step 1: Run to confirm it fails**

Run: `npm run shots`
Expected: FAIL — Missing script: "shots"

- [ ] **Step 2: Write `scripts/shots.ts`**

```ts
import { mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import type { Browser, Page } from "playwright-core";
import { RECORDING_NOTICE } from "../apps/web/src/data/notices.ts";
import { CHAPEL, inChrome, OWNER, type Size, SIZES, tooLow, tooWide } from "./fits.ts";

const INTO = "docs/design/build";

interface Visit {
  page: Page;
  go(url: string): Promise<void>;
  press(name: string | RegExp): Promise<void>;
  /** Takes the picture, and notes any sideways scrolling and any objection that doesn't fit the window. */
  shot(name: string, holding?: "holding"): Promise<void>;
}
type Walk = (visit: Visit) => Promise<void>;

/** What a visitor sees, from the lobby to the certificate, and every way it can stop. */
const lobby: Walk = async ({ go, shot }) => {
  await go(CHAPEL);
  await shot("lobby");
  await go(`${CHAPEL}/nowhere`);
  await shot("lost");
};

const wedding: Walk = async ({ page, go, press, shot }) => {
  await go(`${CHAPEL}/wedding/potluck`);
  await shot("wedding-door");
  await press("Start the ceremony");
  await shot("wedding-blood-test");
  await press("On to the vows");
  await shot("wedding-vows");
  await press("Any objections?");
  await page.getByText(RECORDING_NOTICE).waitFor();
  await shot("wedding-objection");
  await page.getByRole("button", { name: "Hold to speak" }).hover();
  await page.mouse.down();
  await page.getByText("Listening", { exact: true }).waitFor();
  await sleep(400);
  await shot("wedding-listening", "holding");
  await page.mouse.up();
  await page.getByText(/^Heard/).waitFor();
  await shot("wedding-heard");
  while (await page.getByRole("button", { name: /^Next objection|^That settles it/ }).isVisible()) {
    const older = page.getByRole("button", { name: /Keep the older/ });
    if (await older.count()) await older.first().click();
    else await press(/^Next objection|^That settles it/);
  }
  await shot("wedding-last-call");
  await press("Pronounce them merged");
  await page.getByText(/on file/).first().waitFor();
  await shot("wedding-married");
};

const refusal: Walk = async ({ go, press, shot }) => {
  await go(`${CHAPEL}/wedding/mirror`);
  await press("Start the ceremony");
  await press("And the verdict is");
  await shot("wedding-refused");
};

const registry: Walk = async ({ page, go, shot }) => {
  await go(`${CHAPEL}/registry`);
  await shot("registry");
  await page.locator(".entry h3 a").first().click();
  await page.locator(".certificate").waitFor();
  await shot("certificate");
};

const owner: Walk = async ({ page, go, press, shot }) => {
  await go(OWNER);
  await shot("owner");
  await page.locator(".tile a").first().click();
  await press("Start the ceremony");
  await shot("owner-wedding");
};

const WALKS: Record<string, Walk[]> = { core: [lobby, wedding, refusal, registry, owner] };

async function take(browser: Browser, size: Size, walk: Walk, problems: string[]): Promise<void> {
  const context = await browser.newContext({ viewport: SIZES[size], reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (error) => problems.push(`${size}: ${error.message}`));
  // The pretend chapel has no Deepgram, so its answer comes from here.
  await context.route("**/api/answer*", (route) => route.fulfill({ json: { heard: "seven thirty", choice: "newer" } }));
  try {
    await walk({
      page,
      go: async (url) => {
        await page.goto(url, { waitUntil: "networkidle" });
      },
      press: (name) => page.getByRole("button", { name }).first().click(),
      shot: async (name, holding) => {
        // A mouse left over a card tilts it, so it moves to the corner, unless it is holding the button down.
        if (!holding) await page.mouse.move(0, 0);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await sleep(200);
        const extra = await tooWide(page);
        if (extra > 0) problems.push(`${size}: ${name} scrolls sideways by ${extra}px`);
        if (size === "desktop" && (await page.locator(".speak-button").isVisible())) {
          for (const low of await tooLow(page)) problems.push(`${size}: ${name}: ${low}`);
        }
        await page.screenshot({ path: `${INTO}/${name}-${size}.png`, fullPage: true });
      },
    });
  } catch (error) {
    problems.push(`${size}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    await context.close();
  }
}

const walks = WALKS[process.argv[2] ?? "core"];
if (!walks) throw new Error(`choose one of: ${Object.keys(WALKS).join(", ")}`);
mkdirSync(INTO, { recursive: true });
const problems: string[] = [];
await inChrome(async (browser) => {
  await Promise.all((Object.keys(SIZES) as Size[]).flatMap((size) => walks.map((walk) => take(browser, size, walk, problems))));
});
for (const problem of problems) console.error(problem);
console.log(problems.length === 0 ? "SHOTS: PASS" : `SHOTS: FAIL (${problems.length})`);
process.exitCode = problems.length === 0 ? 0 : 1;
```

- [ ] **Step 3: Change `package.json`**

In `package.json`:

Replace

```json
    "fits": "tsx scripts/fits.ts",
```

with

```json
    "fits": "tsx scripts/fits.ts",
    "shots": "tsx scripts/shots.ts",
```

- [ ] **Step 4: Take the pictures**

Run `npm run shots`. It writes them to `docs/design/build/`.

- [ ] **Step 5: Look at them**

Open every picture just written, wide and narrow. Check that:

- the shapes are right: orange always has cut corners, purple always has wavy edges;
- no words are cut off, overlapping or outside their shape;
- Dot, her line, both answers, hold-to-speak and the recording notice all show in the first 900 pixels of `wedding-objection-desktop.png`.

Change nothing yourself. If a picture is wrong, stop and report `BLOCKED` with its file name and what is wrong with it.

- [ ] **Step 6: Run to confirm it passes**

Run: `npm run shots`
Expected: SHOTS: PASS

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `test(web): photograph every page`


### Task 9: Keep hold-to-speak in sight on a phone

**Files:**
- Modify: `scripts/fits.ts`
- Modify: `scripts/shots.ts`
- Modify: `apps/web/src/ui/ceremony.css`
- Modify: `docs/design/build/lobby-desktop.png`
- Modify: `docs/design/build/lobby-mobile.png`
- Modify: `docs/design/build/lost-desktop.png`
- Modify: `docs/design/build/lost-mobile.png`
- Modify: `docs/design/build/wedding-door-desktop.png`
- Modify: `docs/design/build/wedding-door-mobile.png`
- Modify: `docs/design/build/wedding-blood-test-desktop.png`
- Modify: `docs/design/build/wedding-blood-test-mobile.png`
- Modify: `docs/design/build/wedding-vows-desktop.png`
- Modify: `docs/design/build/wedding-vows-mobile.png`
- Modify: `docs/design/build/wedding-objection-desktop.png`
- Modify: `docs/design/build/wedding-objection-mobile.png`
- Modify: `docs/design/build/wedding-listening-desktop.png`
- Modify: `docs/design/build/wedding-listening-mobile.png`
- Modify: `docs/design/build/wedding-heard-desktop.png`
- Modify: `docs/design/build/wedding-heard-mobile.png`
- Modify: `docs/design/build/wedding-last-call-desktop.png`
- Modify: `docs/design/build/wedding-last-call-mobile.png`
- Modify: `docs/design/build/wedding-married-desktop.png`
- Modify: `docs/design/build/wedding-married-mobile.png`
- Modify: `docs/design/build/wedding-refused-desktop.png`
- Modify: `docs/design/build/wedding-refused-mobile.png`
- Modify: `docs/design/build/registry-desktop.png`
- Modify: `docs/design/build/registry-mobile.png`
- Modify: `docs/design/build/certificate-desktop.png`
- Modify: `docs/design/build/certificate-mobile.png`
- Modify: `docs/design/build/owner-desktop.png`
- Modify: `docs/design/build/owner-mobile.png`
- Modify: `docs/design/build/owner-wedding-desktop.png`
- Modify: `docs/design/build/owner-wedding-mobile.png`

**Depends on:** Task 5, Task 8
**Effort:** low
**Model tier:** standard
**Provides:** `scripts/fits: offPhone(page: Page): Promise<string[]>`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

On the live site the starburst ran from 748 to 896 pixels down: out of sight in a 390 by 660 window, and cut off at 390 by 844. Task 8 only measured the wide window. Now, on a phone, the ruled row with hold-to-speak and its notice sticks to the bottom of the window for as long as an objection is on screen, and the parts above it sit closer together. The next button joins that row once there is an answer. The lobby, the owner’s pages and the drive-thru share this ceremony, so one change covers all of them.

`npm run fits` now also opens both of those windows and checks that the button and the notice are whole and uncovered: before the first press, while listening, and after every answer. It does so with stock lines, and with the longest lines Dot may speak, pasted paragraphs and a long answer. `npm run shots` checks both sizes too, so Task 7 covers the drive-thru. `npm run fits` takes about a minute. Both need Google Chrome, and ports 5180 and 5190 free. Don’t run them beside each other or the test suite.

- [ ] **Step 1: Change `scripts/fits.ts`**

In `scripts/fits.ts`:

Replace

```ts
export type Size = keyof typeof SIZES;
```

with

```ts
export type Size = keyof typeof SIZES;
/** Phones as people hold them: with the browser's bars showing, and without. */
const PHONES = { "short phone": { width: 390, height: 660 }, "tall phone": { width: 390, height: 844 } } as const;
const WINDOWS = { ...SIZES, ...PHONES };
type Window = keyof typeof WINDOWS;
```

Replace

```ts
export const tooWide = (page
```

with

```ts
/** Whether hold-to-speak and its notice are whole and uncovered, where the page is now and at its top. */
const outOfSight = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const wrong: string[] = [];
    const now = scrollY;
    for (const at of [now, 0]) {
      scrollTo(0, at);
      for (const [part, selector] of [["hold-to-speak", ".speak-button"], ["the recording notice", ".speak-notice"]] as const) {
        const element = document.querySelector(selector);
        const { top = Infinity, bottom = Infinity, left = 0, width = 0 } = element?.getBoundingClientRect() ?? {};
        const covered = [top + 3, bottom - 3].some((y) => !element?.contains(document.elementFromPoint(left + width / 2, y)));
        if (top < 0 || bottom > innerHeight || covered) {
          wrong.push(`${part} runs from ${Math.round(top)}px to ${Math.round(bottom)}px, scrolled to ${Math.round(at)}px in a window ${innerHeight}px high`);
        }
      }
    }
    scrollTo(0, now);
    return wrong;
  });

/** The same, in a window the size of each phone. */
export async function offPhone(page: Page): Promise<string[]> {
  const was = page.viewportSize();
  const wrong: string[] = [];
  for (const phone of Object.values(PHONES)) {
    await page.setViewportSize(phone);
    wrong.push(...(await outOfSight(page)));
  }
  if (was) await page.setViewportSize(was);
  return wrong;
}

export const tooWide = (page
```

Replace

```ts
/** The fewest pixels between
```

with

```ts
/** The longest a visitor could make things on a phone: a pasted paragraph on each side, and six seconds of fast talking. */
const PASTED = GOSSIP.repeat(3);
const TALK = { heard: "well I think the first one is right but then again my cousin said the other one and she is never wrong about dinner so I really could not tell you", choice: null };

/** The fewest pixels between
```

Replace

```ts
browser: Browser, size: Size, url
```

with

```ts
browser: Browser, size: Window, url
```

Replace

```ts
viewport: SIZES[size], reduced
```

with

```ts
viewport: WINDOWS[size], reduced
```

Replace

```ts
    if (size === "mobile" || !when.startsWith("objection")) return;
```

with

```ts
    if (!when.startsWith("objection")) return;
    if (size !== "desktop") return void (await outOfSight(page)).forEach((part) => wrong(`${when}: ${part}`));
```

Replace

```ts
line.text = spoken(line.text, length);
    await route.fulfill({ response, json: view });
  });
```

with

```ts
line.text = spoken(line.text, length);
    if (longest) for (const objection of view.objections) Object.assign(objection, { olderText: objection.olderText + PASTED, newerText: objection.newerText + PASTED });
    await route.fulfill({ response, json: view });
  });
  if (longest) await context.route("**/api/answer*", (route) => route.fulfill({ json: TALK }));
```

Replace

```ts
  const press = (name: string | RegExp): Promise<void> => page.getBy
```

with

```ts
  const longest = size in PHONES && length === MAX_LINE;
  const press = (name: string | RegExp): Promise<void> => page.getBy
```

Replace

```ts
    await press("Any objections?");
    await page.getByRole
```

with

```ts
    await press("Any objections?");
    await page.locator(".speak-notice").waitFor();
    await look("objection 1, before the first press");
    await page.getByRole
```

Replace

```ts
      await Promise.all((Object.keys(SIZES) as Size[]).flatMap(
```

with

```ts
      const sizes = (Object.keys(WINDOWS) as Window[]).filter((size) => size in SIZES || length === 0 || length === MAX_LINE);
      await Promise.all(sizes.flatMap(
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run fits`
Expected: FAIL — it lists every place the control is out of sight, such as “hold-to-speak runs from 748px to 896px, scrolled to 147px in a window 844px high”, and ends with “FITS: FAIL”

- [ ] **Step 3: Change `apps/web/src/ui/ceremony.css`**

In `apps/web/src/ui/ceremony.css`:

Replace

```css
  .just-merged { width: 70vw; }
}
```

with

```css
  .just-merged { width: 70vw; }
}

/* On a phone, hold-to-speak and its notice stay at the bottom of the window through an objection, however long the lines are. */
@media (max-width: 760px) and (min-height: 560px) {
  html:has(.answer) { scroll-padding-bottom: 240px; }
  .ceremony:has(.answer) .stage { gap: 10px; min-height: 0; padding-block: 24px 58px; }
  .ceremony:has(.answer) .dot-says { gap: 12px; }
  .ceremony:has(.answer) .stage-dot { bottom: -10px; width: 84px; }
  .ceremony:has(.answer) .booth { display: contents; }
  .ceremony:has(.answer) .choices { gap: 10px; margin: 14px var(--edge) 28px; }
  .ceremony:has(.answer) :is(.choice-older, .choice-newer) { gap: 6px; padding: 14px 32px; }
  .answer { position: sticky; bottom: 0; z-index: 2; gap: 10px; margin: 0; padding: 12px var(--edge); background: var(--yellow); }
  .answer > .wavy:disabled { display: none; }
  .speak { align-items: center; gap: 14px; }
  .speak-button { width: 136px; }
  .speak-words .big { font-size: 17px; }
  .speak-notice { margin-top: 6px; font-size: 14px; line-height: 1.3; }
}
```

- [ ] **Step 4: Change `scripts/shots.ts`**

The next button is hidden on a phone until there is an answer, so the walk now goes on for as long as there is an objection.

In `scripts/shots.ts`:

Replace

```ts
import { CHAPEL, inChrome, OWNER, type Size,
```

with

```ts
import { CHAPEL, inChrome, offPhone, OWNER, type Size,
```

Replace

```ts
        if (size === "desktop" && (await page.locator(".speak-button").isVisible())) {
          for (const low of await tooLow(page)) problems
```

with

```ts
        if (await page.locator(".speak-button").isVisible()) {
          for (const low of await (size === "desktop" ? tooLow(page) : offPhone(page))) problems
```

Replace

```ts
  while (await page.getByRole("button", { name: /^Next objection|^That settles it/ }).isVisible()) {
```

with

```ts
  while (await page.locator(".answer").isVisible()) {
```

- [ ] **Step 5: Take the pictures again**

Run `npm run shots`. It must end with `SHOTS: PASS`. It writes every picture listed above again, and it is fine if some come out the same.

Look at `wedding-objection-mobile.png`, `wedding-listening-mobile.png` and `wedding-heard-mobile.png` in `docs/design/build/`. No words may be cut off or overlap, and the notice must sit beside the starburst. Pictures show the whole page, so the row sits under “Keep both” in them. If a picture is wrong, stop and report `BLOCKED` with its file name and what is wrong with it.

- [ ] **Step 6: Run to confirm it passes**

Run: `npm run fits`
Expected: FITS: PASS

- [ ] **Step 7: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `fix(web): keep hold-to-speak in sight on a phone`


### Task 6: The drive-thru page

**Files:**
- Create: `apps/web/src/public/drive-thru.tsx`
- Modify: `apps/web/src/public/app.tsx`
- Modify: `apps/web/src/public/lobby.tsx`
- Modify: `apps/web/src/ui/pages.css`
- Test:   `apps/web/test/drive-thru-page.test.tsx`

**Depends on:** Task shared:3, Task frontend-data:1, Task drive-thru:3, Task drive-thru:5, Task 1, Task 2, Task 3
**Effort:** low
**Provides:** `apps/web/src/public/drive-thru: DriveThruPage(): JSX.Element`
**Requires:** `@jm/shared/ceremony: interface CeremonyView extends Ceremony { script: DotScript }`, `@jm/shared/ceremony: interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }`, `apps/web/src/data/drive-thru: const MAX_CHARACTERS = 5000`, `apps/web/src/data/drive-thru: const MAX_LINES = 100`, `apps/web/src/data/drive-thru: const PROBLEMS: { readonly empty: "Both boxes need some text."; readonly too_long: "That's too long for the window: 5,000 characters and 100 lines a box." }`, `apps/web/src/data/drive-thru: const driveThruHost: (boxes: Boxes) => CeremonyHost`, `apps/web/src/data/drive-thru: const getLines: (boxes: Boxes) => Promise<DotScript>`, `apps/web/src/data/drive-thru: const openWindow: (boxes: Boxes) => Promise<DriveThruOpening>`, `apps/web/src/data/drive-thru: interface Boxes { older: string; newer: string }`, `apps/web/src/data/notices: const DRIVE_THRU_NOTICE: string`, `apps/web/src/public/app: const App: () => JSX.Element`, `apps/web/src/ui/art: Dot(props: { talking?: boolean; halo?: boolean; className?: string }): JSX.Element`, `apps/web/src/ui/ceremony: CeremonyStage(props: CeremonyProps): JSX.Element`, `apps/web/src/ui/parts: const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element`, `apps/web/src/ui/parts: const Plate: (props: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => JSX.Element`, `apps/web/src/ui/parts: const WAVY = "wavy"`, `apps/web/src/ui/parts: useTitle(title: string): void`, `apps/web/test/weddings: viewOf(coupleId: string, id?: string): CeremonyView`

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

**Cut this and Task 7 if the drive-thru plan is cut.** Nothing in Tasks 1 to 5 or Task 8 refers to them. Adds the page, its route and its two links.

From earlier tasks, exactly as they are:

```ts
// @jm/shared/ceremony
interface CeremonyView extends Ceremony { script: DotScript }
interface DotScript { source: "recorded" | "live" | "stock"; lines: Record<string, DotLine> }
// apps/web/src/data/drive-thru
const MAX_CHARACTERS = 5000
const MAX_LINES = 100
const PROBLEMS: { readonly empty: "Both boxes need some text."; readonly too_long: "That's too long for the window: 5,000 characters and 100 lines a box." }
const driveThruHost: (boxes: Boxes) => CeremonyHost
const getLines: (boxes: Boxes) => Promise<DotScript>
const openWindow: (boxes: Boxes) => Promise<DriveThruOpening>
interface Boxes { older: string; newer: string }
// apps/web/src/data/notices
const DRIVE_THRU_NOTICE: string
// apps/web/src/public/app
const App: () => JSX.Element
// apps/web/src/ui/art
Dot(props: { talking?: boolean; halo?: boolean; className?: string }): JSX.Element
// apps/web/src/ui/ceremony
CeremonyStage(props: CeremonyProps): JSX.Element
// apps/web/src/ui/parts
const Notice: (props: { children: ReactNode; tone?: "" | "bad" }) => JSX.Element
const Plate: (props: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => JSX.Element
const WAVY = "wavy"
useTitle(title: string): void
// apps/web/test/weddings
viewOf(coupleId: string, id?: string): CeremonyView
```

- [ ] **Step 1: Write the failing test**

`apps/web/test/drive-thru-page.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run to confirm it fails**

Run: `npm run gate -- apps/web/test/drive-thru-page.test.tsx apps/web/test/public-pages.test.tsx scripts/test/sites.test.ts`
Expected: FAIL — there is no window yet

- [ ] **Step 3: Write `apps/web/src/public/drive-thru.tsx`**

```tsx
import { type FormEvent, useEffect, useMemo, useState } from "react";
import type { CeremonyView, DotScript } from "@jm/shared/ceremony";
import { type Boxes, driveThruHost, getLines, MAX_CHARACTERS, MAX_LINES, openWindow, PROBLEMS } from "../data/drive-thru.ts";
import { DRIVE_THRU_NOTICE } from "../data/notices.ts";
import { Dot } from "../ui/art.tsx";
import { CeremonyStage } from "../ui/ceremony.tsx";
import { Notice, Plate, useTitle, WAVY } from "../ui/parts.tsx";

type Window = "open" | "checking" | "failed" | keyof typeof PROBLEMS;

const SIDES = [
  { side: "older", shape: "cut", label: "The older version", hint: "Paste the first one here" },
  { side: "newer", shape: "wavy", label: "The newer version", hint: "Paste the one you changed later" },
] as const;

const lineCount = (text: string): number => text.split(/\r\n|\r|\n/u).filter((line) => line.trim() !== "").length;
const tooLong = (text: string): boolean => text.length > MAX_CHARACTERS || lineCount(text) > MAX_LINES;

/** The same ceremony for pasted text. Dot opens on stock lines, and her own replace them if they come in time. */
function Married({ view, boxes, leave }: { view: CeremonyView; boxes: Boxes; leave: () => void }) {
  const host = useMemo(() => driveThruHost(boxes), [boxes]);
  const [script, setScript] = useState<DotScript | null>(null);
  useEffect(() => {
    let here = true;
    // Without her own lines the ceremony simply stays on the stock ones.
    getLines(boxes).then(
      (lines) => here && setScript(lines),
      () => undefined,
    );
    return () => {
      here = false;
    };
  }, [boxes]);
  return (
    <CeremonyStage
      view={view}
      host={host}
      script={script}
      witness="You, the witness"
      exit={
        <button type="button" className={`${WAVY} wavy-plain`} onClick={leave}>
          Back to the window
        </button>
      }
    />
  );
}

export function DriveThruPage() {
  useTitle("Drive-thru");
  const [boxes, setBoxes] = useState<Boxes>({ older: "", newer: "" });
  const [status, setStatus] = useState<Window>("open");
  const [view, setView] = useState<CeremonyView | null>(null);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (lineCount(boxes.older) === 0 || lineCount(boxes.newer) === 0) return setStatus("empty");
    // Checked here too, because the server can't explain a very large paste. It only says it is unavailable.
    if (tooLong(boxes.older) || tooLong(boxes.newer)) return setStatus("too_long");
    setStatus("checking");
    try {
      const opening = await openWindow(boxes);
      if (opening.status === "problem") return setStatus(opening.problem);
      setStatus("open");
      setView(opening.view);
      window.scrollTo(0, 0);
    } catch {
      setStatus("failed");
    }
  };

  if (view) return <Married view={view} boxes={boxes} leave={() => setView(null)} />;
  const problem = status === "failed" ? "The window is stuck. Your text is still here. Try again." : status === "open" || status === "checking" ? null : PROBLEMS[status];
  return (
    <section className="band window">
      <Dot className="window-dot" />
      <h1>The drive-thru</h1>
      <p className="big">Paste two versions of the same thing. Stay in the car.</p>
      <form onSubmit={(event) => void submit(event)}>
        <div className="window-boxes">
          {SIDES.map(({ side, shape, label, hint }) => {
            const over = tooLong(boxes[side]);
            return (
              <label key={side} className="window-box">
                <Plate shape={shape} tone={side}>
                  {label}
                </Plate>
                <textarea
                  rows={10}
                  spellCheck={false}
                  placeholder={hint}
                  value={boxes[side]}
                  aria-invalid={over}
                  onChange={(event) => {
                    setBoxes({ ...boxes, [side]: event.target.value });
                    setStatus("open");
                  }}
                />
                <span className={`mono ${over ? "window-over" : ""}`}>
                  {boxes[side].length.toLocaleString("en-US")} of {MAX_CHARACTERS.toLocaleString("en-US")} characters, {lineCount(boxes[side])} of {MAX_LINES} lines
                </span>
              </label>
            );
          })}
        </div>
        <div role="alert">{problem && <Notice tone="bad">{problem}</Notice>}</div>
        <div className="window-send">
          <button type="submit" className={WAVY} disabled={status === "checking"}>
            {status === "checking" ? "Checking their papers" : "Marry them"}
          </button>
          <p>{DRIVE_THRU_NOTICE}</p>
        </div>
      </form>
    </section>
  );
}
```

- [ ] **Step 4: Change `apps/web/src/public/app.tsx`**

In `apps/web/src/public/app.tsx`:

Replace

```tsx
import { Lobby } from "./lobby.tsx";
```

with

```tsx
import { DriveThruPage } from "./drive-thru.tsx";
import { Lobby } from "./lobby.tsx";
```

Replace

```tsx
const LEFT: NavItem[] = [{ to: "/", label: "Lobby" }];
const RIGHT: NavItem[] = [{ to: "/registry", label: "Registry" }];
```

with

```tsx
const LEFT: NavItem[] = [
  { to: "/", label: "Lobby" },
  { to: "/registry", label: "Registry" },
];
const RIGHT: NavItem[] = [{ to: "/drive-thru", label: "Drive-thru" }];
```

Replace

```tsx
      <Route path="*" element={<Lost />} />
```

with

```tsx
      <Route path="/drive-thru" element={<DriveThruPage />} />
      <Route path="*" element={<Lost />} />
```

- [ ] **Step 5: Change `apps/web/src/public/lobby.tsx`**

In `apps/web/src/public/lobby.tsx`:

Replace

```tsx
        <Notice>{FICTION_NOTICE}</Notice>
```

with

```tsx
        <Notice>{FICTION_NOTICE}</Notice>
        <div className="actions actions-center">
          <Link className={WAVY} to="/drive-thru">
            Bring your own to the drive-thru
          </Link>
        </div>
```

- [ ] **Step 6: Change `apps/web/src/ui/pages.css`**

In `apps/web/src/ui/pages.css`:

Replace

```css
  .tally .mono { font-size: 11px; overflow-wrap: anywhere; }
}
```

with

```css
  .tally .mono { font-size: 11px; overflow-wrap: anywhere; }
}

/* The drive-thru window. */
.window { overflow: clip; }
.window-dot { position: absolute; top: 26px; left: 3vw; width: 13vw; max-width: 190px; transform: rotate(-7deg); }
.window form { max-width: 1240px; margin: 40px auto 0; }
.window-boxes { display: grid; grid-template-columns: 1fr 1fr; gap: 28px var(--gap); text-align: left; }
.window-box { display: grid; justify-items: start; }
.window-box .plate { z-index: 1; margin: 0 0 -20px 22px; padding: 12px 18px; font-size: clamp(18px, 1.9vw, 27px); line-height: 1; letter-spacing: -0.03em; text-transform: uppercase; }
.window-box textarea { width: 100%; padding: 38px 24px 20px; font: 400 18px/1.45 var(--plain); color: var(--ink); background: var(--cream); border: var(--rule); border-radius: var(--round); resize: vertical; }
.window-box textarea::placeholder { color: #55522f; opacity: 1; }
.window-box > .mono { margin-top: 10px; }
.window-over { padding: 2px 8px; color: var(--yellow); background: var(--ink); }
.window-send { display: flex; align-items: center; justify-content: center; gap: 18px 32px; margin-top: 32px; text-align: left; }
.window-send p { max-width: 34em; font-size: 16px; }
@media (max-width: 760px) {
  .window-dot { display: none; }
  .window-boxes { grid-template-columns: 1fr; }
  .window-send { flex-direction: column; }
}
```

- [ ] **Step 7: Run to confirm it passes**

Run: `npm run gate -- apps/web/test/drive-thru-page.test.tsx apps/web/test/public-pages.test.tsx scripts/test/sites.test.ts`
Expected: PASS

- [ ] **Step 8: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `feat(web): add the drive-thru window`


### Task 7: Look at the drive-thru

**Files:**
- Create: `docs/design/build/drive-thru-desktop.png`
- Create: `docs/design/build/drive-thru-mobile.png`
- Create: `docs/design/build/drive-thru-empty-desktop.png`
- Create: `docs/design/build/drive-thru-empty-mobile.png`
- Create: `docs/design/build/drive-thru-filled-desktop.png`
- Create: `docs/design/build/drive-thru-filled-mobile.png`
- Create: `docs/design/build/drive-thru-objection-desktop.png`
- Create: `docs/design/build/drive-thru-objection-mobile.png`
- Create: `docs/design/build/drive-thru-married-desktop.png`
- Create: `docs/design/build/drive-thru-married-mobile.png`
- Modify: `scripts/shots.ts`

**Depends on:** Task drive-thru:2, Task 5, Task 9, Task 6
**Effort:** low
**Model tier:** top

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

The same check for the window: empty, filled, one objection, and married.

On a phone, the row with hold-to-speak sticks to the bottom of the window (Task 9). A picture shows the whole page, so taken partway down it would show that row on top of “Keep both”. Someone who scrolls does see “Keep both”. So when that row is over the answers, the picture is now taken from the bottom of the page, where the row rests under “Keep both”. The checks still run first, where the page was, and the page goes back there afterwards. The pictures from Task 5 stay as they are, because the row covers nothing in them.

- [ ] **Step 1: Run to confirm it fails**

Run: `npm run shots -- drive-thru`
Expected: FAIL — choose one of: core

- [ ] **Step 2: Change `scripts/shots.ts`**

In `scripts/shots.ts`:

Replace

```ts
const WALKS: Record
```

with

```ts
const driveThru: Walk = async ({ page, go, press, shot }) => {
  await go(`${CHAPEL}/drive-thru`);
  await shot("drive-thru");
  await press("Marry them");
  await page.getByText("Both boxes need some text.").waitFor();
  await shot("drive-thru-empty");
  const shared = ["Band practice", "Load in through the side door.", "Bring your own cables.", "The neighbors have been warned."];
  await page.getByLabel("The older version").fill([...shared, "Practice starts at 6 PM.", "Marco brings the amp."].join("\n"));
  await page.getByLabel("The newer version").fill([...shared, "Practice starts at 7 PM.", "No drum solos after nine."].join("\n"));
  await shot("drive-thru-filled");
  await press("Marry them");
  await press("Start the ceremony");
  await press("On to the vows");
  await press("Any objections?");
  await page.getByText(RECORDING_NOTICE).waitFor();
  await shot("drive-thru-objection");
  await press(/Keep the newer/);
  await press("That settles it");
  await press("Pronounce them merged");
  await page.getByText("Just merged!").waitFor();
  await shot("drive-thru-married");
};

const WALKS: Record
```

Replace

```ts
{ core: [lobby, wedding, refusal, registry, owner] };
```

with

```ts
{ core: [lobby, wedding, refusal, registry, owner], "drive-thru": [driveThru] };
```

Replace

```ts
        await page.screenshot({ path: `${INTO}/${name}-${size}.png`, fullPage: true });
```

with

```ts
        // On a phone, the row with hold-to-speak sticks to the window. If it is over the answers, go to the bottom of the page, where it sits under them.
        const was = await page.evaluate(() => {
          const now = scrollY;
          const row = document.querySelector(".answer")?.getBoundingClientRect().top ?? Infinity;
          const answers = document.querySelector(".choices")?.getBoundingClientRect().bottom ?? 0;
          if (row < answers) scrollTo(0, document.documentElement.scrollHeight);
          return now;
        });
        await page.screenshot({ path: `${INTO}/${name}-${size}.png`, fullPage: true });
        await page.evaluate((y) => scrollTo(0, y), was);
```

- [ ] **Step 3: Take the pictures**

Run `npm run shots -- drive-thru`. It writes them to `docs/design/build/`.

- [ ] **Step 4: Look at them**

Open every picture just written, wide and narrow. Check that:

- the shapes are right: orange always has cut corners, purple always has wavy edges;
- no words are cut off, overlapping or outside their shape;
- the privacy notice sits beside “Marry them” in `drive-thru-desktop.png`, and just under it in `drive-thru-mobile.png`;
- in `drive-thru-objection-mobile.png`, all of “Keep both” shows, with the hold-to-speak row under it and covering nothing.

Change nothing yourself. If a picture is wrong, stop and report `BLOCKED` with its file name and what is wrong with it.

- [ ] **Step 5: Run to confirm it passes**

Run: `npm run shots -- drive-thru`
Expected: SHOTS: PASS

- [ ] **Step 6: Commit (kernel-performed — no agent runs this)**

The orchestrator re-runs the gate, checks that only the files listed above changed, and commits them with this message.
Message: `test(web): photograph the drive-thru`
