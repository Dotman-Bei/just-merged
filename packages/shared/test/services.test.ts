import { afterEach, describe, expect, it, vi } from "vitest";
import { Box } from "@jm/shared/box";
import { Deepgram } from "@jm/shared/deepgram";
import { type FetchLike, Gateway, ServiceError } from "@jm/shared/gateway";
import { Gemini, paced } from "@jm/shared/gemini";

interface Call {
  url: string;
  init: RequestInit;
}

/** Answers each request with the next response, and records what was sent. */
function script(...responses: (Response | Error)[]): { calls: Call[]; fetch: FetchLike } {
  const calls: Call[] = [];
  return {
    calls,
    fetch: async (url, init = {}) => {
      calls.push({ url, init });
      const next = responses.shift();
      if (!next) throw new Error("no more responses");
      if (next instanceof Error) throw next;
      return next;
    },
  };
}
const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status });

describe("the gateway", () => {
  it("never sends a credential, and reports failures without their contents", async () => {
    const { calls, fetch } = script(json({}), json({ secret: "a visitor's words" }, 502), new Error("a visitor's words"));
    const gateway = new Gateway("gemini", "http://sprite.internal/v1/gateway/gemini/abc/", fetch);
    await gateway.ok("x", {}, 1000);
    expect(calls[0]?.url).toBe("http://sprite.internal/v1/gateway/gemini/abc/x");
    expect(new Headers(calls[0]?.init.headers).has("authorization")).toBe(false);
    await expect(gateway.send("x", {}, 1000)).rejects.toThrow(new ServiceError("gemini", 502));
    await expect(gateway.send("x", {}, 1000)).rejects.toThrow("gemini failed");
  });
});

describe("Gemini", () => {
  const answer = { say: "hello" };

  it("reads JSON from generateContent and skips thinking", async () => {
    const { calls, fetch } = script(
      json({ candidates: [{ content: { parts: [{ text: "hmm", thought: true }, { text: JSON.stringify(answer) }] } }] }),
    );
    const gemini = new Gemini(new Gateway("gemini", "http://g", fetch), "gemini-3.5-flash-lite", "generateContent");
    expect(await gemini.writeJson("hi", { type: "object" }, 1000)).toEqual(answer);
    expect(calls[0]?.url).toBe("http://g/v1beta/models/gemini-3.5-flash-lite:generateContent");
  });

  it("reads JSON from interactions", async () => {
    const { calls, fetch } = script(
      json({ steps: [{ type: "thought", text: "hmm" }, { type: "model_output", content: [{ type: "text", text: JSON.stringify(answer) }] }] }),
    );
    const gemini = new Gemini(new Gateway("gemini", "http://g", fetch), "gemini-3.5-flash-lite", "interactions");
    expect(await gemini.writeJson("hi", { type: "object" }, 1000)).toEqual(answer);
    expect(calls[0]?.url).toBe("http://g/v1beta/interactions");
  });

  it("fails cleanly when the answer isn't JSON", async () => {
    const { fetch } = script(json({ candidates: [{ content: { parts: [{ text: "Sure thing!" }] } }] }));
    const gemini = new Gemini(new Gateway("gemini", "http://g", fetch), "m", "generateContent");
    await expect(gemini.writeJson("hi", {}, 1000)).rejects.toBeInstanceOf(ServiceError);
  });
});

describe("pacing Gemini", () => {
  afterEach(() => void vi.useRealTimers());

  it("never starts more than 14 requests in a minute, even when some fail", async () => {
    vi.useFakeTimers();
    const starts: number[] = [];
    const writer = paced({
      model: "m",
      writeJson: async () => {
        starts.push(Date.now());
        if (starts.length % 3 === 0) throw new Error("busy");
      },
    });
    const all = Promise.all(Array.from({ length: 40 }, () => writer.writeJson("", {}, 1).catch(() => undefined)));
    await vi.runAllTimersAsync();
    await all;
    expect(starts).toHaveLength(40);
    for (const start of starts) expect(starts.filter((t) => t >= start && t < start + 60_000).length).toBeLessThan(15);
  });
});

describe("Deepgram", () => {
  it("speaks with Dot's voice", async () => {
    const { calls, fetch } = script(new Response(new Uint8Array([1, 2, 3])));
    expect(await new Deepgram(new Gateway("deepgram", "http://d", fetch)).speak("Hi")).toEqual(new Uint8Array([1, 2, 3]));
    expect(calls[0]?.url).toBe("http://d/v1/speak?model=aura-2-janus-en&mip_opt_out=true");
  });

  it("listens with repeated hints, and keeps them out of usage records and training", async () => {
    const { calls, fetch } = script(json({ results: { channels: [{ alternatives: [{ transcript: "seven thirty" }] }] } }));
    const ears = new Deepgram(new Gateway("deepgram", "http://d", fetch));
    expect(await ears.listen(new Uint8Array([1]), "audio/webm", ["dana", "marcus"])).toBe("seven thirty");
    const url = new URL(calls[0]?.url ?? "");
    expect(url.searchParams.getAll("keyterm")).toEqual(["dana", "marcus"]);
    expect(url.searchParams.get("redact_usage")).toBe("true");
    expect(url.searchParams.get("mip_opt_out")).toBe("true");
  });
});

describe("Box", () => {
  const box = (...responses: Response[]) => {
    const { calls, fetch } = script(...responses);
    return { calls, box: new Box(new Gateway("box", "http://b", fetch)) };
  };
  const page = (entries: unknown[], total = entries.length) => json({ total_count: total, entries });

  it("lists every page", async () => {
    const file = (id: string) => ({ id, type: "file", name: `${id}.docx`, content_modified_at: "2026-12-12T18:04:00-08:00" });
    const { box: b, calls } = box(page([file("1")], 1001), page([file("2")], 1001));
    expect((await b.list("0")).map((item) => item.id)).toEqual(["1", "2"]);
    expect(calls[1]?.url).toContain("offset=1000");
  });

  it("uploads with attributes first and our modified date", async () => {
    const { box: b, calls } = box(json({ entries: [{ id: "77" }] }, 201));
    expect(await b.upload("5", "a.docx", new Uint8Array([1]), "2026-12-12T18:04:00-08:00")).toEqual({ id: "77", existed: false });
    const form = calls[0]?.init.body as FormData;
    expect([...form.keys()]).toEqual(["attributes", "file"]);
    expect(JSON.parse(String(form.get("attributes")))).toEqual({
      name: "a.docx",
      parent: { id: "5" },
      content_modified_at: "2026-12-12T18:04:00-08:00",
    });
  });

  it("finds the file or folder that is already there after a 409", async () => {
    const existing = { id: "9", type: "file", name: "a.docx" };
    expect(await box(json({}, 409), page([existing])).box.upload("5", "a.docx", new Uint8Array([1]))).toEqual({ id: "9", existed: true });
    expect(await box(json({}, 409), page([{ id: "8", type: "folder", name: "X" }])).box.ensureFolder("0", "X")).toBe("8");
  });

  it("does not mistake a full account for a filed document", async () => {
    await expect(box(json({}, 409), page([])).box.upload("5", "a.docx", new Uint8Array([1]))).rejects.toThrow("box failed with 409");
  });
});
