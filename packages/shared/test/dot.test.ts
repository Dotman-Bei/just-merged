import { describe, expect, it } from "vitest";
import { parseText } from "@jm/merge/text";
import { ceremonyFor, slotsFor } from "@jm/shared/ceremony";
import { checkLine } from "@jm/shared/check";
import { type DotContext, recordLines, stockScript, writeLines } from "@jm/shared/dot";
import type { Writer } from "@jm/shared/gemini";
import { stockLines } from "@jm/shared/stock";

const OLDER = ["Potluck", "Dinner is at 6:00 pm", "Dana brings the ham", "No nuts, please"];
const NEWER = ["Potluck", "Dinner is at 7:30 pm", "Marcus brings the ham", "Lena brings a pie"];
const pairOf = (older: string[], newer: string[]) => ({
  title: "Potluck list",
  names: { older: "Potluck FINAL.docx", newer: "Potluck FINAL (1).docx" },
  older: parseText(older.join("\n")),
  newer: parseText(newer.join("\n")),
});
const contextOf = (older = OLDER, newer = NEWER): DotContext => ({
  ceremony: ceremonyFor("potluck", pairOf(older, newer)),
  olderLines: older,
  newerLines: newer,
  facts: ["The newer file was last changed on Dec 14 at 11:51 PM."],
});

describe("checking a line", () => {
  const known = { texts: [...OLDER, ...NEWER, "Potluck FINAL", "Potluck FINAL (1)", "Dec 14 at 11:51 PM", "25"] };

  it.each([
    "FINAL says dinner is at six. FINAL (1) says seven thirty. Speak now.",
    "Twenty five percent identical, sugar. In this chapel, that's a requirement.",
    "Somebody was up at 11:51 PM, and it wasn't the ham.",
    "Two files walked in. One file walks out.",
    "Well, Marcus has the ham now.",
    "Seven thirty. Fashionably late.",
  ])("allows %j", (line) => {
    expect(checkLine(line, known)).toEqual({ ok: true });
  });

  it.each([
    ["Dinner is at eight.", "number 8"],
    ["You look 40 percent alike.", "number 40"],
    ["Dana and Steve bring the ham.", '"Steve"'],
    ["Steve brings the ham.", '"Steve"'],
    ["Somewhere, Taylor Swift is jealous.", '"Taylor"'],
    ["Elvis has left the folder.", "house rules"],
    ["Say a little prayer for this file.", "house rules"],
    ["", "empty"],
    ["ham ".repeat(70), "longer"],
  ])("refuses %j", (line, why) => {
    const result = checkLine(line, known);
    expect(result.ok ? "" : result.why).toContain(why);
  });
});

describe("checking amounts", () => {
  const known = { texts: ["Snacks cost $1.50 each", "Budget: 1,200", "Four guests"] };
  it.each([
    ["Snacks at $1.50. Love is cheap.", true],
    ["Snacks at $150. Love isn't cheap.", false],
    ["Snacks at $15.0, honey.", false],
    ["A budget of 1200, for 4 guests.", true],
  ])("%j: %s", (line, ok) => {
    expect(checkLine(line, known).ok).toBe(ok);
  });
});

describe("stock lines", () => {
  it("covers every slot of every kind of couple with lines that pass the check", () => {
    const couples = [contextOf(), contextOf(OLDER, OLDER), contextOf(OLDER, [...OLDER, "Bring a chair"]), contextOf(["Soup"], ["Keys"])];
    for (const context of couples) {
      const lines = stockLines(context.ceremony);
      expect(Object.keys(lines)).toEqual(slotsFor(context.ceremony));
      const texts = [...context.olderLines, ...context.newerLines, "Potluck FINAL (1)", JSON.stringify(context.ceremony.bloodTest.percent)];
      for (const line of Object.values(lines)) {
        const checked = checkLine(line, { texts: [...texts, `${context.ceremony.vows.older.length} ${context.ceremony.vows.newer.length}`] });
        expect(checked, line).toEqual({ ok: true });
      }
    }
  });
});

