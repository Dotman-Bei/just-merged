import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { DotScript } from "./ceremony.ts";
import { DiskStore } from "./disk.ts";

interface Saved {
  model: string;
  voice: string;
  writtenAt: string;
  lines: Record<string, { text: string; stock: boolean; audio: boolean }>;
}

const NAME = /^[a-z0-9-]{1,60}$/i;

/** Dot's written and recorded lines, one folder per couple: script.json plus an MP3 per line. */
export class ScriptShelf {
  readonly #dir: string;

  constructor(dir: string) {
    this.#dir = dir;
  }

  #store(id: string): DiskStore<Saved | null> {
    if (!NAME.test(id)) throw new Error("bad script name");
    return new DiskStore<Saved | null>(join(this.#dir, id, "script.json"), () => null);
  }

  save(
    id: string,
    written: { lines: Record<string, string>; stock: readonly string[]; model: string },
    audio: Record<string, Uint8Array | null>,
    voice: string,
    now: Date,
  ): void {
    const store = this.#store(id);
    mkdirSync(join(this.#dir, id), { recursive: true });
    const saved: Saved = store.read() ?? { model: written.model, voice, writtenAt: "", lines: {} };
    for (const [slot, text] of Object.entries(written.lines)) {
      if (!NAME.test(slot)) throw new Error("bad line name");
      const bytes = audio[slot] ?? null;
      if (bytes) writeFileSync(join(this.#dir, id, `${slot}.mp3`), bytes);
      saved.lines[slot] = { text, stock: written.stock.includes(slot), audio: bytes !== null };
    }
    store.write({ ...saved, model: written.model, voice, writtenAt: now.toISOString() });
  }

  /** Null when nothing is saved for this couple. */
  load(id: string, source: DotScript["source"], audioUrl: (slot: string) => string): DotScript | null {
    const saved = this.#store(id).read();
    if (!saved) return null;
    return {
      source,
      lines: Object.fromEntries(
        Object.entries(saved.lines).map(([slot, line]) => [slot, { text: line.text, audio: line.audio ? audioUrl(slot) : null }]),
      ),
    };
  }

  audio(id: string, slot: string): Uint8Array<ArrayBuffer> | null {
    if (!NAME.test(id) || !NAME.test(slot)) return null;
    try {
      return new Uint8Array(readFileSync(join(this.#dir, id, `${slot}.mp3`)));
    } catch {
      return null;
    }
  }
}
