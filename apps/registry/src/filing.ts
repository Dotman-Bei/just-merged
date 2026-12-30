import { linesOf, LOBBY } from "@jm/content/couples";
import { readDocx } from "@jm/merge/docx-read";
import { planMerge } from "@jm/merge/plan";
import type { Choices } from "@jm/merge/types";
import { certificateDocx, marry, mergedDocx, type Pair } from "@jm/merge/wedding";
import { choicesFor, hashesOf } from "@jm/shared/answers";
import type { Answer, ClerkAnswer, Filed, FinishedWedding, Links } from "@jm/shared/api";
import type { FileCabinet } from "@jm/shared/box";
import { pacificDay, pacificMoment } from "@jm/shared/pacific";
import type { CoupleRecord, Records, VisitorRecord } from "./records.ts";

export interface FolderIds {
  couples: string;
  lobby: string;
  morning: string;
  visitors: string;
}

export interface FilingOptions {
  box: FileCabinet;
  records: Records;
  rootId: string;
  /** A link to one filed document, with {id} where the Box file ID goes. */
  fileLink: string;
  folderLink: string;
  freshPerDay: number;
  now?: () => Date;
  /** Writes the wedding column. Without it, weddings have no announcement. */
  announce?: (wedding: FinishedWedding) => Promise<string | null>;
}

export const FOLDERS = {
  couples: "Couples",
  lobby: "Lobby couples",
  morning: "Morning and owner weddings",
  visitors: "Visitor weddings",
} as const;

/** Puts weddings on file, one at a time. Safe to repeat after a stop at any point. */
export class Filing {
  readonly options: FilingOptions;
  #folders: FolderIds | null = null;
  #tail: Promise<unknown> = Promise.resolve();

  constructor(options: FilingOptions) {
    this.options = options;
  }

  now(): Date {
    return (this.options.now ?? (() => new Date()))();
  }

  async folders(): Promise<FolderIds> {
    if (this.#folders) return this.#folders;
    const { box, rootId } = this.options;
    this.#folders = {
      couples: await box.ensureFolder(rootId, FOLDERS.couples),
      lobby: await box.ensureFolder(rootId, FOLDERS.lobby),
      morning: await box.ensureFolder(rootId, FOLDERS.morning),
      visitors: await box.ensureFolder(rootId, FOLDERS.visitors),
    };
    return this.#folders;
  }

