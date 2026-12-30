/** Renders every storyboard still, then tiles them into two contact sheets. */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { bundle } = require("@remotion/bundler");
const { getCompositions, renderStill } = require("@remotion/renderer");
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const browserExecutable = here("./node_modules/.remotion/chrome-headless-shell/win64/chrome-headless-shell-win64/chrome-headless-shell.exe");
const inputProps = require("./public/preview/frames.json");

rmSync(here("./out/stills"), { recursive: true, force: true });
mkdirSync(here("./out/stills"), { recursive: true });
const serveUrl = await bundle({ entryPoint: here("./src/index.ts"), publicDir: here("./public"), enableCaching: false });
const compositions = await getCompositions(serveUrl, { inputProps, browserExecutable });
const ids = compositions.map((c) => c.id).filter((id) => /^\d\d-/.test(id));
for (const id of ids) {
  const composition = compositions.find((c) => c.id === id);
  await renderStill({ composition, serveUrl, inputProps, browserExecutable, output: here(`./out/stills/${id}.png`) });
}
for (const [n, part] of [ids.slice(0, 8), ids.slice(8, 16)].entries()) {
  const inputs = part.flatMap((id) => ["-i", here(`./out/stills/${id}.png`)]);
  const tiles = part.map((_, i) => `[${i}]scale=960:540,pad=968:548:4:4:black[t${i}]`).join(";");
  const layout = part.map((_, i) => `${(i % 2) * 968}_${Math.floor(i / 2) * 548}`).join("|");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", `${tiles};${part.map((_, i) => `[t${i}]`).join("")}xstack=inputs=${part.length}:layout=${layout}`, "-frames:v", "1", here(`./out/storyboard-${n + 1}.png`)]);
}
console.log(ids.join(" "));
