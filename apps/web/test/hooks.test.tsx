// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { linesOf, LOBBY } from "@jm/content/couples";
import type { FileAnswer, FinishView } from "@jm/shared/api";
import { ceremonyFor, type CeremonyView } from "@jm/shared/ceremony";
import { stockScript } from "@jm/shared/dot";
import { type CeremonyHost, lobbyHost, ownerHost } from "../src/data/api.ts";
import { createSound } from "../src/data/sound.ts";
import { useCeremony } from "../src/data/use-ceremony.ts";
import { useLoad } from "../src/data/use-load.ts";
import { useRecorder } from "../src/data/use-recorder.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const cabin = LOBBY.find((c) => c.id === "cabin");
if (!cabin) throw new Error("no cabin");
const ceremony = ceremonyFor("cabin", { title: cabin.title, names: { older: cabin.olderName, newer: cabin.newerName }, ...linesOf(cabin) });
const view: CeremonyView = { ...ceremony, script: stockScript(ceremony) };
const finished = { certificate: { title: "Cabin trip" }, downloads: { merged: "m", certificate: "c" } } as unknown as FinishView;
const filed: FileAnswer = { status: "filed", number: "0001", filedAt: "now", links: { merged: "m", certificate: "c" }, hashes: { merged: "", certificate: "" } };
const clip = new Blob(["x"], { type: "audio/webm" });

describe("useCeremony", () => {
  const start = (host: CeremonyHost) => {
    const { result } = renderHook(() => useCeremony(view, host));
    act(() => result.current.next());
    act(() => result.current.next());
    return result;
  };

  it("hears an answer, pronounces, files, and can retry filing", async () => {
    const file = vi.fn<NonNullable<CeremonyHost["file"]>>().mockRejectedValueOnce(new Error("down")).mockResolvedValue(filed);
    const result = start({ listen: async () => ({ heard: "4417", choice: "newer" }), finish: async () => finished, file });
    await act(() => result.current.speak(clip));
    act(() => result.current.next());
    await act(() => result.current.pronounce());
    expect(result.current.state.finish).toBe(finished);
    expect(result.current.state.filing).toEqual({ status: "unavailable" });
    await act(() => result.current.retryFiling());
    expect(result.current.state.filing).toEqual(filed);
    expect(file).toHaveBeenLastCalledWith([{ objection: 1, choice: "newer" }]);
  });

  it("falls back to tapping when listening fails, and won't pronounce without every answer", async () => {
    const finish = vi.fn(async () => null);
    const result = start({ listen: () => Promise.reject(new Error("down")), finish, file: null });
    await act(() => result.current.speak(clip));
    expect(result.current.state.hearing).toEqual({ heard: null, choice: null });
    await act(() => result.current.pronounce());
    expect(finish).not.toHaveBeenCalled();
    act(() => result.current.choose(1, "both"));
    await act(() => result.current.pronounce());
    expect(result.current.state.finish).toBe("called-off");
  });
});

describe("hosts", () => {
  it("sends only the couple and the answers from the lobby", async () => {
    const fetch = vi.fn(async (_path: string, _init: RequestInit) => Response.json(filed));
    vi.stubGlobal("fetch", fetch);
    expect(await lobbyHost("cabin").file?.([{ objection: 1, choice: "newer" }])).toEqual(filed);
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/file");
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1].body))).toEqual({ coupleId: "cabin", choices: [{ objection: 1, choice: "newer" }] });
  });

  it("settles and files in one request on the owner page", async () => {
    const wedding = { certificate: { title: "Gift swap" }, links: { merged: "m", certificate: "c" }, number: "0007", filedAt: "now" };
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ status: "unavailable" }, { status: 503 })).mockResolvedValueOnce(Response.json({ status: "filed", wedding }));
    vi.stubGlobal("fetch", fetch);
    const host = ownerHost("d9");
    await expect(host.finish([])).rejects.toThrow("503");
    expect(await host.finish([])).toEqual({ certificate: wedding.certificate, downloads: wedding.links });
    expect(await host.file?.([])).toMatchObject({ status: "filed", number: "0007" });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("useLoad", () => {
  it("reports loading, failure and a successful reload", async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("down")).mockResolvedValue("here");
    const { result } = renderHook(() => useLoad(load));
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("failed"));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current).toMatchObject({ status: "ready", data: "here" }));
  });
});