  #inTurn<T>(job: () => Promise<T>): Promise<T> {
    const result = this.#tail.then(job);
    this.#tail = result.catch(() => undefined);
    return result;
  }

  #links(mergedId: string, certificateId: string): Links {
    const link = (id: string): string => this.options.fileLink.replace("{id}", id);
    return { merged: link(mergedId), certificate: link(certificateId) };
  }

  /** Files a booked couple. The record must hold its pair. Returns null when the recount fails. */
  fileCouple(id: string, choices: Choices, settledBy: "agent" | "owner"): Promise<FinishedWedding | null> {
    return this.#inTurn(async () => {
      const { box, records, announce } = this.options;
      const couple = records.couple(id);
      if (!couple?.pair) throw new Error("no such couple");
      if (couple.wedding) return couple.wedding;
      const { morning } = await this.folders();
      const name = `${couple.date} ${couple.title}`;
      // A filing that stopped halfway keeps the answers it started with, once a document made from them
      // is in Box. Until then, the latest answers count.
      const onFile = couple.choices !== null && (await box.list(morning)).some((f) => f.name === `${name} - merged.docx`);
      const settled = onFile ? (couple.choices ?? choices) : choices;
      const wedding = marry(couple.pair, settled);
      if (!wedding.ok) return null;
      const by = onFile ? couple.settledBy : settledBy;
      const ticket = couple.ticket ?? records.takeTicket(pacificMoment(this.now()));
      const started: CoupleRecord = { ...couple, status: "filing", choices: settled, settledBy: by, ticket };
      records.saveCouple(started);

      const merged = await box.upload(morning, `${name} - merged.docx`, mergedDocx(wedding.merged));
      const certificate = await box.upload(
        morning,
        `${name} - certificate.docx`,
        certificateDocx(wedding.certificate, ticket),
      );
      const finished: FinishedWedding = {
        id,
        title: couple.title,
        names: couple.pair.names,
        date: couple.date,
        settledBy: by,
        ...ticket,
        certificate: wedding.certificate,
        links: this.#links(merged.id, certificate.id),
        announcement: null,
      };
      records.saveCouple({ ...started, status: "filed", wedding: finished });
      const announcement = announce ? await announce(finished).catch(() => null) : null;
      if (announcement === null) return finished;
      const announced = { ...finished, announcement };
      records.saveCouple({ ...started, status: "filed", wedding: announced });
      return announced;
    });
  }

  /** Files a visitor's lobby wedding from nothing but a couple's ID and answers. */
  async fileVisitor(coupleId: string, answers: readonly Answer[]): Promise<ClerkAnswer> {
    const couple = LOBBY.find((c) => c.id === coupleId);
    if (!couple) return { status: "refused", reason: "unknown_couple" };
    const lines = linesOf(couple);
    const pair: Pair = { title: couple.title, names: { older: couple.olderName, newer: couple.newerName }, ...lines };
    const plan = planMerge(pair.older, pair.newer);
    if (plan.bloodTest.verdict !== "related") return { status: "refused", reason: "unknown_couple" };
    const choices = choicesFor(plan.objections, answers);
    if (!choices) return { status: "refused", reason: "bad_choices" };
    const key = `${coupleId} ${plan.objections.map((o) => `${o.id}:${choices[o.id]}`).sort().join(" ")}`;

    return this.#inTurn(async () => {
      const { box, records, freshPerDay } = this.options;
      const day = pacificDay(this.now());
      const { visitors } = records.read();
      const done = visitors.filter((v) => v.mergedId && v.certificateId);
      const same = done.find((v) => v.key === key);
      if (same && done.filter((v) => v.day === day).length >= freshPerDay) {
        return this.#visitorAnswer("already_on_file", same);
      }

      if (!(await this.#originalsMatch(couple.title, pair))) return { status: "refused", reason: "original_changed" };
      const wedding = marry(pair, choices);
      if (!wedding.ok) return { status: "refused", reason: "called_off" };

      let record: VisitorRecord | undefined = visitors.find((v) => v.key === key && !(v.mergedId && v.certificateId));
      if (!record) {
        const ticket = records.takeTicket(pacificMoment(this.now()));
        record = { key, day, ticket, mergedId: null, certificateId: null, hashes: hashesOf(wedding.merged, wedding.certificate) };
        this.#saveVisitor(record);
      }
      const folder = await box.ensureFolder((await this.folders()).visitors, record.day);
      const name = `${record.ticket.number} ${couple.title}`;
      record.mergedId = (await box.upload(folder, `${name} - merged.docx`, mergedDocx(wedding.merged))).id;
      this.#saveVisitor(record);
      record.certificateId = (
        await box.upload(folder, `${name} - certificate.docx`, certificateDocx(wedding.certificate, record.ticket))
      ).id;
      this.#saveVisitor(record);
      return this.#visitorAnswer("filed", record);
    });
  }

  #saveVisitor(record: VisitorRecord): void {
    this.options.records.update((state) => {
      const at = state.visitors.findIndex((v) => v.ticket.number === record.ticket.number);
      if (at === -1) state.visitors.push(record);
      else state.visitors[at] = record;
    });
  }

  #visitorAnswer(status: Filed["status"], record: VisitorRecord): Filed {
    return {
      status,
      ...record.ticket,
      links: this.#links(record.mergedId ?? "", record.certificateId ?? ""),
      hashes: record.hashes,
    };
  }

  /** Reads the originals from Box. They must say what the build's copies say. */
  async #originalsMatch(title: string, pair: Pair): Promise<boolean> {
    const { box } = this.options;
    const folder = (await box.list((await this.folders()).lobby)).find((f) => f.type === "folder" && f.name === title);
    if (!folder) return false;
    const files = await box.list(folder.id);
    const matches = async (name: string, lines: Pair["older"]): Promise<boolean> => {
      const file = files.find((f) => f.type === "file" && f.name === name);
      if (!file) return false;
      const read = readDocx(await box.download(file.id));
      return read.ok && JSON.stringify(read.lines) === JSON.stringify(lines);
    };
    return (await matches(pair.names.older, pair.older)) && (await matches(pair.names.newer, pair.newer));
  }
}
