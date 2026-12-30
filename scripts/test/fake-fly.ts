import { Fly, type Ran } from "../fly.ts";

/** Answers flyctl commands from a list of patterns, and records every command. The first match wins. */
export function fakeFly(answers: [RegExp, string | Ran][] = []): { fly: Fly; commands: string[] } {
  const commands: string[] = [];
  const fly = new Fly((args) => {
    const command = args.join(" ");
    commands.push(command);
    const answer = answers.find(([pattern]) => pattern.test(command))?.[1] ?? "";
    return typeof answer === "string" ? { code: 0, out: answer } : answer;
  }, "acme");
  return { fly, commands };
}

/** What "connectors find --json" prints for a Sprite that may use the connector. */
export const connected = (service: string): string =>
  JSON.stringify({ match: "connected", connector: { gateway_base_url: `http://sprite.internal/v1/gateway/${service}/conn_1` } });

export const failed: Ran = { code: 1, out: "" };
