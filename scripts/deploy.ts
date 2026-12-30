import { spawnSync } from "node:child_process";
import { build } from "./build.ts";
import { CHAPEL, CLERK_URL, DAILY, HOME, LIMITS, REGISTRY } from "./config.ts";
import { type Fly, isMain, openFly } from "./fly.ts";
import { NODE_SCRIPT } from "./setup.ts";

const HERE = { DATA_DIR: `${HOME}/data`, WEB_DIR: "web" };
type Settings = Record<string, string | undefined>;

function pick(env: Settings, ...names: string[]): Record<string, string> {
  return Object.fromEntries(
    names.map((name) => {
      const value = env[name];
      if (!value) throw new Error(`put ${name} in .env`);
      return [name, value];
    }),
  );
}

export const chapelSettings = (fly: Fly, env: Settings): Record<string, string> => ({
  ...HERE,
  ...LIMITS.chapel,
  ...pick(env, "GEMINI_MODEL", "GEMINI_API"),
  ...(env["VISITOR_HEADER"] ? { VISITOR_HEADER: env["VISITOR_HEADER"] } : {}),
  CLERK_URL,
  GEMINI_GATEWAY: fly.mustGateway(CHAPEL.name, "gemini"),
  DEEPGRAM_GATEWAY: fly.mustGateway(CHAPEL.name, "deepgram"),
});

export const registrySettings = (fly: Fly, env: Settings): Record<string, string> => ({
  ...HERE,
  ...LIMITS.registry,
  ...pick(env, "GEMINI_MODEL", "GEMINI_API", "BOX_ROOT_ID", "BOX_FILE_LINK", "BOX_FOLDER_LINK"),
  BOX_GATEWAY: fly.mustGateway(REGISTRY.name, "box"),
  GEMINI_GATEWAY: fly.mustGateway(REGISTRY.name, "gemini"),
  DEEPGRAM_GATEWAY: fly.mustGateway(REGISTRY.name, "deepgram"),
});

/** Packs dist/<sprite> into dist/<sprite>.tgz. */
function pack(sprite: string): void {
  const { status } = spawnSync("tar", ["-czf", `dist/${sprite}.tgz`, "-C", `dist/${sprite}`, "."], { stdio: "inherit" });
  if (status !== 0) throw new Error("tar failed");
}

/** Copies the packed app to a Sprite and swaps it in. The data folder is never touched. */
function ship(fly: Fly, sprite: string): void {
  fly.mustSh(sprite, NODE_SCRIPT, {}, "10m");
  fly.must("file push", "-s", sprite, `dist/${sprite}.tgz`, "/tmp/app.tgz");
  fly.mustSh(sprite, `set -e; cd ${HOME}; rm -rf next; mkdir next; tar -xzf /tmp/app.tgz -C next; rm -rf current; mv next current`);
}

const waitFor = (fly: Fly, sprite: string, path: string): void => {
  fly.mustSh(sprite, `curl -fsS -o /dev/null --retry 20 --retry-delay 1 --retry-connrefused http://127.0.0.1:${path}`);
};

const RUN = [`${HOME}/node`, "main.mjs"];

/** Puts the built app on both Sprites, or on the chapel alone. Safe to repeat. */
export function deploy(fly: Fly, env: Settings, say: (line: string) => void, chapelOnly = false): void {
  // Everything is looked up before anything is changed.
  const chapel = chapelSettings(fly, env);
  if (!chapelOnly) deployRegistry(fly, registrySettings(fly, env), say);

  ship(fly, CHAPEL.name);
  fly.service(CHAPEL.name, "http", 8080, chapel, RUN, `${HOME}/current`);
  fly.must("services restart", CHAPEL.name, "http");
  waitFor(fly, CHAPEL.name, "8080/api/couples");
  fly.must("config update", CHAPEL.name, "--url-auth", "public");
  say(`chapel: up, public\n  ${fly.url(CHAPEL.name)}`);
}

function deployRegistry(fly: Fly, settings: Record<string, string>, say: (line: string) => void): void {
  ship(fly, REGISTRY.name);
  // One process serves both ports, and "clerk" owns it. A call that wakes the Sprite waits up to a minute
  // for a service with a process, but only seconds for a bare port, and strangers' weddings need the clerk.
  // The owner's port comes first, which also stops the proof's test page from holding it.
  fly.service(REGISTRY.name, "http", 8080, {}, []);
  fly.service(REGISTRY.name, "clerk", 8081, settings, RUN, `${HOME}/current`);
  fly.must("services restart", REGISTRY.name, "clerk");
  waitFor(fly, REGISTRY.name, "8081/health");
  if (fly.try("automations get", REGISTRY.name, DAILY).code !== 0) {
    fly.must(
      "automations create",
      REGISTRY.name,
      DAILY,
      ...["--cron", "0 8 * * *", "--timezone", "America/Los_Angeles", "--exec", "--after", "sleep_if_woken", "--timeout", "10m"],
      ...["--", "curl", "-sS", "--fail-with-body", "--retry", "3", "--retry-delay", "20", "--retry-connrefused"],
      ...["-X", "POST", "http://127.0.0.1:8082/daily"],
    );
  }
  say(`registry: up, private, marries at 08:00 Pacific\n  owner page: ${fly.url(REGISTRY.name)}`);
}

if (isMain(import.meta.url)) {
  const fly = openFly();
  await build();
  pack(REGISTRY.name);
  pack(CHAPEL.name);
  // npm run deploy -- chapel   leaves the registry alone
  deploy(fly, process.env, console.log, process.argv[2] === "chapel");
}
