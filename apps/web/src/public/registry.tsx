import { Link, useParams } from "react-router";
import type { FinishedWedding, PublicList } from "@jm/shared/api";
import { getRegistry } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { type Load, useLoad } from "../data/use-load.ts";
import { CertificateSheet } from "../ui/certificate.tsx";
import { count, dayName, Notice, Plate, useTitle, Waiting, WAVY } from "../ui/parts.tsx";
import { ColdFeet, ListState, Tilted } from "./lobby.tsx";

const settled = ({ settledBy }: FinishedWedding): string => (settledBy === "agent" ? "Married by the agent" : "Settled by the owner");

const Entry = ({ wedding }: { wedding: FinishedWedding }) => (
  <li className="entry">
    <p className="mono">
      {dayName(wedding.date)}
      <br />
      No. {wedding.number}
    </p>
    <div>
      <h3>
        <Link to={`/registry/${encodeURIComponent(wedding.id)}`}>{wedding.title}</Link>
      </h3>
      {wedding.announcement && <p className="big">{wedding.announcement}</p>}
      <p className="break">
        {wedding.names.older} and {wedding.names.newer}, now {count(wedding.certificate.totals.mergedLines, "line")} long.
      </p>
    </div>
    <Plate shape={wedding.settledBy === "agent" ? "round" : "wavy"}>
      <span className="mono">{settled(wedding)}</span>
    </Plate>
  </li>
);

export function RegistryPage() {
  useTitle("Registry");
  const registry = useLoad(getRegistry);
  const { list = null, stale = true }: Partial<PublicList> = registry.status === "ready" ? registry.data : {};
  return (
    <>
      <section className="band band-white">
        <h1>
          The <Tilted word="registry" />
        </h1>
        <p className="big">Everyone the agent married while you were asleep, and everyone who needed a word with their owner first.</p>
        <ListState loading={registry.status === "loading"} stale={stale} asOf={list?.asOf ?? null} reload={registry.reload} />
        {list && (
          <>
            <dl className="tally">
              <div>
                <dt className="mono">Married</dt>
                <dd>{list.finished.length}</dd>
              </div>
              <div>
                <dt className="mono">Waiting</dt>
                <dd>{list.waiting.length}</dd>
              </div>
              <div>
                <dt className="mono">Visitors' weddings today</dt>
                <dd>{list.visitorsToday}</dd>
              </div>
            </dl>
            {list.finished.length === 0 ? (
              <p className="lead">Nobody yet. The first morning wedding is at 8:00 AM Pacific.</p>
            ) : (
              <ul className="entries">
                {list.finished.map((wedding) => (
                  <Entry key={wedding.id} wedding={wedding} />
                ))}
              </ul>
            )}
            <div className="actions actions-center">
              <a className={WAVY} href={list.folderLink} target="_blank" rel="noopener">
                Open the Box folder
              </a>
            </div>
            <Notice>{FICTION_NOTICE}</Notice>
          </>
        )}
      </section>
      {list && (
        <section className="band">
          <h2>Cold feet</h2>
          {list.waiting.length > 0 ? (
            <>
              <p className="big">Only the owner can settle these, on a private page. The agent won't guess.</p>
              <ColdFeet waiting={list.waiting} />
            </>
          ) : (
            <p className="big">Nobody is waiting.</p>
          )}
          {list.turnedAway.length > 0 && (
            <>
              <h2>Turned away</h2>
              <ul className="ledger">
                {list.turnedAway.map((couple) => (
                  <li key={couple.id}>
                    <span className="mono">{dayName(couple.date)}</span>
                    <span className="ledger-title">{couple.title}</span>
                    <span>{couple.reason}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </>
  );
}

function Certificate({ id, registry }: { id: string; registry: Load<PublicList> & { reload: () => void } }) {
  const wedding = registry.status === "ready" ? registry.data.list?.finished.find((w) => w.id === id) : undefined;
  useTitle(wedding ? `${wedding.title}, certificate` : "Certificate");
  if (registry.status !== "ready" || !registry.data.list) {
    return <Waiting status={registry.status === "loading" ? "loading" : "failed"} what="this certificate" reload={registry.reload} />;
  }
  if (!wedding) {
    return (
      <div className="waiting">
        <h1>No such wedding</h1>
        <p className="big">There is no certificate by that name in the registry.</p>
      </div>
    );
  }
  return (
    <>
      <h1>{wedding.title}</h1>
      <div className="actions">
        <a className={WAVY} href={wedding.links.merged} target="_blank" rel="noopener">
          Open the merged file in Box
        </a>
        <a className={`${WAVY} wavy-plain`} href={wedding.links.certificate} target="_blank" rel="noopener">
          Open the certificate in Box
        </a>
      </div>
      <CertificateSheet certificate={wedding.certificate} stamp={wedding} settledBy={wedding.settledBy === "agent" ? "Nobody had to. The agent married them" : "Their owner"} />
      <Notice>{FICTION_NOTICE}</Notice>
    </>
  );
}

export function CertificatePage() {
  const { id = "" } = useParams();
  const registry = useLoad(getRegistry);
  return (
    <section className="band paper">
      <Certificate id={id} registry={registry} />
      <div className="actions">
        <Link className={`${WAVY} wavy-plain`} to="/registry">
          Back to the registry
        </Link>
      </div>
    </section>
  );
}
