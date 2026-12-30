import { Link } from "react-router";
import type { CoupleCard } from "@jm/shared/api";
import { Couple } from "./art.tsx";
import { FileLabel, Plate, type Shape } from "./parts.tsx";

const SHAPES: readonly Shape[] = ["round", "cut", "wavy", "round"];

export function CoupleTile({ couple, index, to, action }: { couple: CoupleCard; index: number; to: string; action: string }) {
  const shape = SHAPES[index % SHAPES.length] ?? "round";
  return (
    <li className="tile">
      <Link to={to}>
        <span className={`tile-frame tile-${shape === "cut" ? "cut" : "round"}`}>
          <Couple />
          <Plate shape={shape}>{couple.title}</Plate>
        </span>
        <FileLabel side="older" name={couple.names.older} />
        <FileLabel side="newer" name={couple.names.newer} />
        <span className="mono tile-do">{action}</span>
      </Link>
    </li>
  );
}
