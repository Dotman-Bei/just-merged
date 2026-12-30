import { type Gateway, ServiceError } from "./gateway.ts";

export interface Voice {
  /** MP3 bytes. */
  speak(text: string): Promise<Uint8Array>;
}

export interface Ears {
  /** What was said, or "" if nothing was heard. */
  listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string>;
}

export const VOICE_MODEL = "aura-2-janus-en";

// Every request sends mip_opt_out=true. Without it, Deepgram may store the request to train its models.
export class Deepgram implements Voice, Ears {
  readonly #gateway: Gateway;

  constructor(gateway: Gateway) {
    this.#gateway = gateway;
  }

  async speak(text: string): Promise<Uint8Array> {
    const response = await this.#gateway.ok(
      `v1/speak?model=${VOICE_MODEL}&mip_opt_out=true`,
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) },
      20_000,
    );
    return new Uint8Array(await response.arrayBuffer());
  }

  async listen(audio: Uint8Array, contentType: string, hints: readonly string[]): Promise<string> {
    // Hints can come from a visitor's text. redact_usage keeps them out of Deepgram's usage records.
    const query = new URLSearchParams({ model: "nova-3", language: "en", redact_usage: "true", mip_opt_out: "true" });
    for (const hint of hints) query.append("keyterm", hint);
    const response = await this.#gateway.ok(
      `v1/listen?${query.toString()}`,
      { method: "POST", headers: { "content-type": contentType }, body: audio as Uint8Array<ArrayBuffer> },
      15_000,
    );
    try {
      const body = (await response.json()) as {
        results: { channels: { alternatives: { transcript?: string }[] }[] };
      };
      return body.results.channels[0]?.alternatives[0]?.transcript ?? "";
    } catch {
      throw new ServiceError("deepgram", null);
    }
  }
}
