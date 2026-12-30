import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { bundle } from "./bundle.ts";
import { CHAPEL, CLERK_URL, HOME, OWNER_URL, REGISTRY } from "./config.ts";
import { type Fly, isMain, openFly } from "./fly.ts";

export const REPORT = "docs/gates/connector-proof.md";
export const CHECKS: Record<number, string> = {
  1: "Gemini answers through the connector on both Sprites",
  2: "Deepgram speaks and transcribes through the connector on both Sprites",
  3: "Box lists, downloads, makes a folder and uploads from registry, and refuses chapel",
  4: "chapel calls clerk, and a file lands in Box, from a cold stop",
  5: "chapel can't reach the owner page",
  6: "By hand: the owner page opens after signing in to Fly, and turns away a signed-out browser",
  7: "By hand: one view-only link opens the files in subfolders while signed out",
  8: "Box keeps the modified date we set",
  9: "Which request header carries a visitor's address",
};
/** Nothing that depends on these is built until they pass. */
export const MUST_PASS = [1, 2, 3, 4, 5, 6];

export type Verdict = "PASS" | "FAIL" | "PENDING";
export interface Row {
  verdict: Verdict;
  detail: string;
}
export type Rows = Record<number, Row>;
/** Fetches a page from this computer, as a visitor would. */
export type Visit = (url: string, headers: Record<string, string>) => Promise<Record<string, string>>;

const cell = (text: string): string => text.replace(/\s+/g, " ").replaceAll("|", "/").trim();

export function readReport(markdown: string): Rows {
  const rows: Rows = {};
  for (const [, id, , verdict, detail] of markdown.matchAll(/^\| (\d) \| ([^|]*) \| (PASS|FAIL|PENDING) \| ([^|]*) \|$/gm)) {
    rows[Number(id)] = { verdict: verdict as Verdict, detail: (detail ?? "").trim() };
  }
  return rows;
}

export const writeReport = (rows: Rows, when: Date): string =>
  [
    "# Connector proof",
    "",
    `Last run ${when.toISOString()} with \`npm run proof\`. Checks 6 and 7 are done by hand in a browser.`,
    "",
    "| # | Check | Result | What happened |",
    "|---|---|---|---|",
    ...Object.entries(CHECKS).map(([id, check]) => {
      const row = rows[Number(id)] ?? { verdict: "PENDING", detail: "not run" };
      return `| ${id} | ${check} | ${row.verdict} | ${cell(row.detail)} |`;
    }),
    "",
  ].join("\n");

/** What still stops the build. Checks 7 to 9 have a fallback, so they only have to be answered. */
export const problems = (rows: Rows): string[] =>
  Object.keys(CHECKS)
    .map(Number)
    .filter((id) => {
      const verdict = rows[id]?.verdict ?? "PENDING";
      return verdict === "PENDING" || (verdict === "FAIL" && MUST_PASS.includes(id));
    })
    .map((id) => `${id}. ${CHECKS[id]}: ${rows[id]?.verdict ?? "PENDING"}`);

/** Headers whose value looks like an address, and doesn't change when a visitor lies about it. */
export async function trustedHeaders(visit: Visit, url: string): Promise<string[]> {
  const looksLikeAddress = (value: string): boolean => /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f]*:[0-9a-f:]+)$/i.test(value.split(",")[0]?.trim() ?? "");
  const honest = await visit(url, {});
  const names = Object.keys(honest).filter((name) => looksLikeAddress(honest[name] ?? ""));
  if (names.length === 0) return [];
  const forged = await visit(url, Object.fromEntries(names.map((name) => [name, "203.0.113.7"])));
  return names.filter((name) => looksLikeAddress(forged[name] ?? "") && !(forged[name] ?? "").startsWith("203.0.113.7"));
}

