import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Choice, Objection } from "@jm/merge/types";
import type { FileAnswer, FinishView } from "@jm/shared/api";
import type { CeremonyView, DotScript } from "@jm/shared/ceremony";
import type { CeremonyHost } from "../data/api.ts";
import { currentObjection, lineFor, staged, tapList, unanswered } from "../data/ceremony.ts";
import { RECORDED_LABEL } from "../data/notices.ts";
import { type ChapelSound, createSound } from "../data/sound.ts";
import { type CeremonyControls, useCeremony } from "../data/use-ceremony.ts";
import { Couple, Dot, Sticker } from "./art.tsx";
import { CertificateSheet, FiledStamp } from "./certificate.tsx";
import { count, FileLabel, Notice, Plate, WAVY } from "./parts.tsx";
import { HoldToSpeak } from "./speak.tsx";

export interface CeremonyProps {
  view: CeremonyView;
  host: CeremonyHost;
  /** Who the certificate says settled it. */
  witness: string;
  /** Where "leave" goes. */
  exit: ReactNode;
  /** Small print under the couple, such as the notice that they are made up. */
  smallPrint?: string;
  /** Dot's own lines, when they arrive after the ceremony has opened. */
  script?: DotScript | null;
  sound?: () => ChapelSound;
}

const openSound = (make: () => ChapelSound): ChapelSound | null => {
  try {
    return make();
  } catch {
    return null;
  }
};

/** The line with the words that the other line doesn't have marked. */
function Marked({ text, other }: { text: string; other: string }) {
  const bare = (word: string): string => word.toLowerCase().replace(/[.,]+$/, "");
  const theirs = new Set(other.split(" ").map(bare));
  return (
    <>
      {text.split(" ").map((word, i) => (
        <span key={i}>
          {i > 0 && " "}
          {theirs.has(bare(word)) ? word : <mark>{word}</mark>}
        </span>
      ))}
    </>
  );
}

function Choices({ objection, answer, choose, small = false }: { objection: Objection; answer: Choice | undefined; choose: (choice: Choice) => void; small?: boolean }) {
  const { olderText, newerText } = objection;
  const button = (choice: Choice, body: ReactNode) => (
    <button
      type="button"
      className={`choice choice-${choice} ${answer && answer !== choice && answer !== "both" ? "choice-dropped" : ""}`}
      aria-pressed={answer === choice}
      onClick={() => choose(choice)}
    >
      {body}
    </button>
  );
  const line = (side: "older" | "newer", text: string, other: string) =>
    button(
      side,
      <>
        <span className="mono">The {side} file says</span>
        <span className="choice-text break">
          <Marked text={text} other={other} />
        </span>
        <span className="mono choice-do">{answer === side || answer === "both" ? "Kept" : answer ? "Turned down" : `Keep the ${side}`}</span>
      </>,
    );
  return (
    <div className={`choices ${small ? "choices-small" : ""}`} role="group" aria-label={`Objection ${objection.id}`}>
      {line("older", olderText, newerText)}
      {button("both", <span>{answer === "both" ? "Keeping both" : "Keep both"}</span>)}
      {line("newer", newerText, olderText)}
    </div>
  );
}

const STEPS = ["Blood test", "Vows", "Objections", "Pronounced", "Filed"] as const;

function StepBar({ at, files }: { at: number; files: boolean }) {
  const steps = files ? STEPS : STEPS.slice(0, 4);
  return (
    <ol className="steps mono" aria-label="The ceremony">
      {steps.map((step, i) => (
        <li key={step} className={i === at ? "step-now" : i < at ? "step-done" : ""} aria-current={i === at ? "step" : undefined}>
          <span className="step-number">{i + 1}</span> <span className="step-name">{step}</span>
        </li>
      ))}
    </ol>
  );
}

const Lines = ({ side, name, lines }: { side: "older" | "newer"; name: string; lines: readonly string[] }) => (
  <section className={`vow vow-${side}`}>
    <FileLabel side={side} name={name} />
    <h3>{lines.length === 0 ? "Brings nothing new" : `Brings ${count(lines.length, "line")} of its own`}</h3>
    <ul>
      {lines.map((line, i) => (
        <li key={i} className="big break">
          {line}
        </li>
      ))}
    </ul>
  </section>
);