describe("the stock objection", () => {
  const long = "at the side door by the loading dock, behind the old theater on Main Street";
  it.each([
    ["Practice starts at 6 PM", "Practice starts at 7 PM", "Practice starts at 6 PM. The", "Practice starts at 7 PM."],
    ["Practice starts at 6 PM.", "Practice starts at 7 PM.", "Practice starts at 6 PM. The", "Practice starts at 7 PM."],
    ["Can practice start at 6 PM?", "Practice can start at 7 PM!", "Can practice start at 6 PM? The", "Practice can start at 7 PM!"],
    [`Practice is at 6 PM ${long}`, `Practice is at 7 PM ${long}`, "... The", "..."],
  ])("ends %j and %j with one mark each", (older, newer, middle, end) => {
    const shared = ["Band practice", "Bring your own cables", "Load in early"];
    const line = stockLines(contextOf([...shared, older], [...shared, newer]).ceremony)["objection-1"] ?? "";
    expect(line).toContain(middle);
    expect(line.endsWith(end), line).toBe(true);
    expect(line).not.toMatch(/[^.]\.\.(?!\.)|\.{4}|[!?]\./);
  });
});

describe("Dot's lines from Gemini", () => {
  const writer = (...answers: (Record<string, string> | Error)[]): Writer & { prompts: string[] } => {
    const prompts: string[] = [];
    return {
      model: "test-model",
      prompts,
      writeJson: async (prompt) => {
        prompts.push(prompt);
        const next = answers.shift() ?? new Error("down");
        if (next instanceof Error) throw next;
        return next;
      },
    };
  };
  const good: Record<string, string> = {
    "blood-test": "Twenty five percent identical. I have seen cousins do worse.",
    vows: "One brought a pie. The other brought a warning about nuts.",
    "objection-1": "If anyone objects, speak now. FINAL says six. FINAL (1) says seven thirty.",
    "reply-1-older": "Six it is.",
    "reply-1-newer": "Seven thirty. Fashionably late.",
    "reply-1-both": "Both? Two dinners, then.",
    "objection-2": "Now, who has the ham: Dana or Marcus?",
    "reply-2-older": "Dana keeps the ham.",
    "reply-2-newer": "Marcus gets the ham.",
    "reply-2-both": "That is a lot of ham.",
    pronounced: "I now pronounce you one file.",
  };

  it("uses lines that pass", async () => {
    const written = await writeLines(contextOf(), writer(good), { takes: 3, timeoutMs: 1000 });
    expect(written).toEqual({ lines: good, stock: [], model: "test-model" });
  });

  it("asks again only for refused lines, saying why, then falls back to stock", async () => {
    const dot = writer(
      { ...good, vows: "Steve is not invited.", "objection-1": "FINAL says six. FINAL (1) says seven thirty." },
      { vows: "Lena brings a pie.", "objection-1": "Speak now about dinner." },
    );
    const written = await writeLines(contextOf(), dot, { takes: 2, timeoutMs: 1000 });
    expect(written.stock).toEqual(["objection-1"]);
    expect(written.lines["vows"]).toBe("Lena brings a pie.");
    expect(written.lines["objection-1"]).toBe(stockLines(contextOf().ceremony)["objection-1"]);
    expect(dot.prompts[1]).toContain('it leaves out "speak now"');
    expect(dot.prompts[1]).not.toContain("- pronounced:");
  });

  it("is all stock when Gemini is down or answers nonsense", async () => {
    const context = contextOf();
    for (const broken of [writer(), writer({ vows: "" })]) {
      const written = await writeLines(context, broken, { takes: 1, timeoutMs: 1000 });
      expect(written.lines).toEqual(stockLines(context.ceremony));
      expect(written.stock).toEqual(slotsFor(context.ceremony));
    }
    expect(stockScript(context.ceremony).lines["vows"]?.audio).toBeNull();
  });

  it("keeps the caption when a recording fails", async () => {
    const recorded = await recordLines({ a: "hi", b: "bye" }, {
      speak: async (text) => {
        if (text === "bye") throw new Error("down");
        return new Uint8Array([1]);
      },
    });
    expect(recorded).toEqual({ a: new Uint8Array([1]), b: null });
  });
});
