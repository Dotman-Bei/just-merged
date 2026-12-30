import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { connectorLabel } from "./config.ts";

export interface Ran {
  code: number;
  out: string;
}
export type Run = (args: readonly string[]) => Ran;

/** Reads .env into the environment, if there is one. */
export function loadSettings(): void {
  if (existsSync(".env")) process.loadEnvFile(".env");
}

export const flyctl: Run = (args) => {
  const ran = spawnSync("flyctl", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 });
  if (ran.error) throw new Error("flyctl didn't run. Install v0.5.39 or later and open a new terminal.");
  return { code: ran.status ?? 1, out: ran.stdout };
};

/** `fly sprites` commands for one organization. */
export class Fly {
  readonly #run: Run;
  readonly #org: string;

  constructor(run: Run, org: string) {
    this.#run = run;
    this.#org = org;
  }

  try(command: string, ...args: string[]): Ran {
    return this.#run(["sprites", ...command.split(" "), "-o", this.#org, ...args]);
  }

  must(command: string, ...args: string[]): string {
    const { code, out } = this.try(command, ...args);
    if (code !== 0) throw new Error(`fly sprites ${command} failed with ${code}\n${out}`);
    return out;
  }

  /** Runs a shell script in a Sprite. */
  sh(sprite: string, script: string, env: Record<string, string> = {}, timeout = "5m"): Ran {
    const settings = Object.entries(env).flatMap(([name, value]) => ["-e", `${name}=${value}`]);
    return this.try("exec", "-s", sprite, "--no-port-forward", "--timeout", timeout, ...settings, "--", "sh", "-lc", script);
  }

  mustSh(sprite: string, script: string, env: Record<string, string> = {}, timeout = "5m"): string {
    const { code, out } = this.sh(sprite, script, env, timeout);
    if (code !== 0) throw new Error(`a command on ${sprite} failed with ${code}\n${out}`);
    return out;
  }

  /** The connector's address inside this Sprite, or null when the Sprite may not use it. */
  gateway(sprite: string, service: string): string | null {
    const { out } = this.try("connectors find", "-s", sprite, service, "--json");
    try {
      const found = JSON.parse(out) as { match?: string; connector?: { gateway_base_url?: string } };
      return found.match === "connected" ? (found.connector?.gateway_base_url ?? null) : null;
    } catch {
      return null;
    }
  }

  mustGateway(sprite: string, service: string): string {
    const url = this.gateway(sprite, service);
    if (!url) throw new Error(`${sprite} can't use the ${service} connector. On its page in the Fly dashboard, list the label "${connectorLabel(service)}" and no other.`);
    return url;
  }

  /** The Sprite's https address. */
  url(sprite: string): string {
    const url = /https:\/\/[^\s"]+/.exec(this.must("url", sprite))?.[0];
    if (!url) throw new Error(`no address for ${sprite}`);
    return url.replace(/\/$/, "");
  }

  /** The address Fly gives any service other than "http". It is private unless someone makes it public. */
  serviceUrl(sprite: string, service: string): string {
    return `https://${service}--${sprite}--default--${this.#org}.sprites.app`;
  }

  service(sprite: string, name: string, port: number, env: Record<string, string>, command: readonly string[], cwd?: string): void {
    this.must(
      "services register",
      "-s",
      sprite,
      name,
      "--port",
      String(port),
      ...(cwd ? ["--cwd", cwd] : []),
      ...Object.entries(env).flatMap(([key, value]) => ["--env", `${key}=${value}`]),
      ...(command.length > 0 ? ["--restart", "always", "--", ...command] : []),
    );
  }
}

export function openFly(): Fly {
  loadSettings();
  const org = process.env["FLY_ORG"];
  if (!org) throw new Error("put FLY_ORG in .env");
  return new Fly(flyctl, org);
}

/** True when a script was started directly, not imported by a test. */
export const isMain = (url: string): boolean =>
  fileURLToPath(url).toLowerCase() === resolve(process.argv[1] ?? "").toLowerCase();
