import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Box } from "@jm/shared/box";
import { Deepgram } from "@jm/shared/deepgram";
import { need } from "@jm/shared/env";
import { Gateway } from "@jm/shared/gateway";
import { Gemini, type GeminiApi } from "@jm/shared/gemini";

/**
 * Runs on a Sprite, started by proof.ts, before the real servers exist:  node probe.mjs <job>
 * It uses the same connector clients as the finished app.
 */
const FOLDER = "Connector proof";
const DATED = "2026-12-01T09:00:00-08:00";
const box = (): Box => new Box(new Gateway("box", need("BOX_GATEWAY")));

/** Files one small text document in Box, as a filed wedding will be. */
async function fileOne(): Promise<{ rootId: string; fileId: string; name: string }> {
  const rootId = await box().ensureFolder("0", "Just Merged");
  const folderId = await box().ensureFolder(rootId, FOLDER);
  const name = `Proof ${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
  const { id } = await box().upload(folderId, name, new TextEncoder().encode("Two files walked into a chapel.\n"), DATED);
  return { rootId, fileId: id, name };
}

const answer = (response: ServerResponse, status: number, body: unknown): void => {
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
};

function listen(port: number, handle: (request: IncomingMessage, response: ServerResponse) => Promise<void>): void {
  createServer((request, response) => {
    handle(request, response).catch((error: unknown) => answer(response, 503, { error: String(error) }));
  }).listen(port, "0.0.0.0");
}

const JOBS: Record<string, () => Promise<unknown>> = {
  async gemini() {
    const schema = { type: "object", properties: { toast: { type: "string" } }, required: ["toast"] };
    const works: string[] = [];
    const failures: string[] = [];
    for (const api of ["generateContent", "interactions"] as GeminiApi[]) {
      try {
        const gemini = new Gemini(new Gateway("gemini", need("GEMINI_GATEWAY")), need("GEMINI_MODEL"), api);
        const said = (await gemini.writeJson("Write a five-word wedding toast to two text files.", schema, 60_000)) as { toast?: unknown };
        if (typeof said.toast === "string") works.push(api);
        else failures.push(`${api}: no toast`);
      } catch (error) {
        failures.push(`${api}: ${String(error)}`);
      }
    }
    return { ok: works.length > 0, works, failures };
  },

  async deepgram() {
    const deepgram = new Deepgram(new Gateway("deepgram", need("DEEPGRAM_GATEWAY")));
    const spoken = await deepgram.speak("Keep both of them, please.");
    const heard = await deepgram.listen(spoken, "audio/mpeg", ["both"]);
    return { ok: /\bboth\b/i.test(heard), bytes: spoken.length, heard };
  },

  async box() {
    const { rootId, fileId, name } = await fileOne();
    const folder = (await box().list(rootId)).find((item) => item.name === FOLDER);
    const file = folder && (await box().list(folder.id)).find((item) => item.id === fileId);
    const text = new TextDecoder().decode(await box().download(fileId));
    return {
      ok: text.startsWith("Two files") && file?.name === name,
      rootId,
      fileId,
      keptDate: file?.modifiedAt ? Date.parse(file.modifiedAt) === Date.parse(DATED) : false,
    };
  },

  /** The registry's clerk, in miniature: one call files one document. */
  async clerk() {
    listen(8081, async (_, response) => answer(response, 200, { ok: true, ...(await fileOne()) }));
  },

  /** Something on the owner page's port, so that being kept out of it means something. */
  async owner() {
    listen(8080, async (request, response) => {
      const host = request.headers["x-forwarded-host"] ?? request.headers.host;
      answer(response, 200, { ok: true, page: "Just Merged owner page", host });
    });
  },

  /** Shows a caller their own request headers. */
  async headers() {
    listen(8080, async (request, response) => answer(response, 200, request.headers));
  },
};

const job = JOBS[process.argv[2] ?? ""];
if (!job) throw new Error("unknown job");
const result = await job().catch((error: unknown) => ({ ok: false, error: String(error) }));
if (result) console.log(JSON.stringify(result));
