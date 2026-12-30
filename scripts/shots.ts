import { mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import type { Browser, Page } from "playwright-core";
import { RECORDING_NOTICE } from "../apps/web/src/data/notices.ts";
import { CHAPEL, inChrome, offPhone, OWNER, type Size, SIZES, tooLow, tooWide } from "./fits.ts";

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
  while (await page.locator(".answer").isVisible()) {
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

const WALKS: Record<string, Walk[]> = { core: [lobby, wedding, refusal, registry, owner], "drive-thru": [driveThru] };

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
        if (await page.locator(".speak-button").isVisible()) {
          for (const low of await (size === "desktop" ? tooLow(page) : offPhone(page))) problems.push(`${size}: ${name}: ${low}`);
        }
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
