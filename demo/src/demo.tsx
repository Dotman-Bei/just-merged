/**
 * The video: eight scenes cut from one take, the title cards and the narration.
 * Footage times come from the take's own timeline. Waiting is cut out; nothing is sped up.
 */
import type { ReactNode } from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile } from "remotion";
import voice from "../public/voice/timings.json";
import registry from "../public/take/registry.json";
import take from "../public/take/timeline.json";
import { Caption, type Speaker } from "./captions";
import { ClockCard, EndCard, HookCard, TwoMoreCard } from "./cards";
import { type Framing, Framed, place } from "./shot";
import { C, useFonts } from "./theme";

export const FPS = 30;
const f = (seconds: number) => Math.round(seconds * FPS);

const frames = { ...take.frames, ...registry } as unknown as Record<string, Framing>;
type Mark = keyof typeof take.marks;
/** Seconds into the footage at which something happened. */
const at = (mark: Mark) => (take.marks[mark] - take.marks.firstFrame) / 1000;

/** Where each sound starts inside the page's recording, found by matching Dot's own files against it. */
const PAGE = { blood: 0, objection: 8.2, reply: 22.73, bells: 31.2, pronounced: 32.63 };

type Shot = { seconds: number; picture: ReactNode };
type Sound = { src: string; at: number; from?: number; seconds: number; volume: number };
type Words = { speaker: Speaker; from: number; to: number; text: string };
type Scene = { id: string; shots: Shot[]; sounds: Sound[]; captions: Words[] };

/** A stretch of the take, from `from` seconds, framed on one thing. */
const footage = (from: number, seconds: number, frame: string): Shot => {
  const where = place(frames[frame]!);
  return {
    seconds,
    picture: (
      <div style={where.window}>
        <OffthreadVideo muted src={staticFile("take/video.mp4")} trimBefore={f(from)} style={where.picture} />
      </div>
    ),
  };
};

const still = (src: string, frame: string | Framing, seconds: number): Shot => ({
  seconds,
  picture: <Framed src={src} {...(typeof frame === "string" ? frames[frame]! : frame)} />,
});

/** The words in Box, close up on the document's own white, without the half lines at the edges. */
const box = (name: "box-top" | "box-bottom", y: number, top: number, bottom: number, seconds: number): Shot => ({
  seconds,
  picture: (
    <AbsoluteFill style={{ background: C.white }}>
      <Framed src={`take/${name}.png`} {...frames[name]!} x={12} y={y} w={440} clip={{ x: 0, y: top, w: 600, h: bottom - top }} />
    </AbsoluteFill>
  ),
});

const card = (node: ReactNode, seconds: number): Shot => ({ seconds, picture: node });

const page = (at_: number, from: number, seconds: number): Sound => ({ src: "take/page.wav", at: at_, from, seconds, volume: 0.9 });

/** A narration line. `lead` trims the silence Kokoro leaves before the first word. */
const narrate = (id: keyof typeof voice, lead: number): Sound => ({ src: `voice/${id}.wav`, at: 0, from: lead, seconds: voice[id].seconds - lead, volume: id === "visitor" ? 1.6 : 2 });

/** The narration's captions: each phrase appears with its first word and leaves after its last. */
function phrases(id: keyof typeof voice, lead: number, chunks: string[]): Words[] {
  const words = voice[id].words;
  let next = 0;
  const timed = chunks.map((text) => {
    const first = next;
    next += text.split(" ").length;
    return { speaker: "narrator" as const, from: Math.max(0, words[first]!.start - lead - 0.05), to: words[next - 1]!.end - lead + 0.25, text };
  });
  return timed.map((c, i) => ({ ...c, to: Math.min(c.to, timed[i + 1]?.from ?? c.to) }));
}

const dot = (from: number, to: number, text: string): Words => ({ speaker: "dot", from, to, text });

const door = { from: at("click.start") - 1.55, seconds: 1.7 };
const blood = { from: at("blood.start") + 0.31, seconds: 7.2 };
// The screen reaches the picture a moment after the page reports it.
const ask = { from: at("objection.start") + 0.12, seconds: 10.25 };
const hold = { from: at("say") - 0.35, seconds: 2.35 };
const reply = { from: at("reply.start"), seconds: 3.95 };
const bellsOnly = PAGE.pronounced - PAGE.bells;

