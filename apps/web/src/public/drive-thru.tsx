import { type FormEvent, useEffect, useMemo, useState } from "react";
import type { CeremonyView, DotScript } from "@jm/shared/ceremony";
import { type Boxes, driveThruHost, getLines, MAX_CHARACTERS, MAX_LINES, openWindow, PROBLEMS } from "../data/drive-thru.ts";
import { DRIVE_THRU_NOTICE } from "../data/notices.ts";
import { Dot } from "../ui/art.tsx";
import { CeremonyStage } from "../ui/ceremony.tsx";
import { Notice, Plate, useTitle, WAVY } from "../ui/parts.tsx";

type Window = "open" | "checking" | "failed" | keyof typeof PROBLEMS;

const SIDES = [
  { side: "older", shape: "cut", label: "The older version", hint: "Paste the first one here" },
  { side: "newer", shape: "wavy", label: "The newer version", hint: "Paste the one you changed later" },
] as const;

const lineCount = (text: string): number => text.split(/\r\n|\r|\n/u).filter((line) => line.trim() !== "").length;
const tooLong = (text: string): boolean => text.length > MAX_CHARACTERS || lineCount(text) > MAX_LINES;

/** The same ceremony for pasted text. Dot opens on stock lines, and her own replace them if they come in time. */
function Married({ view, boxes, leave }: { view: CeremonyView; boxes: Boxes; leave: () => void }) {
  const host = useMemo(() => driveThruHost(boxes), [boxes]);
  const [script, setScript] = useState<DotScript | null>(null);
  useEffect(() => {
    let here = true;
    // Without her own lines the ceremony simply stays on the stock ones.
    getLines(boxes).then(
      (lines) => here && setScript(lines),
      () => undefined,
    );
    return () => {
      here = false;
    };
  }, [boxes]);
  return (
    <CeremonyStage
      view={view}
      host={host}
      script={script}
      witness="You, the witness"
      exit={
        <button type="button" className={`${WAVY} wavy-plain`} onClick={leave}>
          Back to the window
        </button>
      }
    />
  );
}

export function DriveThruPage() {
  useTitle("Drive-thru");
  const [boxes, setBoxes] = useState<Boxes>({ older: "", newer: "" });
  const [status, setStatus] = useState<Window>("open");
  const [view, setView] = useState<CeremonyView | null>(null);

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (lineCount(boxes.older) === 0 || lineCount(boxes.newer) === 0) return setStatus("empty");
    // Checked here too, because the server can't explain a very large paste. It only says it is unavailable.
    if (tooLong(boxes.older) || tooLong(boxes.newer)) return setStatus("too_long");
    setStatus("checking");
    try {
      const opening = await openWindow(boxes);
      if (opening.status === "problem") return setStatus(opening.problem);
      setStatus("open");
      setView(opening.view);
      window.scrollTo(0, 0);
    } catch {
      setStatus("failed");
    }
  };

  if (view) return <Married view={view} boxes={boxes} leave={() => setView(null)} />;
  const problem = status === "failed" ? "The window is stuck. Your text is still here. Try again." : status === "open" || status === "checking" ? null : PROBLEMS[status];
  return (
    <section className="band window">
      <Dot className="window-dot" />
      <h1>The drive-thru</h1>
      <p className="big">Paste two versions of the same thing. Stay in the car.</p>
      <form onSubmit={(event) => void submit(event)}>
        <div className="window-boxes">
          {SIDES.map(({ side, shape, label, hint }) => {
            const over = tooLong(boxes[side]);
            return (
              <label key={side} className="window-box">
                <Plate shape={shape} tone={side}>
                  {label}
                </Plate>
                <textarea
                  rows={10}
                  spellCheck={false}
                  placeholder={hint}
                  value={boxes[side]}
                  aria-invalid={over}
                  onChange={(event) => {
                    setBoxes({ ...boxes, [side]: event.target.value });
                    setStatus("open");
                  }}
                />
                <span className={`mono ${over ? "window-over" : ""}`}>
                  {boxes[side].length.toLocaleString("en-US")} of {MAX_CHARACTERS.toLocaleString("en-US")} characters, {lineCount(boxes[side])} of {MAX_LINES} lines
                </span>
              </label>
            );
          })}
        </div>
        <div role="alert">{problem && <Notice tone="bad">{problem}</Notice>}</div>
        <div className="window-send">
          <button type="submit" className={WAVY} disabled={status === "checking"}>
            {status === "checking" ? "Checking their papers" : "Marry them"}
          </button>
          <p>{DRIVE_THRU_NOTICE}</p>
        </div>
      </form>
    </section>
  );
}
