import type { DriveThruFinish, DriveThruOpening } from "@jm/shared/api";
import type { DotScript } from "@jm/shared/ceremony";
import { call, type CeremonyHost, sendJson } from "./api.ts";

export interface Boxes {
  older: string;
  newer: string;
}

export const MAX_CHARACTERS = 5_000;
export const MAX_LINES = 100;

export const PROBLEMS = {
  empty: "Both boxes need some text.",
  too_long: "That's too long for the window: 5,000 characters and 100 lines a box.",
} as const;

export const openWindow = (boxes: Boxes): Promise<DriveThruOpening> => call("/api/drive-thru", sendJson(boxes), [400]);

/** Dot's live lines. The ceremony starts on stock lines and takes these when they arrive. */
export const getLines = (boxes: Boxes): Promise<DotScript> => call("/api/drive-thru/lines", sendJson(boxes));

const textFile = (text: string): string => URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));

/** The text goes with every request, because the server keeps none of it. Nothing here is filed. */
export const driveThruHost = (boxes: Boxes): CeremonyHost => ({
  listen: (objection, clip) => {
    const form = new FormData();
    form.append("older", boxes.older);
    form.append("newer", boxes.newer);
    form.append("objection", String(objection));
    form.append("clip", clip);
    return call("/api/drive-thru/answer", { method: "POST", body: form });
  },
  finish: async (choices) => {
    const view = await call<DriveThruFinish | { error: string }>("/api/drive-thru/finish", sendJson({ ...boxes, choices }), [400]);
    if ("error" in view) return null;
    return {
      certificate: view.certificate,
      downloads: { merged: textFile(view.mergedText), certificate: textFile(view.certificateText) },
    };
  },
  file: null,
});
