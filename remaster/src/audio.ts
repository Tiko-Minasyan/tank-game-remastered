import type { World } from "./model.ts";
import { samples, cues, musicLevel } from "./cues.ts";
import type { Sample } from "./cues.ts";

export class Mixer {
  enabled = true;
  private ctx?: AudioContext;
  private bus?: GainNode;
  private score?: GainNode;
  private track?: AudioBufferSourceNode;
  private clips = new Map<string, AudioBuffer>();
  private active = new Set<AudioBufferSourceNode>();
  private gainTarget = 0.16;
  unlock() {
    if (!this.enabled || !window.AudioContext) return;
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext());
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -10;
        compressor.ratio.value = 7;
        this.bus = ctx.createGain();
        this.bus.connect(compressor).connect(ctx.destination);
        this.score = ctx.createGain();
        this.score.gain.value = 0.16;
        this.score.connect(this.bus);
        const data = JSON.parse(
          document.getElementById("samples")!.textContent!,
        );
        for (const key of samples) {
          const bytes = Uint8Array.from(atob(data[key]), (char) =>
            char.charCodeAt(0),
          );
          void ctx
            .decodeAudioData(bytes.buffer)
            .then((clip) => this.clips.set(key, clip))
            .catch(() => {});
        }
      }
      void this.ctx.resume().catch(() => {});
    } catch {
      this.enabled = false;
    }
  }
  update(w: World) {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.score || !this.bus) return;
    if (!this.track && this.clips.has("ice")) {
      const player = (this.track = ctx.createBufferSource());
      player.buffer = this.clips.get("ice")!;
      player.connect(this.score);
      player.loop = true;
      player.start(0, (w.tick / 60) % player.buffer.duration);
    }
    const gain = musicLevel(w);
    if (this.gainTarget !== gain) {
      this.gainTarget = gain;
      this.score.gain.setTargetAtTime(gain, ctx.currentTime, 0.18);
    }
    for (const hit of cues(w)) this.play(...hit);
  }
  private play(name: Sample, level: number, pitch: number, pan: number) {
    const ctx = this.ctx,
      clip = this.clips.get(name);
    if (!ctx || !this.bus || !clip) return;
    const s = ctx.createBufferSource(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner();
    s.buffer = clip;
    s.playbackRate.value = pitch;
    g.gain.value = level;
    p.pan.value = Math.max(-1, Math.min(1, pan));
    s.connect(g).connect(p).connect(this.bus);
    this.active.add(s);
    s.onended = () => this.active.delete(s);
    s.start();
  }
  stopMusic() {
    this.track?.stop();
    this.track = undefined;
  }
  stop() {
    this.stopMusic();
    for (const s of this.active) s.stop();
    this.active.clear();
  }
  pause() {
    void this.ctx?.suspend().catch(() => {});
  }
}
