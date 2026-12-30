import { useCallback, useMemo } from "react";
import { Link, useParams } from "react-router";
import { getCeremony, lobbyHost } from "../data/api.ts";
import { FICTION_NOTICE } from "../data/notices.ts";
import { useLoad } from "../data/use-load.ts";
import { CeremonyStage } from "../ui/ceremony.tsx";
import { useTitle, Waiting } from "../ui/parts.tsx";

function Ceremony({ id }: { id: string }) {
  const couple = useLoad(useCallback(() => getCeremony(id), [id]));
  const host = useMemo(() => lobbyHost(id), [id]);
  useTitle(couple.status === "ready" ? couple.data.title : "Ceremony");
  if (couple.status !== "ready") return <Waiting status={couple.status} what="this couple" reload={couple.reload} />;
  return (
    <CeremonyStage
      view={couple.data}
      host={host}
      witness="You, the witness"
      smallPrint={FICTION_NOTICE}
      exit={
        <Link className="wavy wavy-plain" to="/">
          Back to the lobby
        </Link>
      }
    />
  );
}

export function WeddingPage() {
  const { coupleId = "" } = useParams();
  return <Ceremony key={coupleId} id={coupleId} />;
}
