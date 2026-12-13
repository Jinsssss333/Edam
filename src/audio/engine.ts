import { story } from "../content/approved-copy.json";
import { meter } from "./levels";
import { coordinates, transition, type Cycle } from "./trajectory";
import { testTone } from "./tone";
import { captionAt, parseCaptions, storyCues, type Cue } from "./captions";

export type Playback = "idle" | "loading" | "playing" | "paused" | "ended" | "left" | "right" | "file-error" | "error";
export type Source = "story" | "missing" | "network" | "invalid" | "local";
let sharedContext: AudioContext | undefined;

function graph(ctx: AudioContext) {
  const listener = ctx.listener;
  listener.positionX.value = listener.positionY.value = listener.positionZ.value = 0;
  listener.forwardX.value = listener.forwardY.value = listener.upX.value = listener.upZ.value = 0;
  listener.forwardZ.value = -1;
  listener.upY.value = 1;
  const panner = new PannerNode(ctx, {
    panningModel: "HRTF", distanceModel: "inverse", refDistance: 1, rolloffFactor: 1, positionZ: -1,
  });
  const master = ctx.createGain();
  const volume = ctx.createGain();
  master.gain.value = 0;
  const splitter = ctx.createChannelSplitter(2);
  const left = ctx.createAnalyser(), right = ctx.createAnalyser();
  panner.connect(volume);
  volume.connect(master);
  master.connect(ctx.destination);
  master.connect(splitter);
  splitter.connect(left, 0);
  splitter.connect(right, 1);
  const ears = ctx.createChannelMerger(2);
  ears.connect(volume);
  return { ctx, master, volume, panner, ears, left: meter(left), right: meter(right),
    disconnect: () => [master, volume, splitter, panner, ears].forEach(node => node.disconnect()) };
}

export class Player {
  private audio?: ReturnType<typeof graph>;
  private clip?: AudioBuffer;
  private node?: AudioScheduledSourceNode;
  private request?: AbortController;
  private generation = 0;
  private start = 0;
  private offset = 0;
  private origin = 0;
  private pausedPhase = 0;
  private from = 0;
  private until = 0;
  private refill?: number;
  private frame?: number;
  private status: Playback = "idle";
  private source?: Source;
  private volume = 0.8;
  private localCues: Cue[] = [];
  private captionGeneration = 0;
  private pausedForEar = false;

  getLocalTranscript(): string[] {
    return this.source === "local" ? this.localCues.map(cue => cue.text) : [];
  }

  async attachCaptions(file: File) {
    const clip = this.clip;
    if (this.source !== "local" || !clip) return;
    const generation = ++this.captionGeneration;
    try {
      const contents = await file.text();
      if (generation !== this.captionGeneration) return;
      this.localCues = parseCaptions(file.name, contents, clip.duration);
      return true;
    } catch (error) {
      if (generation !== this.captionGeneration) return;
      this.localCues = [];
      throw error;
    }
  }

  setVolume(value: number) {
    this.volume = value;
    if (this.audio) this.audio.volume.gain.setTargetAtTime(value, this.audio.ctx.currentTime, 0.015);
  }

  private clearSelection() {
    // Invalidate the previous recording before the first await. Failed or
    // cancelled replacements must never let Play replay somebody else's clip.
    this.clip = undefined;
    this.source = undefined;
    this.localCues = [];
    this.stop();
  }