/** Runs every check that needs no hands. The report never holds an address, a link or an account name. */
export async function prove(fly: Fly, model: string, visit: Visit, say: (line: string) => void): Promise<Rows> {
  const rows: Rows = {};
  const record = (id: number, ok: boolean, detail: string): void => {
    rows[id] = { verdict: ok ? "PASS" : "FAIL", detail };
    say(`${id}. ${rows[id].verdict}  ${CHECKS[id]}: ${detail}`);
  };
  const probe = (sprite: string, job: string, env: Record<string, string>): Record<string, unknown> => {
    const { out } = fly.sh(sprite, `cd ${HOME} && ./node probe.mjs ${job}`, env);
    try {
      return JSON.parse(out.trim().split("\n").at(-1) ?? "") as Record<string, unknown>;
    } catch {
      return { ok: false, error: "no answer" };
    }
  };
  const both = [CHAPEL.name, REGISTRY.name];

  for (const sprite of both) {
    fly.must("file push", "-s", sprite, "dist/probe/probe.mjs", "/tmp/probe.mjs");
    fly.mustSh(sprite, `cp /tmp/probe.mjs ${HOME}/probe.mjs`);
  }

  const gemini = both.map((sprite) => {
    const gateway = fly.gateway(sprite, "gemini");
    return gateway ? probe(sprite, "gemini", { GEMINI_GATEWAY: gateway, GEMINI_MODEL: model }) : { ok: false, error: "no access" };
  });
  record(1, gemini.every((r) => r["ok"]), gemini.map((r, i) => `${both[i]}: ${r["ok"] ? `works with ${String(r["works"])}` : JSON.stringify(r)}`).join("; "));

  const deepgram = both.map((sprite) => {
    const gateway = fly.gateway(sprite, "deepgram");
    return gateway ? probe(sprite, "deepgram", { DEEPGRAM_GATEWAY: gateway }) : { ok: false, error: "no access" };
  });
  record(2, deepgram.every((r) => r["ok"]), deepgram.map((r, i) => `${both[i]}: ${r["ok"] ? `heard "${String(r["heard"])}"` : JSON.stringify(r)}`).join("; "));

  const boxGateway = fly.gateway(REGISTRY.name, "box");
  if (!boxGateway) {
    record(3, false, "registry has no access to Box");
    record(4, false, "needs check 3");
    record(8, false, "needs check 3");
  } else {
    const filed = probe(REGISTRY.name, "box", { BOX_GATEWAY: boxGateway });
    // Try Box's address from the chapel too, in case the lookup only hides it.
    const sneaked = probe(CHAPEL.name, "box", { BOX_GATEWAY: boxGateway });
    const refused = fly.gateway(CHAPEL.name, "box") === null && sneaked["ok"] !== true;
    record(3, filed["ok"] === true && refused, `registry: ${filed["ok"] ? "all four worked" : JSON.stringify(filed)}; chapel: ${refused ? "refused" : "NOT refused"}`);
    record(8, filed["keptDate"] === true, filed["keptDate"] ? "the date came back unchanged" : "the date changed, so store which file is newer in the booking");
    if (filed["rootId"]) say(`Put this in .env:  BOX_ROOT_ID=${String(filed["rootId"])}`);

    fly.service(REGISTRY.name, "clerk", 8081, { BOX_GATEWAY: boxGateway }, [`${HOME}/node`, `${HOME}/probe.mjs`, "clerk"]);
    fly.must("stop", REGISTRY.name, "--cold");
    const started = Date.now();
    const called = fly.sh(CHAPEL.name, `curl -sS -m 90 -X POST ${CLERK_URL}/file`);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    const landed = called.code === 0 && called.out.includes('"fileId"');
    record(4, landed, landed ? `filed in ${seconds} s, waking included` : `no file: ${called.out.slice(0, 200)}`);
  }

  fly.service(REGISTRY.name, "http", 8080, {}, [`${HOME}/node`, `${HOME}/probe.mjs`, "owner"]);
  const inside = fly.mustSh(REGISTRY.name, "curl -sS --retry 10 --retry-delay 1 --retry-connrefused http://127.0.0.1:8080/");
  const crossed = fly.sh(CHAPEL.name, `curl -sS -m 20 ${OWNER_URL}/`);
  const kept = inside.includes("owner page") && !crossed.out.includes("owner page");
  record(5, kept, kept ? "the page is up, and chapel was refused" : "chapel reached it, or it wasn't up");

  fly.service(CHAPEL.name, "http", 8080, {}, [`${HOME}/node`, `${HOME}/probe.mjs`, "headers"]);
  fly.must("config update", CHAPEL.name, "--url-auth", "public");
  try {
    const trusted = await trustedHeaders(visit, fly.url(CHAPEL.name));
    record(9, trusted.length > 0, trusted.length > 0 ? `can't be forged: ${trusted.join(", ")}` : "none can be trusted, so only the limits for everyone apply");
    if (trusted[0]) {
      const mine = (await visit(fly.url(CHAPEL.name), {}))[trusted[0]];
      say(`It says your address is ${mine}. If that really is this computer's public address, put this in .env:  VISITOR_HEADER=${trusted[0]}`);
    }
  } catch {
    record(9, false, "the public address didn't answer");
  }
  say(`\nCheck 6 by hand: open ${fly.url(REGISTRY.name)} in your browser, then in a private window.`);
  return rows;
}

const visitFor = async (url: string, headers: Record<string, string>): Promise<Record<string, string>> => {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(90_000) });
  return (await response.json()) as Record<string, string>;
};

if (isMain(import.meta.url)) {
  const saved = existsSync(REPORT) ? readReport(readFileSync(REPORT, "utf8")) : {};
  const [command, id, verdict, ...note] = process.argv.slice(2);
  let rows = saved;
  if (command === "mark") {
    // npm run proof -- mark 6 PASS "signed in, and a private window was sent to sign in"
    if (!["6", "7"].includes(id ?? "") || !["PASS", "FAIL"].includes(verdict ?? "")) throw new Error("mark 6 or 7, PASS or FAIL");
    rows = { ...saved, [Number(id)]: { verdict: verdict as Verdict, detail: note.join(" ") || "done by hand" } };
  } else if (command !== "check") {
    const fly = openFly();
    await bundle({ probe: "scripts/probe.ts" }, "dist/probe");
    rows = { ...saved, ...(await prove(fly, process.env["GEMINI_MODEL"] ?? "gemini-3.5-flash-lite", visitFor, console.log)) };
  }
  if (command !== "check") {
    mkdirSync("docs/gates", { recursive: true });
    writeFileSync(REPORT, writeReport(rows, new Date()));
  }
  const left = problems(rows);
  console.log(left.length === 0 ? "CONNECTOR PROOF: PASS" : `CONNECTOR PROOF: not yet\n${left.join("\n")}`);
  if (command === "check") process.exitCode = left.length === 0 ? 0 : 1;
}
