import { build } from "esbuild";

/** Bundles server files. Nothing has to be installed on the Sprite but Node. */
export const bundle = (entryPoints: Record<string, string>, outdir: string) =>
  build({
    entryPoints,
    outdir,
    bundle: true,
    platform: "node",
    target: "node22",
    format: "esm",
    outExtension: { ".js": ".mjs" },
    logLevel: "warning",
  });
