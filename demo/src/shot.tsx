import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, MONO } from "./theme";

/** A 16:9 window of a 1280x720 page, in page pixels, that fills the frame. */
export interface Framing {
  x: number;
  y: number;
  w: number;
  /** The size of the page the picture shows, in page pixels. */
  vw: number;
  vh: number;
  /** Page area to show; everything outside it is left as plain yellow. */
  clip?: { x: number; y: number; w: number; h: number };
}

/** Where the page's picture goes so that the framing fills the screen. */
export function place({ x, y, w, vw, vh, clip }: Framing) {
  const zoom = 1920 / w;
  const seen = clip ?? { x, y, w, h: (w * 9) / 16 };
  return {
    window: { position: "absolute", overflow: "hidden", left: (seen.x - x) * zoom, top: (seen.y - y) * zoom, width: seen.w * zoom, height: seen.h * zoom },
    picture: { position: "absolute", left: -seen.x * zoom, top: -seen.y * zoom, width: vw * zoom, height: vh * zoom },
  } as const;
}

/** A still picture, framed. */
export const Framed = ({ src, ...framing }: Framing & { src: string }) => {
  const at = place(framing);
  return (
    <div style={at.window}>
      <Img src={staticFile(src)} style={at.picture} />
    </div>
  );
};

/** A storyboard stand-in for footage: a screenshot from the dry run, framed as the shot will be. */
export const Preview = ({ note = "framing preview: a screenshot, not footage", ...shot }: Framing & { src: string; note?: string }) => (
  <AbsoluteFill style={{ background: C.yellow }}>
    <Framed {...shot} />
    <div style={{ position: "absolute", left: 14, top: 12, fontFamily: MONO, fontSize: 22, background: C.white, border: `3px solid ${C.ink}`, borderRadius: 10, padding: "6px 12px" }}>{note}</div>
  </AbsoluteFill>
);
