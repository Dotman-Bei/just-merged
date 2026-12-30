import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { strFromU8, unzipSync } from "fflate";
import { tidy } from "./text.ts";
import type { DocLine } from "./types.ts";

export type DocxResult = { ok: true; lines: DocLine[] } | { ok: false; reason: string };

const MAX_BYTES = 5 * 1024 * 1024;

/** Thrown for anything the chapel would otherwise have to drop. */
class Refused extends Error {}

const WHAT: Record<string, string> = {
  tbl: "a table",
  drawing: "an image",
  pict: "an image",
  object: "an embedded object",
  AlternateContent: "a drawing or text box",
  ins: "tracked changes",
  del: "tracked changes",
  moveFrom: "tracked changes",
  moveTo: "tracked changes",
  commentRangeStart: "a comment",
  commentReference: "a comment",
  footnoteReference: "a footnote",
  endnoteReference: "an endnote",
  hyperlink: "a link",
  fldSimple: "a field",
  fldChar: "a field",
  instrText: "a field",
  sdt: "a form control",
};

const SKIP_IN_PARAGRAPH = new Set(["pPr", "proofErr", "bookmarkStart", "bookmarkEnd"]);
const SKIP_IN_RUN = new Set(["rPr", "lastRenderedPageBreak", "softHyphen"]);

const refuse = (name: string): never => {
  throw new Refused(`it holds ${WHAT[name] ?? `something this chapel can't read (${name})`}`);
};

function children(node: Node): Element[] {
  const out: Element[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === 1) out.push(child as Element);
  }
  return out;
}

const child = (element: Element | undefined, name: string): Element | undefined =>
  element ? children(element).find((c) => c.localName === name) : undefined;

const value = (element: Element | undefined): string => element?.getAttribute("w:val") ?? "";

function runText(run: Element): string {
  let text = "";
  for (const part of children(run)) {
    const name = part.localName ?? "";
    if (name === "t") text += part.textContent ?? "";
    else if (name === "tab" || name === "br" || name === "cr") text += " ";
    else if (name === "noBreakHyphen") text += "-";
    else if (!SKIP_IN_RUN.has(name)) refuse(name);
  }
  return text;
}

function readParagraph(paragraph: Element): DocLine | null {
  let text = "";
  for (const part of children(paragraph)) {
    const name = part.localName ?? "";
    if (name === "r") text += runText(part);
    else if (!SKIP_IN_PARAGRAPH.has(name)) refuse(name);
  }
  text = tidy(text);
  if (text === "") return null;
  const properties = child(paragraph, "pPr");
  const style = value(child(properties, "pStyle"));
  const heading = /^heading ?([1-6])$/i.exec(style);
  if (heading?.[1]) return { kind: "heading", level: Number(heading[1]), text };
  if (/^title$/i.test(style)) return { kind: "heading", level: 1, text };
  if (/^subtitle$/i.test(style)) return { kind: "heading", level: 2, text };
  const numbering = child(properties, "numPr");
  if (numbering && value(child(numbering, "numId")) !== "0") {
    return { kind: "item", level: Number(value(child(numbering, "ilvl")) || "0") + 1, text };
  }
  if (/^list/i.test(style)) return { kind: "item", level: 1, text };
  return { kind: "paragraph", level: 0, text };
}

const parse = (bytes: Uint8Array): Element => {
  const root = new DOMParser().parseFromString(strFromU8(bytes), "text/xml").documentElement;
  if (!root) throw new Error("empty part");
  return root;
};

/** Reads headings, paragraphs and list items. Refuses the file if it holds anything else. */
export function readDocx(bytes: Uint8Array): DocxResult {
  if (bytes.length > MAX_BYTES) return { ok: false, reason: "it is larger than 5 MB" };
  try {
    const parts = unzipSync(bytes, { filter: (f) => /^word\/(document|header\d*|footer\d*)\.xml$/.test(f.name) });
    const main = parts["word/document.xml"];
    if (!main) return { ok: false, reason: "it isn't a Word file" };
    for (const [name, part] of Object.entries(parts)) {
      if (name === "word/document.xml") continue;
      const root = parse(part);
      const objects = ["w:tbl", "w:drawing", "w:pict", "w:object"].some((tag) => root.getElementsByTagName(tag).length > 0);
      if (objects || tidy(root.textContent ?? "") !== "") return { ok: false, reason: "it holds a header or footer" };
    }
    const body = child(parse(main), "body");
    if (!body) return { ok: false, reason: "it isn't a Word file" };
    const lines: DocLine[] = [];
    for (const block of children(body)) {
      const name = block.localName ?? "";
      if (name === "p") {
        const line = readParagraph(block);
        if (line) lines.push(line);
      } else if (name !== "sectPr" && name !== "bookmarkStart" && name !== "bookmarkEnd") {
        refuse(name);
      }
    }
    return { ok: true, lines };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, reason: error.message };
    return { ok: false, reason: "it isn't a Word file, or it is damaged" };
  }
}
