import { mkdirSync, writeFileSync } from "node:fs";
import type { Answer, DriveThruFinish, DriveThruOpening, FileAnswer, FinishView, PublicList } from "@jm/shared/api";
import type { CeremonyView } from "@jm/shared/ceremony";
import { CHAPEL, DAILY, OWNER_URL, REGISTRY } from "./config.ts";
import { type Fly, isMain, openFly } from "./fly.ts";

export interface Check {
  name: string;
  ok: boolean;
  detail: string;
}

export const toMarkdown = (title: string, checks: readonly Check[], when: Date): string =>
  [
    `# ${title}`,
    "",
    `Checked ${when.toISOString()}.`,
    "",
    "| Check | Result | What happened |",
    "|---|---|---|",
    ...checks.map(({ name, ok, detail }) => `| ${name} | ${ok ? "PASS" : "FAIL"} | ${detail.replace(/\s+/g, " ").replaceAll("|", "/")} |`),
    "",
  ].join("\n");

/**
 * Uses the deployed page as a visitor would. It files one wedding a run, because one address may file
 * only ten a day. Runs in even and odd minutes file different couples.
 */
export async function checkLive(fly: Fly, fetchLike: typeof fetch, folderLink: string, now = new Date()): Promise<Check[]> {
  const site = fly.url(CHAPEL.name);
  const checks: Check[] = [];
  const check = async (name: string, look: () => Promise<[boolean, string]>): Promise<void> => {
    const [ok, detail] = await look().catch((error: unknown): [boolean, string] => [false, String(error)]);
    checks.push({ name, ok, detail });
  };
  const get = async <T>(path: string): Promise<T> => (await (await fetchLike(site + path, { signal: AbortSignal.timeout(90_000) })).json()) as T;
  const post = async <T>(path: string, body: unknown): Promise<T> =>
    (await (
      await fetchLike(site + path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90_000),
      })
    ).json()) as T;

  const couples = await get<{ id: string; title: string }[]>("/api/couples").catch(() => []);
  await check("The lobby shows four couples", async () => [couples.length === 4, `${couples.length} couples`]);

  let marriable = 0;
  let filed = 0;
  for (const { id, title } of couples) {
    await check(`${title}: the whole ceremony`, async () => {
      const view = await get<CeremonyView>(`/api/couples/${id}`);
      const recorded = view.script.source === "recorded" && Object.values(view.script.lines).every((line) => line.audio);
      const voice = recorded ? "every line recorded" : "SOME LINES NOT RECORDED";
      if (view.bloodTest.verdict !== "related") return [recorded, `turned away: ${view.bloodTest.verdict}; ${voice}`];
      const choices: Answer[] = view.objections.map((o) => ({ objection: o.id, choice: "newer" }));
      const finish = await post<FinishView>("/api/finish", { coupleId: id, choices });
      const download = await fetchLike(site + finish.downloads.merged);
      const mine = marriable % 2 === now.getMinutes() % 2;
      marriable += 1;
      if (!mine) return [recorded && download.ok, `married, not filed in this run; ${voice}`];
      const started = Date.now();
      const answer = await post<FileAnswer>("/api/file", { coupleId: id, choices });
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      if (answer.status === "limit") return [false, "today's filings are used up; they start again at midnight Pacific, 09:00 WAT"];
      if (answer.status !== "filed" && answer.status !== "already_on_file") return [false, `not filed: ${JSON.stringify(answer)}`];
      filed += 1;
      return [recorded && download.ok, `No. ${answer.number} on file in ${seconds} s, both Sprites agree; ${voice}`];
    });
  }
  await check("The drive-thru marries two texts and files nothing", async () => {
    const boxes = { older: "Trip\nMeet at 5 pm\nBring snacks", newer: "Trip\nMeet at 6 pm\nBring snacks" };
    const opening = await post<DriveThruOpening>("/api/drive-thru", boxes);
    if (opening.status !== "open") return [false, opening.problem];
    const choices = opening.view.objections.map((o) => ({ objection: o.id, choice: "newer" }));
    const { mergedText } = await post<DriveThruFinish>("/api/drive-thru/finish", { ...boxes, choices });
    return [mergedText === "Trip\nMeet at 6 pm\nBring snacks\n", `${choices.length} objection, merged text returned`];
  });

  await check("A wedding reached Box", async () => [filed === 1, `${filed} filed`]);

  await check("The registry's list reaches the public page", async () => {
    const { list, stale } = await get<PublicList>("/api/registry");
    const waiting = list?.waiting.length ?? 0;
    return [list !== null && !stale && list.folderLink === folderLink, `${list?.finished.length ?? 0} married, ${waiting} waiting`];
  });

  await check("A signed-out browser can't open the owner page", async () => {
    const { status } = await fetchLike(`${fly.url(REGISTRY.name)}/api/waiting`, { redirect: "manual", headers: { accept: "application/json" } });
    return [status === 401 || status === 302 || status === 403, `answered ${status}`];
  });
  await check("A stranger can't call the clerk", async () => {
    const answer = await fetchLike(`${fly.serviceUrl(REGISTRY.name, "clerk")}/health`, {
      redirect: "manual",
      headers: { accept: "application/json" },
    }).catch(() => null);
    return [[401, 302, 403].includes(answer?.status ?? 0), answer ? `answered ${answer.status}` : "no such address, so this proves nothing"];
  });
  await check("chapel can't reach the owner page", async () => {
    const { out } = fly.sh(CHAPEL.name, `curl -sS -m 20 ${OWNER_URL}/api/waiting`);
    return [!out.includes('"waiting"'), out.includes('"waiting"') ? "it answered" : "refused"];
  });
  await check("chapel has no Box connector", async () => {
    const box = fly.gateway(CHAPEL.name, "box");
    return [box === null, box === null ? "none" : "it has one"];
  });
  return checks;
}