export const SCENES: Scene[] = [
  {
    id: "S1",
    shots: [card(<HookCard />, 5.7)],
    sounds: [narrate("S1", 0.2)],
    captions: phrases("S1", 0.2, ["Two files, both FINAL.", "One says dinner’s at six.", "The other says seven thirty."]),
  },
  {
    id: "S2",
    shots: [footage(door.from, door.seconds, "door"), footage(blood.from, blood.seconds, "blood")],
    sounds: [narrate("S2", 0.25), page(door.seconds, PAGE.blood, blood.seconds)],
    captions: phrases("S2", 0.25, ["So we’re marrying them."]),
  },
  {
    id: "S3",
    shots: [
      footage(ask.from, 2.8, "objection"),
      footage(ask.from + 2.8, 3.2, "older"),
      footage(ask.from + 6, ask.seconds - 6, "newer"),
      footage(hold.from, hold.seconds, "listening"),
      footage(reply.from, 2, "heard"),
      footage(reply.from + 2, reply.seconds - 2, "objection"),
    ],
    sounds: [
      page(0, PAGE.objection, ask.seconds),
      { ...narrate("visitor", 0), at: ask.seconds + at("say") - hold.from },
      page(ask.seconds + hold.seconds, PAGE.reply, reply.seconds),
    ],
    captions: [
      dot(0.05, 2.8, "Speak now and choose your time."),
      dot(2.8, 6, "Potluck FINAL says dinner is at 6:00,"),
      dot(6, 10.2, "and FINAL (1) says 7:30."),
      { speaker: "you", from: ask.seconds + 0.55, to: ask.seconds + hold.seconds, text: "Seven thirty." },
      dot(ask.seconds + hold.seconds + 0.15, ask.seconds + hold.seconds + 2.7, "Sleeping in and showing up late,"),
      dot(ask.seconds + hold.seconds + 2.75, ask.seconds + hold.seconds + reply.seconds, "I love your style."),
    ],
  },
  {
    id: "S4",
    shots: [card(<TwoMoreCard />, 2.1)],
    sounds: [narrate("S4", 0.25)],
    captions: phrases("S4", 0.25, ["Two more fights.", "Two taps."]),
  },
  {
    id: "S5",
    // The bells ring, then the cut skips the half second before Dot's mouth moves.
    shots: [footage(at("married") + 0.05, bellsOnly, "married"), footage(at("pronounced.start"), 5.8, "married")],
    sounds: [page(0, PAGE.bells, bellsOnly + 5.8)],
    captions: [],
  },
  {
    id: "S6",
    shots: [footage(at("filed") - 0.2, 0.9, "filed"), box("box-top", 22, 22, 232, 1.3), box("box-bottom", 100, 116, 300, 2.3)],
    sounds: [narrate("S6", 0.2)],
    captions: phrases("S6", 0.2, ["One file, filed in Box.", "The nut allergy survived."]),
  },
  {
    id: "S7",
    shots: [card(<ClockCard />, 1.35), still("take/agent.png", "agent", 2.65), still("take/owner.png", "owner", 4.4)],
    sounds: [narrate("S7", 0.25)],
    captions: phrases("S7", 0.25, ["Wednesday at eight,", "it married a shopping list on its own.", "The gift swap argued about money,", "so it waited for its owner."]),
  },
  {
    id: "S8",
    shots: [card(<EndCard />, 3.7)],
    sounds: [narrate("S8", 0.1)],
    captions: phrases("S8", 0.1, ["Just Merged.", "Two walk in. One walks out."]),
  },
];

const length = (scene: Scene) => scene.shots.reduce((sum, shot) => sum + f(shot.seconds), 0);
export const DURATION = SCENES.reduce((sum, scene) => sum + length(scene), 0);

const SceneView = ({ scene }: { scene: Scene }) => {
  let start = 0;
  return (
    <AbsoluteFill style={{ background: C.yellow }}>
      {scene.shots.map((shot, i) => {
        const from = start;
        start += f(shot.seconds);
        return (
          <Sequence key={i} from={from} durationInFrames={f(shot.seconds)} premountFor={FPS}>
            <AbsoluteFill style={{ background: C.yellow }}>{shot.picture}</AbsoluteFill>
          </Sequence>
        );
      })}
      {scene.sounds.map((sound, i) => {
        const frames_ = f(sound.seconds);
        return (
          <Sequence key={`a${i}`} from={f(sound.at)} durationInFrames={frames_}>
            {/* A short fade at both ends, so no cut clicks. */}
            <Audio src={staticFile(sound.src)} trimBefore={f(sound.from ?? 0)} volume={(frame) => sound.volume * Math.min(1, (frame + 1) / 3, (frames_ - frame) / 6)} />
          </Sequence>
        );
      })}
      {scene.captions.map((c, i) => (
        <Sequence key={`c${i}`} from={f(c.from)} durationInFrames={Math.max(1, f(c.to) - f(c.from))}>
          <Caption speaker={c.speaker} text={c.text} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

export const Demo = () => {
  useFonts();
  let start = 0;
  return (
    <AbsoluteFill>
      {SCENES.map((scene) => {
        const from = start;
        start += length(scene);
        return (
          <Sequence key={scene.id} name={scene.id} from={from} durationInFrames={length(scene)}>
            <SceneView scene={scene} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
