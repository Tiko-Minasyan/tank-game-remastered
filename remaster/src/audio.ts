import type { Cue } from "./model.ts";
// Original short oscillators. Game events are consumed once per update.
const tones: Record<Cue, [number, number, number, OscillatorType]> = {
  shot: [178, 47, 0.11, "triangle"],
  load: [922, 1320, 0.045, "sine"],
  hit: [290, 99, 0.09, "sawtooth"],
  destroy: [130, 16, 0.31, "sawtooth"],
  hurt: [90, 32, 0.22, "square"],
  alarm: [440, 820, 0.35, "triangle"],
  charge: [108, 440, 0.57, "sine"],
  lock: [1400, 1000, 0.075, "sine"],
  boom: [150, 24, 0.26, "triangle"],
  reward: [360, 980, 0.64, "sine"],
  phase: [520, 168, 0.65, "sawtooth"],
  ready: [730, 1160, 0.22, "sine"],
  shock: [290, 66, 0.14, "sawtooth"],
  blast: [86, 20, 0.43, "square"],
  shatter: [1720, 320, 0.16, "triangle"],
  break: [520, 1540, 0.12, "triangle"],
  breach: [185, 70, 0.48, "square"],
};
export class Mixer {
  enabled = true;
  ctx?: AudioContext;
  unlock() {
    if (!this.enabled || !window.AudioContext) return;
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume().catch(() => {});
    } catch {
      this.enabled = false;
    }
  }
  play(name: Cue) {
    const a = this.ctx;
    if (!this.enabled || a?.state !== "running") return;
    const [from, to, time, type] = tones[name];
    const s = a.createOscillator(),
      gain = a.createGain(),
      t = a.currentTime;
    s.type = type;
    s.frequency.setValueAtTime(from, t);
    s.frequency.exponentialRampToValueAtTime(to, t + time);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(
      type === "sine" || type === "triangle" ? 0.125 : 0.047,
      t + 0.005,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, t + time);
    s.connect(gain).connect(a.destination);
    s.start();
    s.stop(t + time + 0.01);
  }
  pause() {
    void this.ctx?.suspend().catch(() => {});
  }
}
