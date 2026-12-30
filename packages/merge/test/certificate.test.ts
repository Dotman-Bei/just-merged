import { describe, expect, it } from "vitest";
import { certificateLines } from "@jm/merge/certificate";
import { parseText, toText } from "@jm/merge/text";
import { marry } from "@jm/merge/wedding";

describe("the certificate", () => {
  const wedding = marry(
    {
      title: "Potluck list",
      names: { older: "FINAL.docx", newer: "FINAL (1).docx" },
      older: parseText("Potluck\nDinner at 6:00\nBring rolls\nNo nuts"),
      newer: parseText("Potluck\nDinner at 7:30\nBring the rolls\nLena brings pies"),
    },
    { 1: "newer" },
  );
  if (!wedding.ok) throw new Error(wedding.problem);
  const text = toText(certificateLines(wedding.certificate));

  it("prints every line of both files, including the losing one", () => {
    for (const line of ["Potluck", "Dinner at 6:00", "Dinner at 7:30", "Bring rolls", "Bring the rolls", "No nuts", "Lena brings pies"]) {
      expect(text).toContain(line);
    }
    expect(text).toContain("Kept newer line 2: Dinner at 7:30 | Turned down older line 2: Dinner at 6:00");
    expect(text).not.toContain("Filed");
  });

  it("adds the registry's stamp at the end, changing nothing else", () => {
    const stamped = toText(certificateLines(wedding.certificate, { number: "0012", filedAt: "Jan 4, 2027, 9:14 AM PST" }));
    expect(stamped).toBe(`${text}## Filed\nNo. 0012, filed Jan 4, 2027, 9:14 AM PST\n`);
  });
});