  async useFile(file: File) {
    this.clearSelection();
    const generation = this.generation;
    this.set("loading");
    let ctx: AudioContext;
    try {
      ctx = sharedContext ??= new AudioContext();
      await ctx.resume();
    } catch {
      if (generation !== this.generation) return;
      this.set("error");
      return false;
    }
    if (generation !== this.generation) return;
    try {
      const bytes = await file.arrayBuffer();
      if (generation !== this.generation) return;
      const buffer = await ctx.decodeAudioData(bytes);
      if (generation !== this.generation) return;
      if (!buffer.length || !buffer.numberOfChannels) throw new Error("No audio samples");
      if (buffer.numberOfChannels === 1) {
        this.clip = buffer;
      } else {
        const mono = ctx.createBuffer(1, buffer.length, buffer.sampleRate);
        const out = mono.getChannelData(0);
        for (let c = 0; c < buffer.numberOfChannels; c++) {
          const samples = buffer.getChannelData(c);
          for (let i = 0; i < samples.length; i++) out[i] += samples[i] / buffer.numberOfChannels;
        }
        this.clip = mono;
      }
      this.source = "local";
      this.set("idle");
      return true;
    } catch {
      if (generation !== this.generation) return;
      this.set("file-error");
      return false;
    }
  }

  constructor(
    private moving: boolean, private cycle: Cycle,
    private update: (status: Playback, source?: Source) => void,
    private draw: (angle: number, left: number, right: number, caption:string) => void,
  ) {}

  private set(status: Playback) {
    this.status = status;
    this.update(status, this.source);
  }

  private async load(ctx: AudioContext, controller: AbortController) {
    const timer = window.setTimeout(() => controller.abort(), 4000);
    let source: Source = "network";
    try {
      const res = await fetch(story.audioSrc, {signal: controller.signal});
      if (res.ok) {
        const bytes = await res.arrayBuffer();
        source = "invalid";
        const decoded = await ctx.decodeAudioData(bytes);
        if (decoded.numberOfChannels === 1 && decoded.duration > 0)
          return {buffer: decoded, source: "story" as const};
      } else if (res.status === 404) source = "missing";
    } catch {
      // Stop replaces the request. Network and format failures use the local signal.
    } finally {
      clearTimeout(timer);
    }
    if (controller !== this.request) return;
    return {buffer: testTone(ctx), source};
  }

  private angle(time: number) {
    return transition(this.from, this.moving, time - this.origin, this.cycle);
  }

  private schedule = () => {
    const audio = this.audio;
    if (!audio || this.status !== "playing") return;
    const now = audio.ctx.currentTime;
    const {positionX: x, positionZ: z} = audio.panner;
    if (this.until < now) this.until = now;
    while (this.until < now + 0.65) {
      this.until += 0.01;
      const point = coordinates(this.angle(this.until));
      x.linearRampToValueAtTime(point.x, this.until);
      z.linearRampToValueAtTime(point.z, this.until);
    }
  };

  private paint = () => {
    if (!this.audio || !this.node) return;
    const {ctx, left, right} = this.audio;
    const now = ctx.currentTime;
    const playing = this.status === "playing";
    const cues = this.source==="story" ? storyCues : this.source==="local" ? this.localCues : [];
    this.draw(playing ? this.angle(now) : 0, left(), right(),
      playing ? captionAt(cues, this.offset + now - this.start) : "");
    this.frame = requestAnimationFrame(this.paint);
  };

  private anchor(time: number, angle: number) {
    if (!this.audio) return;
    const {positionX, positionZ} = this.audio.panner;
    const {x, z} = coordinates(angle);
    for (const param of [positionX, positionZ]) {
      if (typeof param.cancelAndHoldAtTime === "function") param.cancelAndHoldAtTime(time);
      else param.cancelScheduledValues(0);
    }
    positionX.setValueAtTime(x, time);
    positionZ.setValueAtTime(z, time);
    this.until = time;
  }

  configure(moving: boolean, cycle: Cycle) {
    const now = this.audio?.ctx.currentTime ?? 0;
    const position = this.angle(now);
    const phase = this.status === "paused" || this.pausedForEar ? this.pausedPhase : now - this.origin;
    if (moving !== this.moving) {
      this.from = position;
      this.pausedPhase = this.status === "playing" ? -0.8 : 0;
    } else this.pausedPhase = phase < 0 ? phase : (phase % this.cycle) * cycle / this.cycle;
    this.origin = now - this.pausedPhase;
    this.cycle = cycle;
    this.moving = moving;
    if (this.status === "playing") {
      this.anchor(now, position);
      this.schedule();
    }
  }

