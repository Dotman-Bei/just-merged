import { useCallback, useMemo } from "react";
import { Link, Route, Routes, useParams } from "react-router";
import { getWaiting, getWaitingCeremony, ownerHost } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { useLoad } from "../data/use-load.ts";
import { CeremonyStage } from "../ui/ceremony.tsx";
import { count, dayName, Notice, useTitle, Waiting, WAVY } from "../ui/parts.tsx";
import { type NavItem, Shell } from "../ui/shell.tsx";
import { CoupleTile } from "../ui/tile.tsx";

const LEFT: NavItem[] = [{ to: "/", label: "Back office" }];

function Office() {
  useTitle("Back office");
  const office = useLoad(getWaiting);
  if (office.status !== "ready") return <Waiting status={office.status} what="the waiting couples" reload={office.reload} />;
  const { waiting, settled } = office.data;
  return (
    <>
      <section className="band">
        <h1>Waiting on you</h1>
        <p className="big">
          {waiting.length === 0
            ? "Nobody is waiting. Go have breakfast."
            : `${count(waiting.length, "couple")} with an objection that only you can settle. Pronounce them and both papers go into Box.`}
        </p>
        <ul className="tiles">
          {waiting.map((couple, i) => (
            <CoupleTile key={couple.id} couple={couple} index={i} to={`/wedding/${encodeURIComponent(couple.id)}`} action={`Since ${dayName(couple.since)}, ${count(couple.objections, "objection")}`} />
          ))}
        </ul>
        <Notice>{FICTION_NOTICE}</Notice>
      </section>
      <section className="band band-white">
        <h2>Already settled</h2>
        {settled.length === 0 ? (
          <p className="big">Nothing yet.</p>
        ) : (
          <ul className="ledger">
            {settled.map((wedding) => (
              <li key={wedding.id}>
                <span className="mono">
                  {dayName(wedding.date)}, No. {wedding.number}
                </span>
                <span className="ledger-title">{wedding.title}</span>
                <a className="mono" href={wedding.links.certificate} target="_blank" rel="noopener">
                  Certificate in Box
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Settle({ id }: { id: string }) {
  const couple = useLoad(useCallback(() => getWaitingCeremony(id), [id]));
  const host = useMemo(() => ownerHost(id), [id]);
  useTitle(couple.status === "ready" ? couple.data.title : "Ceremony");
  if (couple.status !== "ready") return <Waiting status={couple.status} what="this couple" reload={couple.reload} />;
  return (
    <CeremonyStage
      view={couple.data}
      host={host}
      witness="Their owner"
      smallPrint={FICTION_NOTICE}
      exit={
        <Link className={`${WAVY} wavy-plain`} to="/">
          Back to the office
        </Link>
      }
    />
  );
}

function SettlePage() {
  const { id = "" } = useParams();
  return <Settle key={id} id={id} />;
}

export const App = () => (
  <Shell sign="Staff only. Owner's entrance." left={LEFT} right={[]}>
    <Routes>
      <Route path="/wedding/:id" element={<SettlePage />} />
      <Route path="*" element={<Office />} />
    </Routes>
  </Shell>
);