const REFUSED: Record<string, string> = {
  original_changed: "Somebody has changed an original in Box since the rehearsal, so the registry won't file this one.",
};

function Filing({ filing, retry }: { filing: "idle" | "working" | FileAnswer; retry: () => void }) {
  if (filing === "idle") return null;
  if (filing === "working") {
    return (
      <div className="filing" role="status">
        <h3>Running it over to the registry</h3>
        <p className="big">If the registrar was asleep, this can take up to a minute.</p>
      </div>
    );
  }
  if (filing.status === "filed" || filing.status === "already_on_file") {
    return (
      <div className="filing filing-done" role="status">
        <FiledStamp {...filing} />
        <div>
          <h3>{filing.status === "filed" ? "It's on file" : "This exact wedding is already on file"}</h3>
          <p className="big">
            Both papers are in the agent's Box folder:{" "}
            <a href={filing.links.merged} target="_blank" rel="noopener">
              the merged file
            </a>{" "}
            and{" "}
            <a href={filing.links.certificate} target="_blank" rel="noopener">
              the certificate
            </a>
            .
          </p>
        </div>
      </div>
    );
  }
  const [title, body] = {
    unavailable: ["Married, but not on file yet", "The registry isn't answering. The wedding stands, and your downloads work."],
    limit: ["Married, but not filed today", "The registry has filed all it can for one day. Your downloads work."],
    mismatch: ["No stamp for this one", "The registry's copy didn't match this one exactly, so nobody stamps anything."],
    refused: ["The registry said no", (filing.status === "refused" && REFUSED[filing.reason]) || "It didn't accept this wedding, so there is no stamp."],
  }[filing.status] as [string, string];
  return (
    <div className="filing" role="status">
      <h3>{title}</h3>
      <p className="big">{body}</p>
      {filing.status === "unavailable" && (
        <button type="button" className={WAVY} onClick={retry}>
          Try filing again
        </button>
      )}
    </div>
  );
}

const fileName = (title: string, what: string, href: string): string => `${title} - ${what}.${href.startsWith("blob:") ? "txt" : "docx"}`;

function Married({ finish, controls, files, witness }: { finish: FinishView; controls: CeremonyControls; files: boolean; witness: string }) {
  const { certificate, downloads } = finish;
  const { filing } = controls.state;
  // The owner's papers are already in Box, and the filing note links to them.
  const here = /^(\/|blob:)/.test(downloads.merged);
  return (
    <div className="married">
      {here && (
        <div className="actions">
          <a className={WAVY} href={downloads.merged} download={fileName(certificate.title, "merged", downloads.merged)}>
            Download the merged file
          </a>
          <a className={`${WAVY} wavy-plain`} href={downloads.certificate} download={fileName(certificate.title, "certificate", downloads.certificate)}>
            Download the certificate
          </a>
        </div>
      )}
      {files ? <Filing filing={filing} retry={() => void controls.retryFiling()} /> : <Notice>Nothing here was kept or filed. Take your papers with you.</Notice>}
      <CertificateSheet certificate={certificate} stamp={null} settledBy={witness} />
    </div>
  );
}