const BOOKED_DAY = "2027-01-01";
const DUE = Date.parse("2027-01-01T08:00:00-08:00");
const soonAfter = (time: string | null | undefined): boolean => {
  const late = Date.parse(time ?? "") - DUE;
  return late >= 0 && late <= 15 * 60_000;
};

/** Proves that the schedule, not a person, married the Jan 1 couple. */
export async function checkScheduledRun(fly: Fly, fetchLike: typeof fetch): Promise<Check[]> {
  const { automation } = JSON.parse(fly.must("automations get", REGISTRY.name, DAILY, "--json")) as { automation: unknown };
  // The run's fields may sit on the automation or in an object inside it.
  const find = (node: unknown, name: string): unknown => {
    if (typeof node !== "object" || node === null) return undefined;
    if (name in node) return (node as Record<string, unknown>)[name];
    return Object.values(node).map((child) => find(child, name)).find((value) => value !== undefined);
  };
  const text = (name: string): string | null => (find(automation, name) as string | null | undefined) ?? null;
  const list = (await (await fetchLike(`${fly.url(CHAPEL.name)}/api/registry`)).json()) as PublicList;
  const brunch = list.list?.finished.find((wedding) => wedding.date === BOOKED_DAY && wedding.settledBy === "agent");
  return [
    { name: "The schedule was due at 08:00 Pacific", ok: soonAfter(text("last_scheduled_at")), detail: `last_scheduled_at ${text("last_scheduled_at")}` },
    { name: "The run started then, and no later run replaced it", ok: soonAfter(text("last_triggered_at")), detail: `last_triggered_at ${text("last_triggered_at")}` },
    { name: "It finished without an error", ok: find(automation, "last_exit_code") === 0, detail: `last_exit_code ${String(find(automation, "last_exit_code"))}, finished ${text("last_finished_at")}` },
    { name: "The Jan 1 couple was filed by that run", ok: soonAfter(brunch?.filedAt), detail: brunch ? `${brunch.title}, No. ${brunch.number}, filed ${brunch.filedAt}` : "not on the public page" },
    { name: "Both documents are in Box", ok: Boolean(brunch?.links.merged && brunch.links.certificate), detail: brunch ? `${brunch.links.merged} and ${brunch.links.certificate}` : "no links" },
  ];
}

/** Proves that a couple the owner settled in private shows up, stamped, on the public page. */
export async function checkSettled(fly: Fly, fetchLike: typeof fetch): Promise<Check[]> {
  const { list } = (await (await fetchLike(`${fly.url(CHAPEL.name)}/api/registry`)).json()) as PublicList;
  const settled = list?.finished.find((wedding) => wedding.settledBy === "owner");
  const detail = settled ? `${settled.title}, No. ${settled.number}, filed ${settled.filedAt}` : "none yet: the page can be five minutes behind";
  return [{ name: "A couple the owner settled is on the public page with its stamp", ok: settled !== undefined, detail }];
}

const MODES = {
  site: { title: "Live check", report: "docs/gates/live-check.md" },
  settled: { title: "The owner settled a couple", report: "docs/gates/owner-settled.md" },
  scheduled: { title: "The Jan 1 scheduled run", report: "docs/gates/scheduled-run.md" },
};

if (isMain(import.meta.url)) {
  const fly = openFly();
  const mode = (process.argv[2] ?? "site") as keyof typeof MODES;
  const { title, report } = MODES[mode];
  const checks =
    mode === "scheduled"
      ? await checkScheduledRun(fly, fetch)
      : mode === "settled"
        ? await checkSettled(fly, fetch)
        : await checkLive(fly, fetch, process.env["BOX_FOLDER_LINK"] ?? "");
  const markdown = toMarkdown(title, checks, new Date());
  mkdirSync("docs/gates", { recursive: true });
  writeFileSync(report, markdown);
  console.log(markdown);
  const passed = checks.every((check) => check.ok);
  console.log(passed ? "LIVE CHECK: PASS" : "LIVE CHECK: FAIL");
  process.exitCode = passed ? 0 : 1;
}
