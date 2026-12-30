/**
 * A dry run of the whole ceremony: one screenshot per shot, for the storyboard. Nothing is filed,
 * because the filing request is blocked. The spoken answer is real, as in the take.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { boxShots, framing, LIVE, open, say, toTop } from "./browser.mjs";

const SCALE = 2.25;
const out = new URL("./public/preview/", import.meta.url);
mkdirSync(out, { recursive: true });
const folder = fileURLToPath(out);
const frames = {};
const [wav] = process.argv.slice(2); // says "seven thirty"

const { browser, page } = await open({ scale: SCALE, block: ["/api/file"] });
async function shot(id, selectors, options, image = id) {
  const framed = await framing(page, selectors, { scale: SCALE, ...options });
  if (image === id) await page.screenshot({ path: `${folder}/${id}.png` });
  frames[id] = { src: `preview/${image}.png`, ...framed };
}
const settle = () => page.waitForTimeout(900);
const button = (name) => page.getByRole("button", { name });

await page.goto(`${LIVE}/wedding/potluck`, { timeout: 120_000 });
await button("Start the ceremony").waitFor({ timeout: 120_000 });
await page.evaluate(() => document.fonts.ready);
await toTop(page, ".stage");
await settle();
await shot("door", [".stage-title", ".doors"], { alone: true });
await button("Start the ceremony").click();
await page.locator(".blood-number").waitFor();
await toTop(page, ".stage");
await settle();
await shot("blood", [".stage-step", ".dot-says", ".blood"], { margin: 0.86, alone: true });
await button("On to the vows").click();
await button("Any objections?").click();
await page.locator(".choices").waitFor();
await settle();
await shot("objection", [".dot-says", ".choices", ".stage-dot"], { alone: true });
await shot("older", [".choice-older"], { alone: true }, "objection");
await shot("newer", [".choice-newer"], { alone: true }, "objection");
await say(page, wav, async () => {
  await page.waitForTimeout(300);
  await shot("listening", [".speak-button", ".speak-words .big"], { alone: true });
});
await page.locator(".speak-words [role=status]").filter({ hasText: /Heard/ }).waitFor({ timeout: 90_000 });
await settle();
await shot("heard", [".speak-button", ".speak-words .big"], { alone: true });
await shot("kept", [".dot-says", ".choice-newer"], {}, "heard");
await button("Next objection").click();
await page.locator(".choice-newer").click();
await button("Next objection").click();
await page.locator(".choice-newer").click();
await button("That settles it").click();
await button("Pronounce them merged").click();
await page.locator(".just-merged").waitFor({ timeout: 90_000 });
await toTop(page, ".stage");
await settle();
await shot("married", [".dot-says", ".just-merged", ".just-merged .sticker", ".stage-dot"], { band: 60, margin: 0.9, alone: true });

// The registry, at phone width: each entry stacks into one column and fills the frame.
await page.setViewportSize({ width: 600, height: 800 });
await page.goto(`${LIVE}/registry`, { timeout: 120_000 });
await page.locator(".entry").first().waitFor({ timeout: 120_000 });
for (const [id, title] of [["agent", "Holiday shopping list"], ["owner", "Secret gift swap rules"]]) {
  const entry = `.entry:has-text("${title}")`;
  await page.locator(entry).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await settle();
  await shot(id, [entry], { band: 170, margin: 0.95, alone: true });
}

// Stand-in for scene 6: the document the owner's couple left in Box. The take shows its own.
const link = await page.evaluate(async () => (await (await fetch("/api/registry")).json()).list.finished[0].links.merged);
const box = await boxShots(browser, link, folder, { first: "Secret Gift Swap", second: "Stealing a gift is allowed" });
for (const [id, framed] of Object.entries(box)) frames[id] = { src: `preview/${id}.png`, ...framed };

writeFileSync(new URL("frames.json", out), JSON.stringify({ frames }, null, 2));
console.log(Object.entries(frames).map(([id, f]) => `${id} zoom ${(1920 / f.w).toFixed(2)}`).join(", "));
await browser.close();
