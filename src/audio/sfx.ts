/**
 * Sound effects. Every clip was generated with ElevenLabs (see
 * public/sfx/README.md for the prompts) and is played through Web Audio so
 * that clips can overlap, loop and start without latency.
 */

export const SOUNDS = {
  key: { volume: 0.3 },
  carriage: { volume: 0.5 },
  reject: { volume: 0.4 },
  paper: { volume: 0.4 },
  stamp: { volume: 0.9 },
  sheep: { volume: 0.7 },
  bell: { volume: 0.5 },
  alarm: { volume: 0.4 },
  whistle: { volume: 0.5 },
  theremin: { volume: 0.5 },
  siren: { volume: 0.45 },
  nuke: { volume: 1 },
  redact: { volume: 0.6 },
  fuse: { volume: 0.25 },
} as const;

export type SoundName = keyof typeof SOUNDS;

interface Clip {
  readonly buffer: AudioBuffer;
  /** Seconds of silence to skip, so the sound lands on the frame that triggers it. */
  readonly start: number;
  /** Gain that brings the clip's peak to full scale, so the mix above is the only volume control. */
  readonly gain: number;
}

interface PlayOptions {
  /** Seconds from now. Lets one moment be scored as a short sequence. */
  readonly delay?: number;
  /** Playback speed. A little variation keeps repeated sounds from sounding stamped out. */
  readonly rate?: number;
}

/** Finds where a clip actually starts and how loud it gets. */
function measure(buffer: AudioBuffer): Pick<Clip, "start" | "gain"> {
  let peak = 0;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i] as number));
  }
  if (peak === 0) return { start: 0, gain: 1 };

  const threshold = peak * 0.05;
  let first = buffer.length;
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < first; i++) {
      if (Math.abs(samples[i] as number) >= threshold) {
        first = i;
        break;
      }
    }
  }
  // Keep a few milliseconds of run-up so the attack is not clipped into a click.
  const start = Math.max(0, first / buffer.sampleRate - 0.005);
  // Generated clips arrive at very different levels, some peaking near 0.05, so the ceiling is generous.
  return { start, gain: Math.min(20, 0.9 / peak) };
}

class SoundBoard {
  private context: AudioContext | null = null;
  private readonly clips = new Map<SoundName, Clip>();
  private enabled = true;
  private loading = false;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) void this.context?.suspend();
    else if (this.context) void this.context.resume();
  }

  /**
   * Browsers only allow audio after a tap or key press. Call this from one:
   * it creates the audio context and starts fetching every clip.
   */
  unlock(): void {
    if (!this.enabled) return;
    if (!this.context) {
      const Context = window.AudioContext;
      if (!Context) return;
      this.context = new Context();
    }
    if (this.context.state === "suspended") void this.context.resume();
    if (!this.loading) {
      this.loading = true;
      for (const name of Object.keys(SOUNDS) as SoundName[]) void this.load(name);
    }
  }

  private async load(name: SoundName): Promise<void> {
    const context = this.context;
    if (!context) return;
    try {
      const response = await fetch(`/sfx/${name}.mp3`);
      if (!response.ok) return;
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      this.clips.set(name, { buffer, ...measure(buffer) });
    } catch {
      // A missing or undecodable clip means one silent moment, nothing more.
    }
  }

  private source(name: SoundName, rate: number): { node: AudioBufferSourceNode; clip: Clip; gain: GainNode } | null {
    const context = this.context;
    const clip = this.clips.get(name);
    if (!this.enabled || !context || !clip || context.state !== "running") return null;
    const node = context.createBufferSource();
    node.buffer = clip.buffer;
    node.playbackRate.value = rate;
    const gain = context.createGain();
    gain.gain.value = SOUNDS[name].volume * clip.gain;
    node.connect(gain).connect(context.destination);
    return { node, clip, gain };
  }

  play(name: SoundName, { delay = 0, rate = 1 }: PlayOptions = {}): void {
    const voice = this.source(name, rate);
    if (!voice || !this.context) return;
    voice.node.start(this.context.currentTime + delay, voice.clip.start);
  }

  /**
   * Starts a looping clip that swells in over `fadeIn` seconds and returns
   * the function that stops it, or null if the clip cannot play yet.
   */
  loop(name: SoundName, fadeIn: number): (() => void) | null {
    const voice = this.source(name, 1);
    const context = this.context;
    if (!voice || !context) return null;
    const target = voice.gain.gain.value;
    voice.node.loop = true;
    voice.gain.gain.setValueAtTime(0, context.currentTime);
    voice.gain.gain.linearRampToValueAtTime(target, context.currentTime + fadeIn);
    voice.node.start();
    return () => {
      voice.gain.gain.cancelScheduledValues(context.currentTime);
      voice.gain.gain.setTargetAtTime(0, context.currentTime, 0.03);
      voice.node.stop(context.currentTime + 0.2);
    };
  }
}

export const sfx = new SoundBoard();
