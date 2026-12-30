import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import caprasimo from "../../apps/web/assets/fonts/caprasimo.woff2";
import hanken from "../../apps/web/assets/fonts/hanken-grotesk.woff2";
import azeret from "../../apps/web/assets/fonts/azeret-mono.woff2";

/** The app's own colours and faces (apps/web/src/ui/tokens.css). */
export const C = { yellow: "#ffe845", ink: "#000", cream: "#fbfaf2", white: "#fff", older: "#ef8c09", newer: "#da59e1", red: "#e93a05" };
export const FAT = '"Caprasimo", serif';
export const PLAIN = '"Hanken Grotesk", sans-serif';
export const MONO = '"Azeret Mono", monospace';

const FACES = [
  new FontFace("Caprasimo", `url(${caprasimo})`),
  new FontFace("Hanken Grotesk", `url(${hanken})`, { weight: "100 900" }),
  new FontFace("Azeret Mono", `url(${azeret})`, { weight: "700" }),
];

export function useFonts(): void {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    void Promise.all(FACES.map((face) => face.load())).then((loaded) => {
      for (const face of loaded) document.fonts.add(face);
      continueRender(handle);
    });
  }, [handle]);
}
