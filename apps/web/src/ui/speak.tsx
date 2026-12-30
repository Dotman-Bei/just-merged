import { type KeyboardEvent, type PointerEvent, useState } from "react";
import type { CeremonyState } from "../data/ceremony.ts";
import { RECORDING_NOTICE } from "../data/notices.ts";
import { useRecorder } from "../data/use-recorder.ts";
import { Burst } from "./art.tsx";

function statusOf(hearing: CeremonyState["hearing"], blocked: boolean, recording: boolean): string {
  if (blocked) return "No microphone, no problem. Tap the line you want.";
  if (recording) return "Go on, honey. Let go when you've said it.";
  if (hearing === "working") return "Working out what you said.";
  if (hearing === "idle") return "Hold it, say your answer, let go. “Both” counts.";
  if (hearing.heard === null) return "Dot can't hear anyone right now. Tap the line you want.";
  if (hearing.heard === "") return "Not a peep. Try again, or tap the line you want.";
  if (!hearing.choice) return `Heard “${hearing.heard}”. That doesn't settle it. Try again, or tap a line.`;
  return `Heard “${hearing.heard}”. Keeping ${hearing.choice === "both" ? "both lines" : `the ${hearing.choice} line`}.`;
}

/** The big starburst: hold it to speak, by finger, mouse, Space or Enter. Its notice is always beside it. */
export function HoldToSpeak({ hearing, onHold, onClip }: { hearing: CeremonyState["hearing"]; onHold: () => void; onClip: (clip: Blob) => void }) {
  const recorder = useRecorder(onClip);
  const [down, setDown] = useState(false);
  const blocked = recorder.status === "blocked";
  const recording = recorder.status === "recording";
  const press = (): void => {
    onHold();
    setDown(true);
    recorder.press();
  };
  const release = (): void => {
    setDown(false);
    recorder.release();
  };
  const isKey = (event: KeyboardEvent): boolean => event.key === " " || event.key === "Enter";
  return (
    <div className="speak">
      <button
        type="button"
        className={`speak-button ${down ? "speak-down" : ""} ${recording ? "speak-live" : ""}`}
        disabled={blocked || hearing === "working"}
        aria-describedby="speak-notice"
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(event) => {
          if (!isKey(event)) return;
          event.preventDefault();
          if (!event.repeat) press();
        }}
        onKeyUp={(event) => isKey(event) && release()}
        onBlur={release}
        onContextMenu={(event) => event.preventDefault()}
      >
        <Burst />
        <span>{recording ? "Listening" : "Hold to speak"}</span>
      </button>
      <div className="speak-words">
        <p className="big" role="status">
          {statusOf(hearing, blocked, recording)}
        </p>
        <p id="speak-notice" className="speak-notice">
          {RECORDING_NOTICE}
        </p>
      </div>
    </div>
  );
}
