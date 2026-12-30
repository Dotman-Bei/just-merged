import { Link, Route, Routes } from "react-router";
import { useTitle, WAVY } from "../ui/parts.tsx";
import { type NavItem, Shell } from "../ui/shell.tsx";
import { DriveThruPage } from "./drive-thru.tsx";
import { Lobby } from "./lobby.tsx";
import { CertificatePage, RegistryPage } from "./registry.tsx";
import { WeddingPage } from "./wedding.tsx";

const LEFT: NavItem[] = [
  { to: "/", label: "Lobby" },
  { to: "/registry", label: "Registry" },
];
const RIGHT: NavItem[] = [{ to: "/drive-thru", label: "Drive-thru" }];

function Lost() {
  useTitle("Wrong door");
  return (
    <div className="waiting">
      <h1>Wrong door</h1>
      <p className="big">That's the ice machine. The chapel is back this way.</p>
      <Link className={WAVY} to="/">
        Back to the lobby
      </Link>
    </div>
  );
}

export const App = () => (
  <Shell sign="Open 24 hours. Bring both copies." left={LEFT} right={RIGHT}>
    <Routes>
      <Route path="/" element={<Lobby />} />
      <Route path="/wedding/:coupleId" element={<WeddingPage />} />
      <Route path="/registry" element={<RegistryPage />} />
      <Route path="/registry/:id" element={<CertificatePage />} />
      <Route path="/drive-thru" element={<DriveThruPage />} />
      <Route path="*" element={<Lost />} />
    </Routes>
  </Shell>
);
