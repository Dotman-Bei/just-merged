import { describe, expect, it } from "vitest";
import { DRIVE_THRU_NOTICE } from "../src/data/notices.ts";

describe("the drive-thru notice", () => {
  it("names both services that get the text, and promises only for this app", () => {
    expect(DRIVE_THRU_NOTICE).toContain("Google's Gemini on its free tier, and Google may use it to improve its products.");
    expect(DRIVE_THRU_NOTICE).toContain("Parts of it can also go to Deepgram, the voice service.");
    expect(DRIVE_THRU_NOTICE).toContain("We don't keep any of it ourselves.");
    expect(DRIVE_THRU_NOTICE).toContain("Please don't paste anything private.");
  });
});
