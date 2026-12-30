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
/** Phones as people hold them: with the browser's bars showing, and without. */
const PHONES = { "short phone": { width: 390, height: 660 }, "tall phone": { width: 390, height: 844 } } as const;
const WINDOWS = { ...SIZES, ...PHONES };
type Window = keyof typeof WINDOWS;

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

/** The longest a visitor could make things on a phone: a pasted paragraph on each side, and six seconds of fast talking. */
const PASTED = GOSSIP.repeat(3);
const TALK = { heard: "well I think the first one is right but then again my cousin said the other one and she is never wrong about dinner so I really could not tell you", choice: null };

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
async function attend(browser: Browser, size: Window, url: string, length: number, ends: Map<string, number>, problems: string[]): Promise<void> {
  const context = await browser.newContext({ viewport: WINDOWS[size], reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const lines = length === 0 ? "stock lines" : `${length} characters`;
  const wrong = (what: string): number => problems.push(`${size}, ${new URL(url).pathname}, ${lines}: ${what}`);
  const longest = size in PHONES && length === MAX_LINE;
  const press = (name: string | RegExp): Promise<void> => page.getByRole("button", { name }).first().click();
  const look = async (when: string): Promise<void> => {
    const extra = await tooWide(page);
    if (extra > 0) wrong(`${when} scrolls sideways by ${extra}px`);
    if (!when.startsWith("objection")) return;
    if (size !== "desktop") return void (await outOfSight(page)).forEach((part) => wrong(`${when}: ${part}`));
    for (const low of await tooLow(page)) wrong(`${when}: ${low}`);
    for (const [part, end] of await bottoms(page)) ends.set(`${lines}: ${part}`, Math.max(end, ends.get(`${lines}: ${part}`) ?? 0));
  };
  await context.route(/\/api\/(couples|waiting)\/[^/]+$/, async (route) => {
    const response = await route.fetch();
    const view = (await response.json()) as CeremonyView;
    for (const [slot, line] of Object.entries(view.script.lines)) if (/^(objection|reply)-/.test(slot)) line.text = spoken(line.text, length);
    if (longest) for (const objection of view.objections) Object.assign(objection, { olderText: objection.olderText + PASTED, newerText: objection.newerText + PASTED });
    await route.fulfill({ response, json: view });
  });
  if (longest) await context.route("**/api/answer*", (route) => route.fulfill({ json: TALK }));
  try {
    await page.goto(url, { waitUntil: "networkidle" });
    await press("Start the ceremony");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await look("the blood test");
    const gap = await percentGap(page);
    if (length === 0 && gap < 2) wrong(`the % is ${gap}px from its number`);
    await press("On to the vows");
    await press("Any objections?");
    await page.locator(".speak-notice").waitFor();
    await look("objection 1, before the first press");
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
      const sizes = (Object.keys(WINDOWS) as Window[]).filter((size) => size in SIZES || length === 0 || length === MAX_LINE);
      await Promise.all(sizes.flatMap((size) => urls.map((url) => attend(browser, size, url, length, ends, problems))));
    }
  });
  for (const [part, end] of ends) console.log(`${part} ends at ${end}px`);
  for (const problem of problems) console.error(problem);
  console.log(problems.length === 0 ? "FITS: PASS" : `FITS: FAIL (${problems.length})`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
