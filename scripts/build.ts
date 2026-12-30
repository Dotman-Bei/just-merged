import { rmSync } from "node:fs";
import { bundle } from "./bundle.ts";
import { isMain } from "./fly.ts";
import { buildSite } from "./sites.ts";

const SERVERS = {
  chapel: { main: "apps/chapel/src/main.ts", rehearse: "apps/chapel/src/rehearse.ts" },
  registry: { main: "apps/registry/src/main.ts" },
};

/** Builds dist/chapel and dist/registry, each a server with its own pages. */
export async function build(): Promise<void> {
  for (const sprite of ["chapel", "registry"] as const) {
    rmSync(`dist/${sprite}`, { recursive: true, force: true });
    await bundle(SERVERS[sprite], `dist/${sprite}`);
    await buildSite(sprite);
  }
}

if (isMain(import.meta.url)) await build();
