/**
 * The hidden browser that films the live chapel.
 *
 * Page files and Dot's recordings come from local copies, fetched once and checked against this repo,
 * because the route from this computer to Fly is very slow. Every other request goes to the live app.
 *
 * Needs LOCAL_COPIES (the folder of fetched files) and PLAYWRIGHT (the installed package).
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const LIVE = "https://chapel-caf67.sprites.app";
export const VIEW = { width: 1280, height: 720 };

const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", svg: "image/svg+xml", woff2: "font/woff2", mp3: "audio/mpeg" };
const PAGES = ["/", "/wedding/potluck", "/registry"];

const env = (name) => {
  if (!process.env[name]) throw new Error(`set ${name}`);
  return process.env[name];
};

function localFile(path) {
  if (PAGES.includes(path)) return "index.html";
  if (path === "/icon.svg" || path.startsWith("/assets/") || path.startsWith("/fonts/")) return path.slice(1);
  const audio = path.match(/^\/api\/couples\/potluck\/audio\/([\w-]+\.mp3)$/);
  return audio ? join("audio", audio[1]) : null;
}

/** A microphone that plays a given recording when told to. The app treats it as any other. */
function fakeMicrophone() {
  let mic = null;
  navigator.mediaDevices.getUserMedia = async () => {
    const context = new AudioContext();
    mic = { context, out: context.createMediaStreamDestination() };
    return mic.out.stream;
  };
  window.__say = async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const source = mic.context.createBufferSource();
    source.buffer = await mic.context.decodeAudioData(bytes.buffer);
    source.connect(mic.out);
    source.start();
    return source.buffer.duration;
  };
}

/** Copies whatever the page plays into a recorder, so the app's organ, bells and voice come out clean. */
function tapSound() {
  const connect = AudioNode.prototype.connect;
  const taps = new WeakMap();
  const chunks = [];
  let recorder = null;
  AudioNode.prototype.connect = function (target, ...rest) {
    const result = connect.call(this, target, ...rest);
    if (target instanceof AudioDestinationNode) {
      let tap = taps.get(this.context);
      if (!tap) {
        tap = this.context.createMediaStreamDestination();
        taps.set(this.context, tap);
        recorder = new MediaRecorder(tap.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 192_000 });
        recorder.ondataavailable = (event) => chunks.push(event.data);
        recorder.onstart = () => (window.__soundStarted = Date.now());
        recorder.start(250);
      }
      connect.call(this, tap);
    }
    return result;
  };
  window.__sound = async () => {
    await new Promise((done) => {
      recorder.onstop = done;
      recorder.stop();
    });
    const data = await new Promise((done) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result);
      reader.readAsDataURL(new Blob(chunks));
    });
    return { started: window.__soundStarted, base64: data.slice(data.indexOf(",") + 1) };
  };
}

/** scale: device pixels per page pixel. 1.5 gives 1920x1080 frames; more leaves room to zoom. */
export async function open({ scale, block = [] }) {
  const { chromium } = createRequire(import.meta.url)(env("PLAYWRIGHT"));
  const copies = env("LOCAL_COPIES");
  const browser = await chromium.launch({
    args: [`--force-device-scale-factor=${scale}`, "--autoplay-policy=no-user-gesture-required"],
  });
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: scale });
  await context.addInitScript(tapSound);
  await context.addInitScript(fakeMicrophone);
  await context.route(`${LIVE}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (block.includes(path)) return route.abort();
    const file = route.request().method() === "GET" ? localFile(path) : null;
    if (!file) return route.continue();
    return route.fulfill({ body: readFileSync(join(copies, file)), contentType: TYPES[file.split(".").pop()] });
  });
  return { browser, context, page: await context.newPage() };
}

/** Puts the top of an element at the top of the window. */
export const toTop = (page, selector) => page.locator(selector).first().evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));

/**
 * The words of the merged file as Box shows them, photographed alone: the page around them carries the
 * account's name, so it is never captured. Returns the two parts the video reads.
 */
export async function boxShots(browser, link, folder, { first, second }) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 3 });
  const page = await context.newPage();
  await page.goto(link, { timeout: 120_000 });
  const heading = page.getByText(first, { exact: true }).first();
  await heading.waitFor({ timeout: 120_000 });
  const left = (await heading.boundingBox()).x - 36;
  const shots = {};
  for (const [name, line, above] of [["box-top", heading, 40], ["box-bottom", page.getByText(second).first(), 220]]) {
    await line.waitFor({ timeout: 120_000 });
    await line.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const box = await line.boundingBox();
    // A 16:9 window that starts just left of the line, well below the header and clear of the side panel.
    const width = 600;
    const clip = { x: Math.max(0, left), y: Math.max(130, box.y - above), width, height: (width * 9) / 16 };
    await page.screenshot({ path: `${folder}/${name}.png`, clip });
    shots[name] = { x: 0, y: 0, w: width, vw: width, vh: clip.height };
  }
  await context.close();
  return shots;
}

/** Holds the speak button while the recording plays into the microphone, then lets go. */
export async function say(page, wav, during) {
  const button = page.locator(".speak-button");
  await button.hover();
  await page.mouse.down();
  await page.locator(".speak-live").waitFor();
  const started = Date.now();
  const seconds = await page.evaluate((data) => window.__say(data), readFileSync(wav).toString("base64"));
  await during?.();
  await page.waitForTimeout(Math.max(0, started + seconds * 1000 + 250 - Date.now()));
  await page.mouse.up();
  return { started, seconds };
}

/** The page draws a rule down both of its sides. A shot never shows past it. */
export function inside(shot, seen = { x: shot.x, y: shot.y, w: shot.w, h: (shot.w * 9) / 16 }) {
  const x = Math.max(seen.x, 4);
  return { ...shot, clip: { ...seen, x, w: Math.min(seen.x + seen.w, shot.vw - 4) - x } };
}

/**
 * The part of the page to fill the frame with: a 16:9 window, in page pixels, that holds every
 * matched element above the caption band. Never zooms past what stays sharp.
 */
export async function framing(page, selectors, { scale, band = 190, margin = 0.94, alone = false } = {}) {
  const boxes = [];
  for (const selector of selectors) {
    for (const element of await page.locator(selector).all()) {
      const box = await element.boundingBox();
      if (box) boxes.push(box);
    }
  }
  if (boxes.length === 0) throw new Error(`nothing to frame: ${selectors.join(", ")}`);
  const left = Math.min(...boxes.map((b) => b.x));
  const top = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  const room = 1080 - band;
  const zoom = Math.min((1920 * margin) / (right - left), (room * margin) / (bottom - top), 1.5 * scale);
  const round = (n) => Math.round(n * 10) / 10;
  const { width: vw, height: vh } = page.viewportSize();
  const shot = { x: round((left + right) / 2 - 960 / zoom), y: round((top + bottom) / 2 - room / 2 / zoom), w: round(1920 / zoom), vw, vh };
  return inside(shot, alone ? { x: left - 6, y: top - 6, w: right - left + 12, h: bottom - top + 12 } : undefined);
}
