import { type CoupleContent, linesOf, LOBBY } from "@jm/content/couples";
import type { Pair } from "@jm/merge/wedding";
import type { CoupleCard } from "@jm/shared/api";
import { type Ceremony, ceremonyFor } from "@jm/shared/ceremony";
import type { DotContext } from "@jm/shared/dot";
import { changeFacts } from "@jm/shared/facts";

export interface LobbyCouple {
  content: CoupleContent;
  pair: Pair;
  ceremony: Ceremony;
}

const open = (content: CoupleContent): LobbyCouple => {
  const pair: Pair = {
    title: content.title,
    names: { older: content.olderName, newer: content.newerName },
    ...linesOf(content),
  };
  return { content, pair, ceremony: ceremonyFor(content.id, pair) };
};

export const lobby: ReadonlyMap<string, LobbyCouple> = new Map(LOBBY.map((content) => [content.id, open(content)]));

export const cards = (): CoupleCard[] =>
  [...lobby.values()].map(({ content, pair }) => ({ id: content.id, title: content.title, names: pair.names }));

export const dotContext = ({ content, pair, ceremony }: LobbyCouple): DotContext => ({
  ceremony,
  olderLines: pair.older.map((line) => line.text),
  newerLines: pair.newer.map((line) => line.text),
  facts: changeFacts(pair.names, content.olderModified, content.newerModified),
});
