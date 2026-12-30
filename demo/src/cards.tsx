import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import { Couple, Dot, FileFace } from "./art";
import { C, FAT, MONO, PLAIN } from "./theme";

/** The artwork colours each file through these two variables. */
const Card = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <AbsoluteFill
    style={{ background: C.yellow, color: C.ink, alignItems: "center", fontFamily: PLAIN, ["--older" as string]: C.older, ["--newer" as string]: C.newer, ["--cream" as string]: C.cream, ["--yellow" as string]: C.yellow, ["--white" as string]: C.white, ["--red" as string]: C.red, ...style }}
  >
    {children}
  </AbsoluteFill>
);

const CUT = "polygon(54px 0, calc(100% - 54px) 0, 100% 54px, 100% calc(100% - 54px), calc(100% - 54px) 100%, 54px 100%, 0 calc(100% - 54px), 0 54px)";

const Time = ({ children }: { children: string }) => (
  <span style={{ background: C.ink, color: C.yellow, padding: "0 0.14em" }}>{children}</span>
);

/** One of the two files: orange with cut corners, or purple with rounded ones, as in the app. */
const Version = ({ side, name, time }: { side: "older" | "newer"; name: string; time: string }) => (
  <div style={{ position: "relative", width: 850, height: 400, background: C.ink, clipPath: side === "older" ? CUT : undefined, borderRadius: side === "newer" ? 60 : 0 }}>
    <div style={{ position: "absolute", inset: 7, background: C[side], clipPath: side === "older" ? CUT : undefined, borderRadius: side === "newer" ? 54 : 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div style={{ width: 96, background: C.cream, borderRadius: 20, padding: 10, border: `4px solid ${C.ink}` }}>
          <FileFace side={side} />
        </div>
        <span style={{ fontFamily: MONO, fontSize: 40 }}>{name}</span>
      </div>
      <div style={{ fontFamily: FAT, fontSize: 108, lineHeight: 1.08, textAlign: "center" }}>
        Dinner is at
        <br />
        <Time>{time}</Time> pm
      </div>
    </div>
  </div>
);

const Sign = ({ size }: { size: number }) => (
  <div style={{ fontFamily: FAT, fontSize: size, lineHeight: 1, letterSpacing: "-0.035em", whiteSpace: "nowrap", WebkitTextStroke: `${size * 0.022}px ${C.ink}` }}>Just Merged</div>
);

export const HookCard = () => (
  <Card>
    <div style={{ marginTop: 44 }}>
      <Sign size={240} />
    </div>
    <div style={{ display: "flex", gap: 60, marginTop: 34 }}>
      <Version side="older" name="Potluck FINAL.docx" time="6:00" />
      <Version side="newer" name="Potluck FINAL (1).docx" time="7:30" />
    </div>
  </Card>
);

export const TwoMoreCard = () => (
  <Card style={{ justifyContent: "center", gap: 70, paddingBottom: 140 }}>
    <div style={{ fontFamily: FAT, fontSize: 200, lineHeight: 1.02, textAlign: "center" }}>
      Two more.
      <br />
      Tapped.
    </div>
    <div style={{ display: "flex", gap: 40 }}>
      {["Headcount: 14", "Marcus brings the ham"].map((line) => (
        <div key={line} style={{ fontFamily: FAT, fontSize: 56, background: C.newer, border: `6px solid ${C.ink}`, borderRadius: 32, padding: "22px 40px" }}>
          {line}
        </div>
      ))}
    </div>
  </Card>
);

export const ClockCard = () => (
  <Card style={{ justifyContent: "center", paddingBottom: 140 }}>
    <div style={{ fontFamily: FAT, fontSize: 210, lineHeight: 1.05, textAlign: "center" }}>
      Wednesday,
      <br />
      8:00 AM
    </div>
    <div style={{ position: "absolute", right: 90, top: 80, width: 250, transform: "rotate(9deg)" }}>
      <Dot />
    </div>
  </Card>
);

export const EndCard = () => (
  <Card style={{ justifyContent: "center", gap: 34, paddingBottom: 130 }}>
    <div style={{ width: 380, height: 200, display: "flex", justifyContent: "center" }}>
      <style>{`.end-couple { display: flex; align-items: flex-end; width: 380px } .end-couple svg { width: 160px } .end-couple .file-older { transform: rotate(-8deg) translateX(24px) } .end-couple .file-newer { transform: rotate(8deg) translateX(-24px) }`}</style>
      <Couple joined className="end-couple" />
    </div>
    <Sign size={250} />
    <div style={{ background: C.ink, color: C.yellow, fontFamily: PLAIN, fontWeight: 800, fontSize: 84, padding: "20px 56px", borderRadius: 24 }}>chapel-caf67.sprites.app</div>
    <div style={{ fontWeight: 700, fontSize: 54 }}>Fly.io Sprites, Box, Gemini, Deepgram</div>
  </Card>
);
