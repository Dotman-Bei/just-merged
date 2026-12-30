import { type Gateway, ServiceError } from "./gateway.ts";

export interface BoxItem {
  id: string;
  type: "file" | "folder" | "web_link";
  name: string;
  modifiedAt: string | null;
}

export interface Uploaded {
  id: string;
  /** True when a file with this name was already there. It is left as it was. */
  existed: boolean;
}

/** Everything the registry can do in Box. There is no delete, move, rename or share. */
export interface FileCabinet {
  list(folderId: string): Promise<BoxItem[]>;
  download(fileId: string): Promise<Uint8Array>;
  ensureFolder(parentId: string, name: string): Promise<string>;
  upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded>;
}

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PAGE = 1000;

interface Page {
  total_count: number;
  entries: { id: string; type: BoxItem["type"]; name: string; content_modified_at?: string | null }[];
}

export class Box implements FileCabinet {
  readonly #gateway: Gateway;

  constructor(gateway: Gateway) {
    this.#gateway = gateway;
  }

  async list(folderId: string): Promise<BoxItem[]> {
    const items: BoxItem[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const query = `fields=id,type,name,content_modified_at&limit=${PAGE}&offset=${offset}`;
      const response = await this.#gateway.ok(`2.0/folders/${folderId}/items?${query}`, {}, 20_000);
      const page = (await response.json()) as Page;
      for (const entry of page.entries) {
        items.push({ id: entry.id, type: entry.type, name: entry.name, modifiedAt: entry.content_modified_at ?? null });
      }
      if (page.entries.length === 0 || offset + PAGE >= page.total_count) return items;
    }
  }

  async download(fileId: string): Promise<Uint8Array> {
    const response = await this.#gateway.ok(`2.0/files/${fileId}/content`, {}, 30_000);
    return new Uint8Array(await response.arrayBuffer());
  }

  async ensureFolder(parentId: string, name: string): Promise<string> {
    const response = await this.#gateway.send(
      "2.0/folders",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, parent: { id: parentId } }),
      },
      20_000,
    );
    if (response.status === 409) return this.#find(parentId, name, "folder");
    if (!response.ok) throw new ServiceError("box", response.status);
    return ((await response.json()) as { id: string }).id;
  }

  async upload(parentId: string, name: string, bytes: Uint8Array, modifiedAt?: string): Promise<Uploaded> {
    const form = new FormData();
    // Box needs "attributes" before "file".
    form.append(
      "attributes",
      JSON.stringify({ name, parent: { id: parentId }, ...(modifiedAt ? { content_modified_at: modifiedAt } : {}) }),
    );
    form.append("file", new Blob([bytes as Uint8Array<ArrayBuffer>], { type: DOCX }), name);
    const response = await this.#gateway.send("upload/files/content", { method: "POST", body: form }, 30_000);
    if (response.status === 409) return { id: await this.#find(parentId, name, "file"), existed: true };
    if (!response.ok) throw new ServiceError("box", response.status);
    const id = ((await response.json()) as { entries?: { id: string }[] }).entries?.[0]?.id;
    if (!id) throw new ServiceError("box", response.status);
    return { id, existed: false };
  }

  /** After a 409. Box also answers 409 when the account is full, and then there is nothing to find. */
  async #find(parentId: string, name: string, type: BoxItem["type"]): Promise<string> {
    const found = (await this.list(parentId)).find((item) => item.type === type && item.name === name);
    if (!found) throw new ServiceError("box", 409);
    return found.id;
  }
}
