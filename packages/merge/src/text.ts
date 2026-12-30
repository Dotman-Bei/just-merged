import type { DocLine } from "./types.ts";

export const tidy = (text: string): string => text.replace(/\s+/gu, " ").trim();

/** Pasted text: "#" starts a heading, "-", "*", "•" or "1." a list item, the rest are paragraphs. */
export function parseText(input: string): DocLine[] {
  const lines: DocLine[] = [];
  for (const raw of input.split(/\r\n|\r|\n/u)) {
    const text = tidy(raw);
    if (text === "") continue;
    const heading = /^(#{1,6}) (.+)$/u.exec(text);
    const item = /^(?:[-*•]|\d{1,3}[.)]) (.+)$/u.exec(text);
    if (heading?.[1] && heading[2]) {
      lines.push({ kind: "heading", level: heading[1].length, text: heading[2] });
    } else if (item?.[1]) {
      lines.push({ kind: "item", level: 1, text: item[1] });
    } else {
      lines.push({ kind: "paragraph", level: 0, text });
    }
  }
  return lines;
}

export function toText(lines: readonly DocLine[]): string {
  const out = lines.map((line) => {
    if (line.kind === "heading") return `${"#".repeat(line.level)} ${line.text}`;
    if (line.kind === "item") return `${"  ".repeat(line.level - 1)}- ${line.text}`;
    return line.text;
  });
  return `${out.join("\n")}\n`;
}
