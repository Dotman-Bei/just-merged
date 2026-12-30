import { AbsoluteFill, Composition, getInputProps, Still } from "remotion";
import { Caption, type Speaker } from "./captions";
import { ClockCard, EndCard, HookCard, TwoMoreCard } from "./cards";
import { Demo, DURATION, FPS } from "./demo";
import { type Framing, Preview } from "./shot";
import { useFonts } from "./theme";

type Frames = Record<string, Framing & { src: string }>;

const CARDS = { hook: HookCard, twoMore: TwoMoreCard, clock: ClockCard, end: EndCard };

/** One storyboard still. Remotion passes these as JSON, so a card travels by name. */
const Board = ({ card, frame, caption }: { card?: keyof typeof CARDS; frame?: string; caption?: [Speaker, string] }) => {
  const Card = card ? CARDS[card] : null;
  useFonts();
  const { frames = {} } = getInputProps() as { frames?: Frames };
  return (
    <AbsoluteFill>
      {Card ? <Card /> : frame && frames[frame] ? <Preview {...frames[frame]} /> : null}
      {caption && <Caption speaker={caption[0]} text={caption[1]} />}
    </AbsoluteFill>
  );
};

const BOARDS: Record<string, Parameters<typeof Board>[0]> = {
  "01-hook": { card: "hook", caption: ["narrator", "Two files, both FINAL."] },
  "02-door": { frame: "door", caption: ["narrator", "So we’re marrying them."] },
  "03-blood": { frame: "blood" },
  "04-objection": { frame: "objection", caption: ["dot", "Speak now and choose your time."] },
  "05-older": { frame: "older", caption: ["dot", "Potluck FINAL says dinner is at 6:00,"] },
  "06-newer": { frame: "newer", caption: ["dot", "and FINAL (1) says 7:30."] },
  "07-speak": { frame: "listening", caption: ["you", "Seven thirty."] },
  "08-heard": { frame: "heard" },
  "09-two-more": { card: "twoMore", caption: ["narrator", "Two more fights. Two taps."] },
  "10-married": { frame: "married" },
  "11-box-time": { frame: "box-top", caption: ["narrator", "One file, filed in Box."] },
  "12-box-nuts": { frame: "box-bottom", caption: ["narrator", "The nut allergy survived."] },
  "13-clock": { card: "clock", caption: ["narrator", "Wednesday at eight,"] },
  "14-agent": { frame: "agent", caption: ["narrator", "it married a shopping list on its own."] },
  "15-owner": { frame: "owner", caption: ["narrator", "The gift swap argued about money,"] },
  "16-end": { card: "end", caption: ["narrator", "Two walk in. One walks out."] },
};

export const Root = () => (
  <>
    <Composition id="Demo" component={Demo} width={1920} height={1080} fps={FPS} durationInFrames={DURATION} />
    {Object.entries(BOARDS).map(([id, props]) => (
      <Still key={id} id={id} component={Board} width={1920} height={1080} defaultProps={props} />
    ))}
  </>
);
