import type { Answer, CoupleCard, FileAnswer, FinishedWedding, FinishView, Heard, PublicList, WaitingCouple } from "@jm/shared/api";
import type { CeremonyView } from "@jm/shared/ceremony";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`request failed with ${status}`);
    this.status = status;
  }
}

/** Returns the body of any answer in "accept" as well as every 2xx. Everything else throws. */
export async function call<T>(path: string, init: RequestInit = {}, accept: readonly number[] = []): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new ApiError(0);
  }
  if (!response.ok && !accept.includes(response.status)) throw new ApiError(response.status);
  return (await response.json()) as T;
}

export const sendJson = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

const sendClip = (clip: Blob): RequestInit => ({ method: "POST", headers: { "content-type": clip.type }, body: clip });
const at = (id: string): string => encodeURIComponent(id);

/** What a ceremony needs from a server. The lobby, the owner page and the drive-thru each have one. */
export interface CeremonyHost {
  listen(objection: number, clip: Blob): Promise<Heard>;
  /** Null when the wedding is called off. */
  finish(answers: Answer[]): Promise<FinishView | null>;
  /** Null when this ceremony doesn't file anything. */
  file: ((answers: Answer[]) => Promise<FileAnswer>) | null;
}

export const getCouples = (): Promise<CoupleCard[]> => call("/api/couples");
export const getRegistry = (): Promise<PublicList> => call("/api/registry");
export const getCeremony = (id: string): Promise<CeremonyView> => call(`/api/couples/${at(id)}`);

export const lobbyHost = (id: string): CeremonyHost => ({
  listen: (objection, clip) => call(`/api/answer?couple=${at(id)}&objection=${objection}`, sendClip(clip)),
  finish: async (choices) => {
    const view = await call<FinishView | { error: string }>("/api/finish", sendJson({ coupleId: id, choices }), [400]);
    return "error" in view ? null : view;
  },
  file: (choices) => call("/api/file", sendJson({ coupleId: id, choices }), [400]),
});

export interface OwnerList {
  waiting: WaitingCouple[];
  settled: FinishedWedding[];
}

type Settled =
  | { status: "filed"; wedding: FinishedWedding }
  | { status: "refused"; reason: string }
  | { status: "unavailable" };

export const getWaiting = (): Promise<OwnerList> => call("/api/waiting");
export const getWaitingCeremony = (id: string): Promise<CeremonyView> => call(`/api/waiting/${at(id)}`);

/** On the owner page, pronouncing is filing: one request does both. */
export const settle = (id: string, choices: Answer[]): Promise<Settled> =>
  call(`/api/waiting/${at(id)}/settle`, sendJson({ choices }), [400, 503]);

export const listenAsOwner = (id: string, objection: number, clip: Blob): Promise<Heard> =>
  call(`/api/answer?couple=${at(id)}&objection=${objection}`, sendClip(clip));

export function ownerHost(id: string): CeremonyHost {
  let wedding: FinishedWedding | null = null;
  return {
    listen: (objection, clip) => listenAsOwner(id, objection, clip),
    finish: async (choices) => {
      const answer = await settle(id, choices);
      if (answer.status === "unavailable") throw new ApiError(503);
      if (answer.status === "refused") return null;
      wedding = answer.wedding;
      return { certificate: wedding.certificate, downloads: wedding.links };
    },
    file: async () => {
      if (!wedding) return { status: "unavailable" };
      const { number, filedAt, links } = wedding;
      return { status: "filed", number, filedAt, links, hashes: { merged: "", certificate: "" } };
    },
  };
}
