import { C, FAT, MONO, PLAIN } from "./theme";

export type Speaker = "narrator" | "dot" | "you";

const TAG: Record<Speaker, { label: string; fill: string } | null> = {
  narrator: null,
  dot: { label: "DOT", fill: C.yellow },
  you: { label: "YOU", fill: C.newer },
};

/** One or two large lines on a black band. Readable on a phone at 56px of 1080. */
export const Caption = ({ speaker, text }: { speaker: Speaker; text: string }) => {
  const tag = TAG[speaker];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, maxWidth: 1760, background: C.ink, color: C.white, borderRadius: 26, padding: "20px 40px" }}>
        {tag && <span style={{ fontFamily: MONO, fontSize: 36, background: tag.fill, color: C.ink, borderRadius: 12, padding: "8px 16px" }}>{tag.label}</span>}
        <span style={{ fontFamily: speaker === "dot" ? FAT : PLAIN, fontWeight: speaker === "dot" ? 400 : 800, fontSize: 56, lineHeight: 1.18, textAlign: "center", textWrap: "balance" }}>{text}</span>
      </div>
    </div>
  );
};
