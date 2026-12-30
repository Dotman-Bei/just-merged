import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { readDocx } from "@jm/merge/docx-read";
import { writeDocx } from "@jm/merge/docx-write";
import { parseText, toText } from "@jm/merge/text";

const LINES = parseText("# Potluck & friends\nDinner <at> 6:00\n- Dana's ham\n1. Rolls\n### Notes\nBye");

/** Rewrites the document part of a file we wrote, to plant something the reader must refuse. */
function plant(from: string, to: string, extra: Record<string, string> = {}): Uint8Array {
  const parts = unzipSync(writeDocx(LINES));
  const xml = strFromU8(parts["word/document.xml"] ?? new Uint8Array());
  if (!xml.includes(from)) throw new Error("nothing to replace");
  const added = Object.fromEntries(Object.entries(extra).map(([name, text]) => [name, strToU8(text)]));
  return zipSync({ ...parts, ...added, "word/document.xml": strToU8(xml.replace(from, to)) });
}

describe("Word files", () => {
  it("reads back exactly what it wrote", () => {
    expect(readDocx(writeDocx(LINES))).toEqual({ ok: true, lines: LINES });
  });

  it.each([
    ["a table", "<w:sectPr>", "<w:tbl/><w:sectPr>"],
    ["an image", "<w:t xml", "<w:drawing/><w:t xml"],
    ["tracked changes", "<w:r>", "<w:ins><w:r/></w:ins><w:r>"],
    ["a comment", "<w:r>", '<w:commentRangeStart w:id="1"/><w:r>'],
    ["a footnote", "<w:t xml", "<w:footnoteReference/><w:t xml"],
    ["a link", "<w:r>", "<w:hyperlink/><w:r>"],
    ["a field", "<w:t xml", "<w:fldChar/><w:t xml"],
  ])("refuses %s instead of dropping it", (what, from, to) => {
    expect(readDocx(plant(from, to))).toEqual({ ok: false, reason: `it holds ${what}` });
  });

  it("refuses a header that holds anything, and files that aren't Word files", () => {
    const withHeader = (inside: string) =>
      readDocx(
        plant("<w:sectPr>", "<w:sectPr>", {
          "word/header1.xml": `<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${inside}</w:hdr>`,
        }),
      );
    for (const inside of ["<w:p>Hi</w:p>", "<w:p><w:r><w:drawing/></w:r></w:p>", "<w:tbl/>"]) {
      expect(withHeader(inside)).toEqual({ ok: false, reason: "it holds a header or footer" });
    }
    expect(withHeader("<w:p/>").ok).toBe(true);
    expect(readDocx(strToU8("hello")).ok).toBe(false);
  });

  it("reads headings, lists and line breaks from files other programs wrote", () => {
    const bytes = plant(
      "<w:sectPr>",
      '<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Big</w:t><w:br/><w:t>day</w:t></w:r></w:p>' +
        '<w:p><w:pPr><w:pStyle w:val="ListParagraph"/></w:pPr><w:r><w:t>Soup</w:t></w:r></w:p><w:p/><w:sectPr>',
    );
    const result = readDocx(bytes);
    expect(result.ok && result.lines.slice(-2)).toEqual([
      { kind: "heading", level: 1, text: "Big day" },
      { kind: "item", level: 1, text: "Soup" },
    ]);
  });

  it("writes identical bytes in separate processes and time zones", () => {
    const script =
      'import { createHash } from "node:crypto";' +
      'import { writeDocx } from "@jm/merge/docx-write"; import { parseText } from "@jm/merge/text";' +
      `const lines = parseText(${JSON.stringify(toText(LINES))});` +
      'process.stdout.write(createHash("sha256").update(writeDocx(lines)).digest("hex"));';
    const hash = (TZ: string): string =>
      execFileSync(process.execPath, ["--no-warnings", "--input-type=module", "-e", script], {
        env: { ...process.env, TZ },
        encoding: "utf8",
      });
    const here = createHash("sha256").update(writeDocx(parseText(toText(LINES)))).digest("hex");
    expect([hash("UTC"), hash("America/Los_Angeles"), hash("Asia/Tokyo")]).toEqual([here, here, here]);
  });
});
