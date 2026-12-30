import type { BoxItem, FileCabinet, Uploaded } from "@jm/shared/box";

interface Stored extends BoxItem {
  parent: string;
  bytes: Uint8Array | null;
}

/** Box, in memory. It can be told to fail on a given upload. */
export class FakeCabinet implements FileCabinet {
  readonly items: Stored[] = [];
  uploads = 0;
  failOnUpload: number | null = null;
  down = false;

  #check(): void {
    if (this.down) throw new Error("box failed");
  }

  async list(folderId: string): Promise<BoxItem[]> {
    this.#check();
    return this.items.filter((i) => i.parent === folderId).map(({ id, type, name, modifiedAt }) => ({ id, type, name, modifiedAt }));
  }

  async download(fileId: string): Promise<Uint8Array> {
    this.#check();
    const bytes = this.items.find((i) => i.id === fileId)?.bytes;
    if (!bytes) throw new Error("box failed with 404");
    return bytes;
  }

  async ensureFolder(parentId: string, name: string): Promise<string> {
    this.#check();
    const found = this.items.find((i) => i.parent === parentId && i.name === name);
    if (found) return found.id;
    const id = `d${this.items.length + 1}`;
    this.items.push({ id, type: "folder", name, modifiedAt: null, parent: parentId, bytes: null });
    return id;
  }

  async upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded> {
    this.#check();
    this.uploads += 1;
    if (this.uploads === this.failOnUpload) throw new Error("box failed");
    const found = this.items.find((i) => i.parent === parentId && i.name === name);
    if (found) return { id: found.id, existed: true };
    const id = `f${this.items.length + 1}`;
    this.items.push({ id, type: "file", name, modifiedAt: modifiedAt ?? null, parent: parentId, bytes });
    return { id, existed: false };
  }

  /** The names in a folder, found by path from the root "0". */
  names(...path: string[]): string[] {
    let parent = "0";
    for (const name of path) parent = this.items.find((i) => i.parent === parent && i.name === name)?.id ?? "none";
    return this.items.filter((i) => i.parent === parent).map((i) => i.name);
  }
}
