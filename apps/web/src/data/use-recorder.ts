import { useCallback, useEffect, useRef, useState } from "react";

export const MAX_RECORDING_MS = 6_000;

/** "blocked": no microphone, or permission refused. The page then offers tapping only. */
export type RecorderStatus = "ready" | "recording" | "blocked";

export interface Recorder {
  status: RecorderStatus;
  /** Call when the button goes down. */
  press(): void;
  /** Call when the button comes up, or the pointer or focus leaves it. */
  release(): void;
}

const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

/** Hold to record. Gives one clip per hold, stops after six seconds, and frees the microphone. */
export function useRecorder(onClip: (clip: Blob) => void): Recorder {
  const [status, setStatus] = useState<RecorderStatus>(() =>
    typeof MediaRecorder === "undefined" || !navigator.mediaDevices ? "blocked" : "ready",
  );
  const held = useRef(false);
  const turn = useRef(0);
  const onPage = useRef(true);
  const recorder = useRef<MediaRecorder | null>(null);
  const deliver = useRef(onClip);
  deliver.current = onClip;

  const release = useCallback(() => {
    held.current = false;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  const press = useCallback(() => {
    if (held.current || recorder.current) return;
    held.current = true;
    const mine = ++turn.current;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (stream) => {
        const free = (): void => stream.getTracks().forEach((track) => track.stop());
        // The permission question can outlast the press, or a second press can overtake this one.
        if (!held.current || mine !== turn.current) return free();
        const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
        const active = new MediaRecorder(stream, { audioBitsPerSecond: 32_000, ...(type ? { mimeType: type } : {}) });
        const parts: Blob[] = [];
        const timer = setTimeout(release, MAX_RECORDING_MS);
        active.ondataavailable = (event) => parts.push(event.data);
        active.onstop = () => {
          clearTimeout(timer);
          free();
          recorder.current = null;
          held.current = false;
          setStatus("ready");
          const clip = new Blob(parts, { type: active.mimeType });
          if (clip.size > 0 && onPage.current) deliver.current(clip);
        };
        recorder.current = active;
        active.start();
        setStatus("recording");
      },
      () => {
        held.current = false;
        setStatus("blocked");
      },
    );
  }, [release]);

  // Leaving the page stops the recording and sends nothing.
  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
      release();
    };
  }, [release]);
  return { status, press, release };
}
