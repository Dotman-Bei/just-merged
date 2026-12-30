import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

/** Windows can hold a file for a moment after a write, for a virus scan. Linux never refuses this. */
function replace(from: string, to: string): void {
  for (let tries = 0; ; tries += 1) {
    try {
      return renameSync(from, to);
    } catch (error) {
      const { code } = error as NodeJS.ErrnoException;
      if (tries === 20 || (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES")) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
}

/**
 * One JSON file, written whole. A Sprite can lose its memory at any time but keeps its disk, so every
 * change is on disk before the caller goes on. A write is a new file plus a rename, never a half file.
 */
export class DiskStore<T> {
  readonly #path: string;
  readonly #empty: () => T;

  constructor(path: string, empty: () => T) {
    this.#path = path;
    this.#empty = empty;
  }

  read(): T {
    let raw: string;
    try {
      raw = readFileSync(this.#path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return this.#empty();
      throw error;
    }
    return JSON.parse(raw) as T;
  }

  write(value: T): void {
    mkdirSync(dirname(this.#path), { recursive: true });
    const next = `${this.#path}.next`;
    writeFileSync(next, JSON.stringify(value, null, 2), { flush: true });
    replace(next, this.#path);
  }

  update<R>(change: (value: T) => R): R {
    const value = this.read();
    const result = change(value);
    this.write(value);
    return result;
  }
}
