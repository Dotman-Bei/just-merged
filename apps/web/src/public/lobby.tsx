import { Link } from "react-router";
import type { FinishedWedding, WaitingCouple } from "@jm/shared/api";
import { getCouples, getRegistry } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { useLoad } from "../data/use-load.ts";
import { Couple, Dot, FileFace, Sticker } from "../ui/art.tsx";
import { count, dayName, Marquee, Notice, useTitle, vegasTime, Waiting, WAVY } from "../ui/parts.tsx";
import { CoupleTile } from "../ui/tile.tsx";

/** Until the finished list loads, and when it can't. The couples never wait for it. */
export function ListState({ loading, stale, asOf, reload }: { loading: boolean; stale: boolean; asOf: string | null; reload: () => void }) {
  if (loading) return <Notice>Asking the registry who got married.</Notice>;
  if (!stale) return null;
  return (
    <div className="list-state">
      <Notice>
        {asOf ? `The registry isn't answering. This is our last copy, from ${vegasTime(asOf)}.` : "The registry isn't answering, so we can't show who got married. The lobby is still open."}
      </Notice>
      <button type="button" className="plain mono" onClick={reload}>
        Ask again
      </button>
    </div>
  );
}

const Recent = ({ wedding }: { wedding: FinishedWedding }) => (
  <li className="recent">
    <Link to={`/registry/${encodeURIComponent(wedding.id)}`}>
      <span className="recent-frame">
        <Couple joined />
      </span>
      <span className="mono">
        {dayName(wedding.date)}, {wedding.settledBy === "agent" ? "married by the agent" : "settled by the owner"}
      </span>
      <span className="big">{wedding.title}</span>
    </Link>
  </li>
);

export const ColdFeet = ({ waiting }: { waiting: readonly WaitingCouple[] }) => (
  <ul className="ledger">
    {waiting.map((couple) => (
      <li key={couple.id}>
        <span className="mono">Since {dayName(couple.since)}</span>
        <span className="ledger-title">{couple.title}</span>
        <span className="mono">{count(couple.objections, "objection")}</span>
      </li>
    ))}
  </ul>
);

export function Lobby() {
  useTitle("");
  const couples = useLoad(getCouples);
  const registry = useLoad(getRegistry);
  const { list = null, stale = true } = registry.status === "ready" ? registry.data : {};
  return (
    <>
      <section className="hero">
        <div className="hero-altar">
          <FileFace side="older" />
          <Dot halo />
          <FileFace side="newer" />
        </div>
        <h1>
          <span>Just</span> <span>Merged</span>
        </h1>
      </section>

      <section className="band pitch">
        <p className="lead">
          The 24-hour Vegas wedding chapel for your files. Bring FINAL and FINAL (1). The Reverend Dot Docx makes them one document, and only stops
          the music when you have to choose.
        </p>
        <Sticker className="pitch-sticker">Walk-ins welcome</Sticker>
        <h2 className="pitch-title">Pick a couple</h2>
        {couples.status === "ready" ? (
          <ul className="tiles">
            {couples.data.map((couple, i) => (
              <CoupleTile key={couple.id} couple={couple} index={i} to={`/wedding/${couple.id}`} action="Take them down the aisle" />
            ))}
          </ul>
        ) : (
          <Waiting status={couples.status} what="the couples" reload={couples.reload} />
        )}
        <Notice>{FICTION_NOTICE}</Notice>
        <div className="actions actions-center">
          <Link className={WAVY} to="/drive-thru">
            Bring your own to the drive-thru
          </Link>
        </div>
      </section>

      <section className="band sampler">
        <p className="mono">The sign over the door</p>
        <p className="quote">“If anyone knows why these two should not be one file, speak now.”</p>
        <p className="mono">You can say it out loud. We have a microphone.</p>
        <Dot className="sampler-dot" />
      </section>

      <Marquee words={["Every line accounted for", "Every guest recounted", "No paragraph left at the altar"]} />

      <section className="band band-white">
        <h2>
          The <Tilted word="latest" /> weddings
        </h2>
        <ListState loading={registry.status === "loading"} stale={stale} asOf={list?.asOf ?? null} reload={registry.reload} />
        {list && list.finished.length === 0 && <p className="lead">Nobody yet. The first morning wedding is at 8:00 AM Pacific.</p>}
        {list && list.finished.length > 0 && (
          <ul className="recents">
            {list.finished.slice(0, 3).map((wedding) => (
              <Recent key={wedding.id} wedding={wedding} />
            ))}
          </ul>
        )}
        <div className="actions actions-center">
          <Link className={WAVY} to="/registry">
            See the whole registry
          </Link>
          {list && (
            <a className={`${WAVY} wavy-plain`} href={list.folderLink} target="_blank" rel="noopener">
              Open the Box folder
            </a>
          )}
        </div>
      </section>

      {list && (
        <section className="band">
          <h2>Cold feet</h2>
          {list.waiting.length > 0 ? (
            <>
              <p className="big">These couples have an objection that only their owner can settle. The agent won't guess.</p>
              <ColdFeet waiting={list.waiting} />
            </>
          ) : (
            <p className="big">Nobody is waiting. Everyone who came in got settled.</p>
          )}
        </section>
      )}
    </>
  );
}

/** One word of a heading in outlined letters that won't sit still. */
export const Tilted = ({ word }: { word: string }) => (
  <span className="tilted">
    <span className="hidden">{word}</span>
    <span aria-hidden="true">
      {[...word].map((letter, i) => (
        <span key={i}>{letter}</span>
      ))}
    </span>
  </span>
);
