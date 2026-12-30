import { type Gateway, ServiceError } from "./gateway.ts";

export type GeminiApi = "generateContent" | "interactions";
export type JsonSchema = Record<string, unknown>;

/** Writes words for Dot. Nothing in the merge calls this. */
export interface Writer {
  readonly model: string;
  writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown>;
}

/** 12 requests a minute. Google's free tier allows gemini-3.5-flash-lite 15 a minute and 500 a day. */
export const GEMINI_GAP_MS = 5_000;

/** Spaces out the starts of requests, so a long run of them stays under the limit per minute. */
export function paced(writer: Writer, gapMs = GEMINI_GAP_MS): Writer {
  let next = 0;
  return {
    model: writer.model,
    async writeJson(prompt, schema, timeoutMs) {
      const wait = Math.max(0, next - Date.now());
      next = Date.now() + wait + gapMs;
      if (wait > 0) await new Promise((done) => setTimeout(done, wait));
      return writer.writeJson(prompt, schema, timeoutMs);
    },
  };
}

interface TextPart {
  type?: string;
  text?: string;
  thought?: boolean;
}

/** Collects answer text from either API's response, skipping the model's thinking. */
function answerText(node: unknown): string {
  if (Array.isArray(node)) return node.map(answerText).join("");
  if (typeof node !== "object" || node === null) return "";
  const part = node as TextPart;
  if (part.thought === true || part.type === "thought" || part.type === "user_input") return "";
  if (typeof part.text === "string") return part.text;
  return Object.values(node).map(answerText).join("");
}

export class Gemini implements Writer {
  readonly model: string;
  readonly #gateway: Gateway;
  readonly #api: GeminiApi;

  constructor(gateway: Gateway, model: string, api: GeminiApi) {
    this.#gateway = gateway;
    this.model = model;
    this.#api = api;
  }

  async writeJson(prompt: string, schema: JsonSchema, timeoutMs: number): Promise<unknown> {
    const [path, body] =
      this.#api === "generateContent"
        ? [
            `v1beta/models/${this.model}:generateContent`,
            {
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } },
                thinkingConfig: { thinkingLevel: "low" },
              },
            },
          ]
        : [
            "v1beta/interactions",
            {
              model: this.model,
              input: prompt,
              response_format: { type: "text", mime_type: "application/json", schema },
            },
          ];
    const response = await this.#gateway.ok(
      path as string,
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
      timeoutMs,
    );
    try {
      const answer = (await response.json()) as Record<string, unknown>;
      return JSON.parse(answerText(answer["candidates"] ?? answer["steps"] ?? answer["outputs"])) as unknown;
    } catch {
      throw new ServiceError("gemini", null);
    }
  }
}