/** Runs one ceremony from the blood test to the stamp. Give it a key with the couple's ID. */
export function CeremonyStage({ view, host, witness, exit, smallPrint, script = null, sound: make = createSound }: CeremonyProps) {
  const controls = useCeremony(view, host);
  const { state, next, choose, revisit, speak, pronounce, setScript } = controls;
  const { step, finish } = state;
  const [begun, setBegun] = useState(false);
  const [muted, setMuted] = useState(false);
  const [talking, setTalking] = useState(false);
  const sound = useRef<ChapelSound | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const files = host.file !== null;
  const married = typeof finish === "object" ? finish : null;

  useEffect(() => {
    if (script) setScript(script);
  }, [script, setScript]);

  // Dot pronounces them only once the count has come out right.
  const line = begun && (step !== "pronounced" || married) ? lineFor(state) : null;
  const audio = line?.audio ?? null;
  const slot = line?.slot ?? null;
  useEffect(() => {
    const chapel = sound.current;
    if (!chapel || !audio) return;
    let here = true;
    const say = (): void => {
      setTalking(true);
      void chapel.say(audio).then(() => here && setTalking(false));
    };
    // Let the bells have a moment first.
    const wait = setTimeout(say, slot === "pronounced" ? 1_800 : 0);
    return () => {
      here = false;
      clearTimeout(wait);
      chapel.hush();
      setTalking(false);
    };
  }, [audio, slot]);

  // The organ plays until somebody might object, and never over a refusal.
  const quiet = step === "objections" || step === "tap-list" || step === "refused";
  useEffect(() => {
    if (quiet) sound.current?.stopOrgan();
  }, [quiet]);
  const isMarried = married !== null;
  useEffect(() => {
    if (!isMarried) return;
    sound.current?.stopOrgan();
    sound.current?.ringBells();
  }, [isMarried]);
  useEffect(
    () => () => {
      sound.current?.stopOrgan();
      sound.current?.hush();
    },
    [],
  );

  // Each new step starts at its heading, for the eye and for screen readers.
  const place = `${begun} ${step} ${state.current} ${isMarried}`;
  const first = useRef(place);
  useEffect(() => {
    if (first.current === place) return;
    first.current = "";
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView?.({ block: "start" });
  }, [place]);

  const begin = (): void => {
    const chapel = openSound(make);
    sound.current = chapel;
    chapel?.setMuted(muted);
    if (view.bloodTest.verdict === "related") chapel?.startOrgan();
    setBegun(true);
  };
  const mute = (): void => {
    setMuted(!muted);
    sound.current?.setMuted(!muted);
  };

  const objection = currentObjection(state);
  const asked = staged(state);
  const at = !begun ? -1 : step === "blood-test" || step === "refused" ? 0 : step === "vows" ? 1 : step === "pronounced" ? (isMarried && files ? 4 : 3) : 2;
  const heading = !begun
    ? view.title
    : {
        "blood-test": "Blood test",
        refused: "No wedding today",
        vows: "The vows",
        objections: `Speak now: objection ${state.current + 1} of ${asked.length}`,
        "tap-list": "A few more objections",
        pronounced: isMarried ? "Just merged" : "Last call",
      }[step];

  return (
    <div className="ceremony">
      <div className="ceremony-bar">
        <StepBar at={at} files={files} />
        <button type="button" className="mute mono" aria-pressed={muted} onClick={mute}>
          {muted ? "Sound is off" : "Mute"}
        </button>
      </div>

      <section className="stage">
        <h1 ref={top} tabIndex={-1} className={begun ? "stage-step mono" : "stage-title"}>
          {heading}
        </h1>
        {begun && (
          <div className="dot-says" aria-live="polite">
            {line ? (
              <>
                <blockquote className={line.text.length > 110 ? "quote quote-long" : "quote"}>“{line.text}”</blockquote>
                <p className="mono">Reverend Dot Docx{view.script.source === "recorded" && line.audio ? `, ${RECORDED_LABEL.toLowerCase()}` : ""}</p>
              </>
            ) : (
              <p className="quote">{finish === "working" ? "Hush. We're counting every line." : "Nobody move. This is the part that's final."}</p>
            )}
          </div>
        )}
        <Dot talking={talking} className="stage-dot" />
      </section>

      <section className="booth">
        {!begun && (
          <div className="doors">
            <Couple />
            <div>
              <FileLabel side="older" name={view.names.older} />
              <FileLabel side="newer" name={view.names.newer} />
              <p className="big">It takes about a minute. There is an organ. You can mute it, and you can skip ahead.</p>
              <div className="actions">
                <button type="button" className={WAVY} onClick={begin}>
                  Start the ceremony
                </button>
                {exit}
              </div>
              {smallPrint && <Notice>{smallPrint}</Notice>}
            </div>
          </div>
        )}

        {begun && step === "blood-test" && (
          <div className="blood">
            <p className="blood-number">
              {view.bloodTest.percent}
              <small>%</small>
            </p>
            <div>
              <p className="lead">of the lines in these two files are the same.</p>
              <button type="button" className={WAVY} onClick={next}>
                {view.bloodTest.verdict === "related" ? "On to the vows" : "And the verdict is"}
              </button>
            </div>
          </div>
        )}

        {begun && step === "refused" && (
          <div className="doors">
            <Couple joined={view.bloodTest.verdict === "identical"} />
            <div>
              <p className="lead">
                {view.bloodTest.verdict === "contains"
                  ? `Keep ${view.names[view.bloodTest.keep ?? "newer"]}. It already has every line.`
                  : view.bloodTest.verdict === "identical"
                    ? "Same file, two names. Keep either one."
                    : "These aren't two versions of one document."}
              </p>
              <div className="actions">{exit}</div>
            </div>
          </div>
        )}

        {begun && step === "vows" && (
          <>
            <div className="vows">
              <Lines side="older" name={view.names.older} lines={view.vows.older} />
              <Lines side="newer" name={view.names.newer} lines={view.vows.newer} />
            </div>
            <div className="actions actions-center">
              <button type="button" className={WAVY} onClick={next}>
                {asked.length > 0 ? "Any objections?" : "No objections. Carry on"}
              </button>
            </div>
          </>
        )}

        {objection && (
          <>
            <Choices objection={objection} answer={state.answers[objection.id]} choose={(choice) => choose(objection.id, choice)} />
            <div className="answer">
              <HoldToSpeak key={objection.id} hearing={state.hearing} onHold={() => sound.current?.hush()} onClip={(clip) => void speak(clip)} />
              <button type="button" className={WAVY} disabled={!state.answers[objection.id]} onClick={next}>
                {state.current + 1 < asked.length ? "Next objection" : "That settles it"}
              </button>
            </div>
          </>
        )}

        {begun && step === "tap-list" && (
          <>
            {tapList(state).map((o) => (
              <Choices key={o.id} small objection={o} answer={state.answers[o.id]} choose={(choice) => choose(o.id, choice)} />
            ))}
            <div className="actions actions-center">
              <button type="button" className={WAVY} disabled={unanswered(state).length > 0} onClick={next}>
                {unanswered(state).length > 0 ? `${unanswered(state).length} to go` : "That settles it"}
              </button>
            </div>
          </>
        )}

        {begun && step === "pronounced" && !married && (
          <div className="last-call">
            {view.objections.length > 0 && (
              <ul className="answers">
                {view.objections.map((o) => {
                  const choice = state.answers[o.id];
                  return (
                    <li key={o.id}>
                      <Plate shape={choice === "older" ? "cut" : choice === "newer" ? "wavy" : "round"} tone={choice === "both" || !choice ? "" : choice}>
                        <span className="mono">{choice}</span>
                      </Plate>
                      <span className="big break">{choice === "older" ? o.olderText : choice === "newer" ? o.newerText : `${o.olderText} / ${o.newerText}`}</span>
                      <button type="button" className="plain mono" disabled={finish === "working"} onClick={() => revisit(o.id)}>
                        Change <span className="hidden">answer {o.id}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div role="status">
              {finish === "called-off" && <Notice tone="bad">The wedding is off. The recount didn't come out right, so nothing was filed or offered.</Notice>}
              {finish === "failed" && <Notice tone="bad">That didn't go through. Your answers are still here. Try again.</Notice>}
            </div>
            {finish !== "called-off" && (
              <button type="button" className={`${WAVY} wavy-huge`} disabled={finish === "working"} onClick={() => void pronounce()}>
                {finish === "working" ? "Counting every line" : "Pronounce them merged"}
              </button>
            )}
          </div>
        )}

        {married && (
          <>
            <div className="just-merged">
              <Couple joined />
              <Sticker dark>Just merged!</Sticker>
            </div>
            <Married finish={married} controls={controls} files={files} witness={witness} />
            <div className="actions actions-center">{exit}</div>
          </>
        )}
      </section>
    </div>
  );
}
