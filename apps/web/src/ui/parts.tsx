import { type ReactNode, useEffect } from "react";
import { Star } from "./art.tsx";

/** The browser tab's title. */
export function useTitle(title: string): void {
  useEffect(() => {
    document.title = title === "" ? "Just Merged" : `${title} | Just Merged`;
  }, [title]);
}

export type Shape = "round" | "cut" | "wavy";

/** A label off the shelf: rounded, cut-cornered or wavy. */
export const Plate = ({ shape = "round", tone = "", children }: { shape?: Shape; tone?: "" | "older" | "newer"; children: ReactNode }) => (
  <span className={`plate plate-${shape} ${tone && `tone-${tone}`}`}>
    <span>{children}</span>
  </span>
);

/** A file's name on its own label. The shape and the word say which file it is, not only the colour. */
export const FileLabel = ({ side, name }: { side: "older" | "newer"; name: string }) => (
  <span className="file-label">
    <Plate shape={side === "older" ? "cut" : "wavy"} tone={side}>
      <span className="mono">{side}</span>
    </Plate>
    <span className="break">{name}</span>
  </span>
);

/** The wavy black button every action uses. Put it on a <button>, <a> or <Link>. */
export const WAVY = "wavy";

export function Marquee({ words }: { words: readonly string[] }) {
  const strip = (
    <span className="marquee-strip">
      {[...words, ...words, ...words].map((word, i) => (
        <span key={i}>
          {word}
          <Star />
        </span>
      ))}
    </span>
  );
  return (
    <div className="marquee mono" aria-hidden="true">
      {strip}
      {strip}
    </div>
  );
}

/** "Sat, Jan 2" from "2027-01-02". */
export function dayName(day: string): string {
  const at = new Date(`${day.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(at.getTime()) ? day : at.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
}

/** A moment in Las Vegas, where the chapel is. */
export function vegasTime(iso: string): string {
  const at = new Date(iso);
  return Number.isNaN(at.getTime())
    ? iso
    : at.toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}

export const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

export const Notice = ({ children, tone = "" }: { children: ReactNode; tone?: "" | "bad" }) => (
  <p className={`notice ${tone && `notice-${tone}`}`}>{children}</p>
);

/** Shown while something loads, and when it can't. */
export function Waiting({ status, what, reload }: { status: "loading" | "failed"; what: string; reload: () => void }) {
  return (
    <div className="waiting" role="status">
      {status === "loading" ? (
        <p className="lead">One moment. Finding {what}.</p>
      ) : (
        <>
          <p className="lead">We couldn't reach {what}.</p>
          <button type="button" className={WAVY} onClick={reload}>
            Try again
          </button>
        </>
      )}
    </div>
  );
}