describe("useRecorder", () => {
  class FakeRecorder {
    static isTypeSupported = (type: string): boolean => type.startsWith("audio/mp4");
    state = "inactive";
    mimeType: string;
    ondataavailable: (event: { data: Blob }) => void = () => undefined;
    onstop: () => void = () => undefined;
    constructor(_stream: unknown, options: { mimeType?: string }) {
      this.mimeType = options.mimeType ?? "";
    }
    start(): void {
      this.state = "recording";
    }
    stop(): void {
      this.state = "inactive";
      this.ondataavailable({ data: new Blob(["sound"]) });
      this.onstop();
    }
  }
  const microphone = (getUserMedia: () => Promise<unknown>) => {
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  };

  it("gives one clip per hold, stops at six seconds and frees the microphone", async () => {
    vi.useFakeTimers();
    const stop = vi.fn();
    microphone(async () => ({ getTracks: () => [{ stop }] }));
    const onClip = vi.fn();
    const { result } = renderHook(() => useRecorder(onClip));
    await act(async () => result.current.press());
    expect(result.current.status).toBe("recording");
    act(() => vi.advanceTimersByTime(6_000));
    expect(result.current.status).toBe("ready");
    act(() => result.current.release());
    expect(onClip).toHaveBeenCalledTimes(1);
    expect((onClip.mock.calls[0]?.[0] as Blob).type).toBe("audio/mp4");
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("records once and frees every stream when pressed twice quickly", async () => {
    const stop = vi.fn();
    const answers: ((stream: unknown) => void)[] = [];
    microphone(() => new Promise((resolve) => answers.push(resolve)));
    const onClip = vi.fn();
    const { result } = renderHook(() => useRecorder(onClip));
    act(() => result.current.press());
    act(() => result.current.release());
    act(() => result.current.press());
    await act(async () => answers.forEach((answer) => answer({ getTracks: () => [{ stop }] })));
    act(() => result.current.release());
    expect(answers).toHaveLength(2);
    expect(stop).toHaveBeenCalledTimes(2);
    expect(onClip).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when the visitor leaves while recording", async () => {
    const stop = vi.fn();
    microphone(async () => ({ getTracks: () => [{ stop }] }));
    const onClip = vi.fn();
    const { result, unmount } = renderHook(() => useRecorder(onClip));
    await act(async () => result.current.press());
    unmount();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(onClip).not.toHaveBeenCalled();
  });

  it("says so when the microphone is refused or missing", async () => {
    microphone(() => Promise.reject(new Error("denied")));
    const { result } = renderHook(() => useRecorder(() => undefined));
    await act(async () => result.current.press());
    expect(result.current.status).toBe("blocked");
    vi.stubGlobal("MediaRecorder", undefined);
    expect(renderHook(() => useRecorder(() => undefined)).result.current.status).toBe("blocked");
  });
});

describe("sound", () => {
  it("starts and stops the organ, rings bells, and never hangs on a voice that can't play", async () => {
    vi.useFakeTimers();
    const started = vi.fn();
    const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn() });
    const node = () => ({ gain: param(), frequency: param(), type: "", connect: (to: unknown) => to, disconnect: vi.fn(), start: started, stop: vi.fn() });
    const source = { buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: () => undefined };
    const context = {
      currentTime: 0,
      state: "running",
      destination: {},
      resume: async () => undefined,
      createGain: node,
      createOscillator: node,
      createBufferSource: () => source,
      decodeAudioData: async () => ({}),
    };
    const sound = createSound(context as unknown as AudioContext);
    sound.startOrgan();
    const first = started.mock.calls.length;
    expect(first).toBeGreaterThan(10);
    vi.advanceTimersByTime(8_000);
    expect(started.mock.calls.length).toBe(first * 2);
    sound.stopOrgan();
    vi.advanceTimersByTime(20_000);
    expect(started.mock.calls.length).toBe(first * 2);
    sound.ringBells();
    expect(started.mock.calls.length).toBeGreaterThan(first * 2);
    vi.useRealTimers();
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    await expect(sound.say("x.mp3")).resolves.toBeUndefined();
    vi.stubGlobal("fetch", async () => new Response(new Uint8Array([1])));
    const line = sound.say("x.mp3");
    await waitFor(() => expect(source.start).toHaveBeenCalledTimes(1));
    sound.hush();
    await expect(line).resolves.toBeUndefined();
    expect(source.stop).toHaveBeenCalledTimes(1);
    context.state = "suspended";
    await expect(sound.say("x.mp3")).resolves.toBeUndefined();
    expect(source.start).toHaveBeenCalledTimes(1);
  });
});
