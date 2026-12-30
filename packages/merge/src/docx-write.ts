import { strToU8, zipSync } from "fflate";
import type { DocLine } from "./types.ts";

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml";

const escapeXml = (text: string): string =>
  text
    // Characters XML 1.0 does not allow.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const HEADING_SIZES = [36, 30, 26, 24, 22, 22];

const styles =
  `${HEAD}<w:styles ${W}><w:style w:type="paragraph" w:default="1" w:styleId="Normal">` +
  '<w:name w:val="Normal"/><w:pPr><w:spacing w:after="120"/></w:pPr><w:rPr>' +
  '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:style>' +
  HEADING_SIZES.map(
    (size, i) =>
      `<w:style w:type="paragraph" w:styleId="Heading${i + 1}"><w:name w:val="heading ${i + 1}"/>` +
      '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/>' +
      `<w:outlineLvl w:val="${i}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${size}"/></w:rPr></w:style>`,
  ).join("") +
  "</w:styles>";

const numbering =
  `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="0">` +
  Array.from(
    { length: 9 },
    (_, i) =>
      `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/>` +
      `<w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr></w:lvl>`,
  ).join("") +
  '</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>';

const contentTypes =
  `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  `<Override PartName="/word/document.xml" ContentType="${TYPE}.document.main+xml"/>` +
  `<Override PartName="/word/styles.xml" ContentType="${TYPE}.styles+xml"/>` +
  `<Override PartName="/word/numbering.xml" ContentType="${TYPE}.numbering+xml"/></Types>`;

const relationships = (entries: [string, string][]): string =>
  `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  entries
    .map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${RELS}/${type}" Target="${target}"/>`)
    .join("") +
  "</Relationships>";

function paragraph(line: DocLine): string {
  const style =
    line.kind === "heading"
      ? `<w:pPr><w:pStyle w:val="Heading${Math.min(6, Math.max(1, line.level))}"/></w:pPr>`
      : line.kind === "item"
        ? `<w:pPr><w:numPr><w:ilvl w:val="${Math.min(8, Math.max(0, line.level - 1))}"/><w:numId w:val="1"/></w:numPr></w:pPr>`
        : "";
  return `<w:p>${style}<w:r><w:t xml:space="preserve">${escapeXml(line.text)}</w:t></w:r></w:p>`;
}

/** The same lines always give the same bytes, on any machine and in any time zone. */
export function writeDocx(lines: readonly DocLine[]): Uint8Array {
  const document =
    `${HEAD}<w:document ${W}><w:body>${lines.map(paragraph).join("")}` +
    '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" ' +
    'w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>' +
    "</w:body></w:document>";
  // Zip entries store local wall-clock time, so build the date from local parts, not from UTC.
  const mtime = new Date(2027, 0, 1, 0, 0, 0);
  return zipSync(
    {
      "[Content_Types].xml": strToU8(contentTypes),
      "_rels/.rels": strToU8(relationships([["officeDocument", "word/document.xml"]])),
      "word/document.xml": strToU8(document),
      "word/_rels/document.xml.rels": strToU8(
        relationships([
          ["styles", "styles.xml"],
          ["numbering", "numbering.xml"],
        ]),
      ),
      "word/styles.xml": strToU8(styles),
      "word/numbering.xml": strToU8(numbering),
    },
    { level: 6, mtime },
  );
}
