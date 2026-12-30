import type { Certificate, CertificateEntry, EntryKind } from "@jm/merge/types";
import { Couple } from "./art.tsx";
import { count } from "./parts.tsx";

const GROUPS: readonly [EntryKind, string][] = [
  ["objection", "Settled by the witness"],
  ["older-only", "Only in the older file, and kept"],
  ["newer-only", "Only in the newer file, and kept"],
  ["reworded", "Same words, written differently"],
  ["shared", "In both files"],
];

export interface Stamped {
  number: string;
  filedAt: string;
}

type Fate = "kept" | "turned down" | "also written";

const Side = ({ side, line, text, fate }: { side: "older" | "newer"; line: number | null; text: string | null; fate: Fate }) =>
  text === null ? null : (
    <p className="cert-line">
      <span className="mono">
        {side} {line} {fate}
      </span>
      {fate === "turned down" ? <s className="break">{text}</s> : <span className="break">{text}</span>}
    </p>
  );

function Row({ entry }: { entry: CertificateEntry }) {
  const { kind, choice, olderLine, newerLine, olderText, newerText } = entry;
  if (kind === "shared") {
    return (
      <li>
        <p className="cert-line">
          <span className="mono">
            older {olderLine}, newer {newerLine}
          </span>
          <span className="break">{newerText}</span>
        </p>
      </li>
    );
  }
  const fate = (side: "older" | "newer"): Fate => (kind !== "objection" || choice === side || choice === "both" ? "kept" : "turned down");
  return (
    <li>
      <Side side="older" line={olderLine} text={olderText} fate={kind === "reworded" ? "also written" : fate("older")} />
      <Side side="newer" line={newerLine} text={newerText} fate={fate("newer")} />
    </li>
  );
}

export const FiledStamp = ({ number, filedAt }: Stamped) => (
  <p className="stamp">
    <span className="stamp-word">Filed</span>
    <span className="mono">No. {number}</span>
    <span className="mono">{filedAt}</span>
  </p>
);

/** Every line of both files, where it went, and who decided. */
export function CertificateSheet({ certificate, stamp, settledBy }: { certificate: Certificate; stamp: Stamped | null; settledBy: string }) {
  const { totals, names, entries } = certificate;
  return (
    <article className="certificate" aria-label={`Certificate for ${certificate.title}`}>
      <header>
        <p className="mono">Just Merged, open 24 hours</p>
        <Couple joined />
        <h2>Certificate of Merger</h2>
        <p className="big">
          This certifies that <strong className="break">{names.older}</strong> and <strong className="break">{names.newer}</strong> are now one file,
          for better, for worse, for printing.
        </p>
        {stamp && <FiledStamp {...stamp} />}
      </header>
      <dl className="tally">
        <div>
          <dt className="mono">Older file</dt>
          <dd>{totals.olderLines}</dd>
        </div>
        <div>
          <dt className="mono">Newer file</dt>
          <dd>{totals.newerLines}</dd>
        </div>
        <div>
          <dt className="mono">Merged file</dt>
          <dd>{totals.mergedLines}</dd>
        </div>
      </dl>
      <p className="certificate-count big">Every line is accounted for. We counted twice, because we've met files before.</p>
      {GROUPS.map(([kind, title]) => {
        const rows = entries.filter((entry) => entry.kind === kind);
        return rows.length === 0 ? null : (
          <section key={kind}>
            <h3>
              {title} <span className="mono">{count(rows.length, "entry", "entries")}</span>
            </h3>
            <ul>
              {rows.map((entry) => (
                <Row key={`${entry.olderLine}-${entry.newerLine}`} entry={entry} />
              ))}
            </ul>
          </section>
        );
      })}
      <footer className="mono">
        <span>Officiant: Reverend Dot Docx</span>
        <span>Settled by: {settledBy}</span>
        <span>Void if renamed FINAL (2)</span>
      </footer>
    </article>
  );
}
