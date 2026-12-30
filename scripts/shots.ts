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
