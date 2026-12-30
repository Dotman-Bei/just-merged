/** The chapel's organ and bells, made in the browser, plus Dot's recordings. No sound files. */
export interface ChapelSound {
  /** Starts the organ, softly, until stopOrgan. Call from a click: browsers block sound before one. */
  startOrgan(): void;
  stopOrgan(): void;
  ringBells(): void;
  /** Plays one of Dot's lines. Resolves when it ends, is stopped, or can't play. */
  say(url: string): Promise<void>;
  hush(): void;
  setMuted(muted: boolean): void;
}

type Note = [frequency: number, beats: number];

// The opening of Wagner's Bridal Chorus (1850, public domain), over held chords.
const C4 = 261.63;
const F4 = 349.23;
const G4 = 392.0;
const A4 = 440.0;
const TUNE: Note[] = [[C4, 1], [F4, 0.75], [F4, 0.25], [F4, 2], [C4, 1], [G4, 0.75], [F4, 0.25], [F4, 2], [C4, 1], [F4, 0.75], [A4, 0.25], [A4, 2]];
const CHORD = [87.31, 130.81, 174.61];
const BEAT = 0.55;
const BELLS = [1046.5, 784, 880, 698.46];

export function createSound(context: AudioContext = new AudioContext()): ChapelSound {
  const master = context.createGain();
  master.connect(context.destination);
  let organ: GainNode | null = null;
  let loop: ReturnType<typeof setTimeout> | undefined;
  let voice: { stop(): void } | null = null;

  const tone = (to: AudioNode, frequency: number, start: number, length: number, level: number, type: OscillatorType, ring: boolean): void => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.02);
    if (!ring) gain.gain.setValueAtTime(level, start + Math.max(0.03, length - 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(to);
    oscillator.start(start);
    oscillator.stop(start + length + 0.05);
  };

  const playTune = (to: GainNode): void => {
    let at = context.currentTime + 0.05;
    const length = TUNE.reduce((sum, [, beats]) => sum + beats * BEAT, 0);
    for (const frequency of CHORD) tone(to, frequency, at, length, 0.05, "triangle", false);
    for (const [frequency, beats] of TUNE) {
      tone(to, frequency, at, beats * BEAT, 0.12, "triangle", false);
      tone(to, frequency * 2, at, beats * BEAT, 0.04, "sine", false);
      at += beats * BEAT;
    }
    loop = setTimeout(() => playTune(to), length * 1000);
  };

  const hush = (): void => voice?.stop();

  return {
    startOrgan() {
      if (organ) return;
      void context.resume();
      organ = context.createGain();
      organ.gain.value = 0.6;
      organ.connect(master);
      playTune(organ);
    },
    stopOrgan() {
      clearTimeout(loop);
      organ?.gain.setTargetAtTime(0, context.currentTime, 0.03);
      const silent = organ;
      organ = null;
      setTimeout(() => silent?.disconnect(), 300);
    },
    ringBells() {
      void context.resume();
      for (let i = 0; i < 12; i += 1) {
        const frequency = BELLS[i % BELLS.length] ?? 784;
        const at = context.currentTime + i * 0.28;
        // A bell's partials are not whole multiples, which is what makes it sound like metal.
        for (const [ratio, level] of [[1, 0.16], [2.76, 0.07], [5.4, 0.03]] as const) {
          tone(master, frequency * ratio, at, 1.8 / ratio, level, "sine", true);
        }
      }
    },
    say(url) {
      hush();
      return new Promise((resolve) => {
        let source: AudioBufferSourceNode | null = null;
        let over = false;
        const line = {
          stop(): void {
            if (over) return;
            over = true;
            source?.stop();
            if (voice === line) voice = null;
            resolve();
          },
        };
        voice = line;
        // Played through the same context as the organ. A tap has already started that one, and an
        // iPhone won't let a new audio element play outside a tap.
        const play = async (): Promise<void> => {
          const [buffer] = await Promise.all([
            fetch(url).then(async (response) => context.decodeAudioData(await response.arrayBuffer())),
            Promise.race([context.resume(), new Promise((done) => setTimeout(done, 500))]),
          ]);
          if (over) return;
          if (context.state !== "running") return line.stop();
          source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(master);
          source.onended = () => line.stop();
          source.start();
        };
        play().catch(() => line.stop());
      });
    },
    hush,
    setMuted(value) {
      master.gain.value = value ? 0 : 1;
    },
  };
}
