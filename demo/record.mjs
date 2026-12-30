/**
 * One take of the ceremony on the live chapel: the picture, the page's own sound, and a timeline that
 * says what happened when and how to frame it.
 *
 *   node record.mjs rehearse <visitor.wav>   blocks the filing request, so nothing is filed
 *   node record.mjs take <visitor.wav>       the real thing: files one wedding in Box
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { boxShots, framing, LIVE, open, say, toTop } from "./browser.mjs";

const SCALE = 2.25;
const SIZE = { width: 1280 * SCALE, height: 720 * SCALE };
const [mode, wav] = process.argv.slice(2);
if (!["rehearse", "take"].includes(mode) || !wav) throw new Error("usage: node record.mjs rehearse|take <visitor.wav>");

const out = join(fileURLToPath(new URL("./public/", import.meta.url)), mode);
const frameDir = join(out, "frames");
rmSync(out, { recursive: true, force: true });
mkdirSync(frameDir, { recursive: true });

const { browser, page } = await open({ scale: SCALE, block: mode === "take" ? [] : ["/api/file"] });
const button = (name) => page.getByRole("button", { name });
const talking = page.locator(".stage-dot.dot-talking");
const shots = [];
const writes = [];
const timeline = { mode, marks: {}, frames: {}, checks: {} };
const save = () => writeFileSync(join(out, "timeline.json"), JSON.stringify(timeline, null, 2));
const mark = (name, at = Date.now()) => {
  timeline.marks[name] = at;
  save();
  console.log(name, ((at - timeline.marks.video) / 1000).toFixed(1));
};
const frame = async (name, selectors, options) => {
  timeline.frames[name] = await framing(page, selectors, { scale: SCALE, ...options });
  save();
};
const check = (name, passed, seen) => {
  timeline.checks[name] = { passed, seen };
  save();
  console.log(`check ${name}: ${passed ? "PASS" : "FAIL"} ${seen}`);
  if (!passed) throw new Error(`gate failed: ${name}`);
};
/** Waits for Dot to start and finish one line. */
async function line(name) {
  await talking.waitFor({ timeout: 60_000 });
  mark(`${name}.start`);
  await talking.waitFor({ state: "detached", timeout: 30_000 });
  mark(`${name}.end`);
}

await page.goto(`${LIVE}/wedding/potluck`, { timeout: 120_000 });
await button("Start the ceremony").waitFor({ timeout: 120_000 });
await page.evaluate(() => document.fonts.ready);
await toTop(page, ".stage");
await page.waitForTimeout(1500);

timeline.marks.video = Date.now();
await page.screencast.start({
  quality: 92,
  size: SIZE,
  onFrame: ({ data, timestamp }) => {
    const at = timestamp > 1e12 ? timestamp : Date.now();
    const file = `${String(shots.length).padStart(5, "0")}.jpg`;
    shots.push({ file, at });
    writes.push(writeFile(join(frameDir, file), data));
  },
});

await page.waitForTimeout(700);
await frame("door", [".stage-title", ".doors"], { alone: true });
mark("door");
await page.waitForTimeout(2800);
mark("click.start");
await button("Start the ceremony").click();
await page.locator(".blood-number").waitFor();
const started = line("blood");
await toTop(page, ".stage");
await page.waitForTimeout(700);
await frame("blood", [".stage-step", ".dot-says", ".blood"], { margin: 0.86, alone: true });
await started;
check("blood", (await page.locator(".blood-number").innerText()).includes("57"), await page.locator(".blood-number").innerText());

await button("On to the vows").click();
await page.waitForTimeout(600);
await button("Any objections?").click();
await page.locator(".choices").waitFor();
const asked = line("objection");
await page.waitForTimeout(700);
await frame("objection", [".dot-says", ".choices", ".stage-dot"], { alone: true });
await frame("older", [".choice-older"], { alone: true });
await frame("newer", [".choice-newer"], { alone: true });
await asked;
await page.waitForTimeout(500);
mark("hold");
const spoken = await say(page, wav, async () => {
  await page.waitForTimeout(150);
  await frame("listening", [".speak-button", ".speak-words .big"], { alone: true });
});
mark("say", spoken.started);
timeline.sayseconds = spoken.seconds;
mark("release");
const reply = line("reply");
await talking.waitFor({ timeout: 60_000 });
const status = await page.locator(".speak-words [role=status]").innerText();
check("heard", /seven thirty|7:30/i.test(status) && status.includes("Keeping the newer line"), status);
await frame("heard", [".speak-button", ".speak-words .big"], { alone: true });
await frame("kept", [".dot-says", ".choice-newer"]);
await reply;
await page.waitForTimeout(1200);

await button("Next objection").click();
await page.locator(".choice-newer").click();
await page.waitForTimeout(400);
await button("Next objection").click();
await page.locator(".choice-newer").click();
await page.waitForTimeout(400);
await button("That settles it").click();
await page.waitForTimeout(800);
mark("pronounce");
await button("Pronounce them merged").click();
await page.locator(".just-merged").waitFor({ timeout: 90_000 });
mark("married");
const pronounced = line("pronounced");
await page.waitForTimeout(1100);
await frame("married", [".dot-says", ".just-merged", ".just-merged .sticker", ".stage-dot"], { band: 60, margin: 0.9, alone: true });
await pronounced;
await page.waitForTimeout(800);

let merged = null;
if (mode === "take") {
  const done = page.locator(".filing-done");
  await done.waitFor({ timeout: 120_000 });
  await done.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(900);
  await frame("filed", [".filing-done"], { alone: true });
  check("filed", /No\. \d{4}/i.test(await done.innerText()), (await done.innerText()).replaceAll("\n", " "));
  merged = await done.getByRole("link", { name: "the merged file" }).getAttribute("href");
  mark("filed");
  await page.waitForTimeout(2500);
}

await page.screencast.stop();
mark("end");
const sound = await page.evaluate(() => window.__sound());
timeline.marks.sound = sound.started;
writeFileSync(join(out, "page.webm"), Buffer.from(sound.base64, "base64"));
await Promise.all(writes);

// The browser only sends a frame when the page changes, so each one is held until the next.
const list = shots.map((s, i) => `file 'frames/${s.file}'\nduration ${(((shots[i + 1]?.at ?? timeline.marks.end) - s.at) / 1000).toFixed(4)}`);
writeFileSync(join(out, "frames.txt"), `${list.join("\n")}\nfile 'frames/${shots.at(-1).file}'\n`);
timeline.marks.firstFrame = shots[0].at;
save();
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(out, "frames.txt"), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "16", "-preset", "medium", join(out, "video.mp4")]);

// Scene 6: the words of the document this take left in Box, and nothing around them.
if (merged) {
  // Saved first: if Box is slow, the pictures can be taken again without filing a second wedding.
  timeline.merged = merged;
  save();
  Object.assign(timeline.frames, await boxShots(browser, merged, out, { first: "Holiday Potluck", second: "nothing with nuts" }));
  save();
}
console.log(`${shots.length} frames`);
await browser.close();
