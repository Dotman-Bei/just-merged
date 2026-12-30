// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Answer, FileAnswer, FinishView } from "@jm/shared/api";
import type { CeremonyHost } from "../src/data/api.ts";
import { RECORDING_NOTICE } from "../src/data/notices.ts";
import type { ChapelSound } from "../src/data/sound.ts";
import { CeremonyStage } from "../src/ui/ceremony.tsx";
import { certificateOf, viewOf } from "./weddings.ts";

const finishOf = (id: string, answers: Answer[]): FinishView => ({
  certificate: certificateOf(id, Object.fromEntries(answers.map((a) => [a.objection, a.choice]))),
  downloads: { merged: "/files/merged.docx", certificate: "/files/certificate.docx" },
});
const filed: FileAnswer = { status: "filed", number: "0003", filedAt: "Jan 3", links: { merged: "https://box/m", certificate: "https://box/c" }, hashes: { merged: "", certificate: "" } };

const heardSound = {
  startOrgan: vi.fn(),
  stopOrgan: vi.fn(),
  ringBells: vi.fn(),
  say: vi.fn(async () => undefined),
  hush: vi.fn(),
  setMuted: vi.fn(),
} satisfies ChapelSound;

const open = (id: string, host: Partial<CeremonyHost> = {}) =>
  render(
    <CeremonyStage
      view={viewOf(id)}
      host={{ listen: async () => ({ heard: "", choice: null }), finish: async (answers) => finishOf(id, answers), file: async () => filed, ...host }}
      witness="You, the witness"
      exit={<a href="/">Back to the lobby</a>}
      sound={() => heardSound}
    />,
  );
const press = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getAllByRole("button", { name })[0] as HTMLElement));
const toObjections = async () => {
  await press("Start the ceremony");
  await press("On to the vows");
  await press("Any objections?");
};
const settleAll = async () => {
  for (let i = 0; i < 9 && screen.queryByRole("button", { name: "Pronounce them merged" }) === null; i += 1) {
    await press(/Keep the newer/);
    await press(/^Next objection|^That settles it/);
  }
};

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the ceremony", () => {
  it("walks a couple from the door to the stamp", async () => {
    open("potluck");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Potluck list");
    expect(heardSound.startOrgan).not.toHaveBeenCalled();
    await toObjections();
    expect(heardSound.startOrgan).toHaveBeenCalledTimes(1);
    expect(heardSound.stopOrgan).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Next objection" })).toHaveProperty("disabled", true);
    await settleAll();
    expect(screen.queryByText(/I now pronounce/)).toBeNull();
    await press("Pronounce them merged");
    expect(heardSound.ringBells).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Just merged");
    expect(screen.getByText("No. 0003")).toBeTruthy();
    expect(screen.getByRole("article", { name: "Certificate for Potluck list" }).textContent).toContain("Settled by: You, the witness");
    expect(screen.getByRole("link", { name: "Download the merged file" }).getAttribute("href")).toBe("/files/merged.docx");
  });

  it("shows the recording notice before the first press, and still takes taps without a microphone", async () => {
    vi.stubGlobal("MediaRecorder", undefined);
    open("potluck");
    await toObjections();
    expect(screen.getByText(RECORDING_NOTICE)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hold to speak" })).toHaveProperty("disabled", true);
    expect(screen.getByText(/No microphone, no problem/)).toBeTruthy();
    await press("Keep both");
    expect(screen.getByRole("button", { name: "Next objection" })).toHaveProperty("disabled", false);
  });

  it("keeps the wedding when filing fails, and files on the second try", async () => {
    const file = vi.fn<NonNullable<CeremonyHost["file"]>>().mockRejectedValueOnce(new Error("down")).mockResolvedValue(filed);
    open("potluck", { file });
    await toObjections();
    await settleAll();
    await press("Pronounce them merged");
    expect(screen.getByText("Married, but not on file yet")).toBeTruthy();
    expect(screen.queryByText("Filed", { selector: ".stamp-word" })).toBeNull();
    await press("Try filing again");
    await waitFor(() => expect(screen.getByText("Filed", { selector: ".stamp-word" })).toBeTruthy());
  });

  it("calls the wedding off without a certificate, a download or a stamp", async () => {
    const file = vi.fn(async () => filed);
    open("potluck", { finish: async () => null, file });
    await toObjections();
    await settleAll();
    await press("Pronounce them merged");
    expect(screen.getByText(/The wedding is off/)).toBeTruthy();
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.queryByRole("link", { name: /Download/ })).toBeNull();
    expect(file).not.toHaveBeenCalled();
    expect(heardSound.ringBells).not.toHaveBeenCalled();
  });

  it("refuses a file marrying its own copy, without the organ", async () => {
    open("mirror");
    await press("Start the ceremony");
    await press("And the verdict is");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("No wedding today");
    expect(screen.getByText(/Same file, two names|It already has every line|These aren't two versions/)).toBeTruthy();
    expect(heardSound.startOrgan).not.toHaveBeenCalled();
  });

  it("says nothing was filed when this ceremony doesn't file", async () => {
    open("potluck", { file: null });
    expect(screen.queryByText("Filed")).toBeNull();
    await toObjections();
    await settleAll();
    await press("Pronounce them merged");
    expect(screen.getByText(/Nothing here was kept or filed/)).toBeTruthy();
  });
});
