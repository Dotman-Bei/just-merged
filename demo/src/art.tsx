// Copied unchanged from apps/web/src/ui/art.tsx, so the title cards draw with the app's own artwork.
import type { ReactNode } from "react";

/** A starburst: spikes joined by shallow hollows. */
function burst(spikes: number, tip: number, dip: number, center = 100): string {
  const at = (turn: number, radius: number): string => {
    const angle = (turn / spikes) * 2 * Math.PI - Math.PI / 2;
    return `${(center + radius * Math.cos(angle)).toFixed(1)} ${(center + radius * Math.sin(angle)).toFixed(1)}`;
  };
  const sides = Array.from({ length: spikes }, (_, i) => `Q${at(i + 0.5, dip)} ${at(i + 1, tip)}`);
  return `M${at(0, tip)}${sides.join("")}Z`;
}

const BURST = burst(14, 96, 70);
const HALO = burst(22, 98, 80);

/** A sticker. The words inside are real text. */
export function Sticker({ children, dark = false, className = "" }: { children: ReactNode; dark?: boolean; className?: string }) {
  return (
    <span className={`sticker ${dark ? "sticker-dark" : ""} ${className}`}>
      <Burst />
      <span className="mono">{children}</span>
    </span>
  );
}

export const Burst = () => (
  <svg className="burst" viewBox="0 0 200 200" aria-hidden="true">
    <path d={BURST} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
  </svg>
);

/** The Reverend Dot Docx: a page with a beehive and cat-eye glasses. "talking" moves her mouth. */
export function Dot({ talking = false, halo = false, className = "" }: { talking?: boolean; halo?: boolean; className?: string }) {
  return (
    <svg className={`dot ${talking ? "dot-talking" : ""} ${className}`} viewBox="0 0 400 440" aria-hidden="true">
      {halo && <path d={HALO} transform="translate(0 0) scale(2)" fill="var(--yellow)" stroke="#000" strokeWidth="4" strokeLinejoin="round" />}
      <g stroke="#000" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round">
        <path d="M112 176h178v176l-46 46H112z" fill="var(--cream)" />
        <path d="M290 352h-46v46z" fill="var(--yellow)" />
        <path d="M104 190C62 150 92 104 116 92c-10-46 40-78 84-78s98 30 86 78c26 14 52 60 12 98-26-22-62-28-98-28s-70 6-96 28z" />
        <path d="M132 98c40-24 104-22 142 2M118 142c50-24 116-24 164 0M152 58c30-14 68-12 96 4" fill="none" stroke="var(--yellow)" strokeWidth="6" />
        <path d="M94 206l92 12c4 36-14 52-40 52-28 0-44-18-42-44z" fill="var(--white)" />
        <path d="M308 206l-92 12c-4 36 14 52 40 52 28 0 44-18 42-44z" fill="var(--white)" />
        <path d="M184 226c10-8 22-8 34 0" fill="none" />
      </g>
      <g className="dot-eyes">
        <ellipse cx="156" cy="240" rx="12" ry="17" />
        <ellipse cx="266" cy="240" rx="12" ry="17" />
        <circle cx="161" cy="233" r="4.5" fill="#fff" />
        <circle cx="271" cy="233" r="4.5" fill="#fff" />
      </g>
      <circle cx="150" cy="318" r="6" />
      <g className="dot-mouth">
        <path d="M168 304c24 10 56 8 84-12-2 40-24 56-46 54-22-2-36-18-38-42z" />
        <path d="M184 330c14-10 32-10 42-2-6 10-14 14-22 13-8 0-15-5-20-11z" fill="var(--red)" />
      </g>
      <g stroke="#000" strokeWidth="7" strokeLinejoin="round">
        <path d="M196 400l-52-26v52zM204 400l52-26v52z" fill="var(--red)" />
        <circle cx="200" cy="400" r="11" fill="var(--yellow)" />
      </g>
    </svg>
  );
}

/** One of the two files, with a face. */
export function FileFace({ side, className = "" }: { side: "older" | "newer"; className?: string }) {
  const look = side === "older" ? 5 : -5;
  return (
    <svg className={`file file-${side} ${className}`} viewBox="0 0 160 200" aria-hidden="true">
      <g stroke="#000" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M10 10h104l36 36v144H10z" fill={`var(--${side})`} />
        <path d="M114 10v36h36z" fill="var(--cream)" />
        <path d="M34 142h92M34 160h92M34 178h56" fill="none" />
        <ellipse cx="58" cy="78" rx="15" ry="20" fill="#fff" />
        <ellipse cx="102" cy="78" rx="15" ry="20" fill="#fff" />
        {side === "older" ? <path d="M38 50l28 6M122 56l-26-4M62 116c12-8 24-8 36 0" fill="none" /> : <path d="M42 46c8-6 20-6 28 0M90 46c8-6 20-6 28 0M58 110c12 14 32 14 44 0" fill="none" />}
      </g>
      <circle cx={58 + look} cy="82" r="7.5" />
      <circle cx={102 + look} cy="82" r="7.5" />
    </svg>
  );
}

/** The two files side by side. "joined" slides them into one another. */
export const Couple = ({ joined = false, className = "" }: { joined?: boolean; className?: string }) => (
  <span className={`couple ${joined ? "couple-joined" : ""} ${className}`} aria-hidden="true">
    <FileFace side="older" />
    <FileFace side="newer" />
  </span>
);

export const Star = () => (
  <svg className="star" viewBox="0 0 200 200" aria-hidden="true">
    <path d={burst(8, 98, 44)} fill="currentColor" />
  </svg>
);
