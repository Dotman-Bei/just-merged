import { join } from "node:path";
import { Deepgram, VOICE_MODEL } from "@jm/shared/deepgram";
import { recordLines, writeLines } from "@jm/shared/dot";
import { need } from "@jm/shared/env";
import { Gateway } from "@jm/shared/gateway";
import { Gemini, type GeminiApi, paced } from "@jm/shared/gemini";
import { ScriptShelf } from "@jm/shared/scripts";
import { dotContext, lobby } from "./lobby.ts";

/**
 * The agent writes and records Dot's lobby lines. Run on the chapel Sprite, by hand, after a deploy:
 *   node rehearse.mjs                  every couple
 *   node rehearse.mjs potluck          another take of one couple
 *   node rehearse.mjs potluck vows     another take of one line
 */
const [only, slot] = process.argv.slice(2);
const writer = paced(new Gemini(new Gateway("gemini", need("GEMINI_GATEWAY")), need("GEMINI_MODEL"), need("GEMINI_API") as GeminiApi));
const voice = new Deepgram(new Gateway("deepgram", need("DEEPGRAM_GATEWAY")));
const shelf = new ScriptShelf(join(need("DATA_DIR"), "scripts"));
let fallbacks = 0;

for (const [id, couple] of lobby) {
  if (only && only !== id) continue;
  const written = await writeLines(dotContext(couple), writer, { takes: 3, timeoutMs: 60_000 });
  const lines = slot ? Object.fromEntries(Object.entries(written.lines).filter(([name]) => name === slot)) : written.lines;
  const audio = await recordLines(lines, voice);
  shelf.save(id, { ...written, lines }, audio, VOICE_MODEL, new Date());
  for (const [name, text] of Object.entries(lines)) {
    const notes = [written.stock.includes(name) ? "STOCK" : "", audio[name] ? "" : "NO AUDIO"].filter(Boolean);
    fallbacks += notes.length;
    console.log(`${id} / ${name}${notes.length > 0 ? ` [${notes.join(", ")}]` : ""}: ${text}`);
  }
}
console.log(`fallbacks: ${fallbacks}`);
process.exitCode = fallbacks === 0 ? 0 : 1;