  retryRecording() {
    this.clearSelection();
    return this.play();
  }

  async play(ear?: "left" | "right") {
    if (ear && this.status === "playing") this.pause();
    const interrupted = this.status === "paused" || this.pausedForEar;
    this.pausedForEar = !!ear && interrupted;
    const resume = !ear && interrupted;
    this.release();
    const generation = this.generation;
    this.set("loading");
    try {
      // Both calls occur in the original button gesture, before the first await.
      const ctx = sharedContext ??= new AudioContext();
      await ctx.resume();
      if (generation !== this.generation) return;
      const audio = this.audio ??= graph(ctx);
      audio.volume.gain.cancelScheduledValues(0);
      audio.volume.gain.setValueAtTime(this.volume, ctx.currentTime);
      if (!ear && !this.clip) {
        const loaded = await this.load(ctx, this.request = new AbortController());
        if (!loaded || generation !== this.generation) return;
        this.clip = loaded.buffer;
        this.source = loaded.source;
      }
      if (ctx.state !== "running") throw new Error("Audio unavailable");

      const now = ctx.currentTime;
      const gain = audio.master.gain;
      gain.setValueAtTime(0, now);
      if (ear) {
        const oscillator = ctx.createOscillator();
        this.node = oscillator;
        oscillator.frequency.value = 440;
        oscillator.connect(audio.ears, 0, ear === "left" ? 0 : 1);
        gain.linearRampToValueAtTime(0.055, now + 0.06);
        gain.setValueAtTime(0.055, now + 0.65);
        gain.linearRampToValueAtTime(0, now + 0.8);
        oscillator.onended = () => {
          if (generation !== this.generation) return;
          if (!this.pausedForEar) return this.stop();
          this.release();
          this.pausedForEar = false;
          this.set("paused");
        };
        oscillator.start(now);
        oscillator.stop(now + 0.8);
        this.set(ear);
      } else {
        const node = ctx.createBufferSource();
        this.node = node;
        node.buffer = this.clip!;
        node.loop = this.source !== "story" && this.source !== "local";
        node.connect(audio.panner);
        node.onended = () => {
          if (generation === this.generation) {
            this.release();
            this.set("ended");
          }
        };
        if (!resume) this.offset = this.pausedPhase = 0;
        this.start = now;
        this.origin = now - this.pausedPhase;
        this.anchor(now, this.angle(now));
        gain.linearRampToValueAtTime(0.65, now + 0.06);
        this.set("playing");
        this.schedule();
        this.refill = window.setInterval(this.schedule, 200);
        node.start(now, this.offset);
      }
      this.paint();
    } catch {
      if (generation !== this.generation) return;
      this.release();
      this.set("error");
    }
  }

  pause() {
    if (!this.audio || this.status !== "playing") return;
    const now = this.audio.ctx.currentTime;
    this.offset = (this.offset + now - this.start) % this.clip!.duration;
    this.pausedPhase = now - this.origin;
    this.release();
    this.set("paused");
  }

  private release() {
    this.generation++;
    this.request?.abort();
    this.request = undefined;
    clearInterval(this.refill);
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    if (this.node) {
      this.node.onended = null;
      try { this.node.stop(); } catch { /* Source may not have started. */ }
      this.node.disconnect();
      this.node = undefined;
    }
    if (this.audio) {
      const {ctx, master} = this.audio;
      master.gain.cancelScheduledValues(0);
      master.gain.setValueAtTime(0, ctx.currentTime);
      this.anchor(ctx.currentTime, 0);
    }
    this.draw(0, 0, 0, "");
  }

  stop() {
    this.captionGeneration++;
    this.pausedForEar = false;
    this.release();
    this.offset = this.pausedPhase = 0;
    this.set("idle");
  }

  dispose() {
    this.captionGeneration++;
    this.release();
    this.audio?.disconnect();
  }
}
