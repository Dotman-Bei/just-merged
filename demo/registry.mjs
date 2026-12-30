/**
 * Scene 7: the two weddings in the live registry, as still pictures (the page doesn't move).
 * Phone width, so each entry stacks into one column and fills the frame.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { framing, LIVE, open } from "./browser.mjs";

const folder = fileURLToPath(new URL("./public/take/", import.meta.url));
const { browser, page } = await open({ scale: 3 });
await page.setViewportSize({ width: 600, height: 800 });
await page.goto(`${LIVE}/registry`, { timeout: 120_000 });
await page.locator(".entry").first().waitFor({ timeout: 120_000 });
await page.evaluate(() => document.fonts.ready);
const frames = {};
for (const [id, title] of [["agent", "Holiday shopping list"], ["owner", "Secret gift swap rules"]]) {
  const entry = `.entry:has-text("${title}")`;
  await page.locator(entry).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${folder}/${id}.png` });
  frames[id] = await framing(page, [entry], { scale: 2.25, band: 170, margin: 0.95, alone: true });
  console.log(id, (await page.locator(entry).innerText()).replaceAll("\n", " ").slice(0, 160));
}
writeFileSync(`${folder}/registry.json`, JSON.stringify(frames, null, 2));
await browser.close();
