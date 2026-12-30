import { resolve } from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";

/** The public pages ship with the chapel, the owner's pages with the registry. */
export const SITES = { chapel: "public", registry: "owner" } as const;

export async function buildSite(sprite: keyof typeof SITES, into = `dist/${sprite}/web`): Promise<void> {
  await build({
    configFile: false,
    root: `apps/web/src/${SITES[sprite]}`,
    publicDir: "../../assets",
    plugins: [react()],
    build: { outDir: resolve(into), emptyOutDir: true },
    logLevel: "warn",
  });
}
