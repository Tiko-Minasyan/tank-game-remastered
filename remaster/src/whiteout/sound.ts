// One bank for the browser and the deterministic video mix. All waveforms,
// percussion, motor beds, envelopes, pitches and patterns are original.
import type { Mission } from "./mission.ts";
export const rate = 24000;
const wave = (n: number) => new Float32Array(Math.ceil(n * rate));
const pi = Math.PI * 2;
function stream(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
}
function blend(a: Float32Array, b: Float32Array, time: number, gain = 1) {
  const off = Math.round(time * rate);
  for (let i = 0; i < b.length && off + i < a.length; i++)
    a[off + i] += gain * b[i];
}
function tone(
  a: Float32Array,
  at: number,
  vol: number,
  len: number,
  f: number,
  end = f,
  attack = 0.003,
  dirt = 0,
  decay = 5,
) {
  const s = Math.round(rate * at),
    total = Math.floor(len * rate);
  let phase = 0;
  for (let i = 0; i < total && s + i < a.length; i++) {
    const u = i / total;
    phase += (pi * (end + (f - end) * Math.exp(-u * 10))) / rate;
    const sax =
      Math.sin(phase) +
      dirt *
        (Math.sin(2 * phase + 0.38) * 0.45 +
          Math.sin(3 * phase) * 0.49 +
          Math.sin(5 * phase) * 0.24);
    a[s + i] +=
      vol *
      Math.tanh(sax * (1 + dirt * 2)) *
      Math.exp(-u * decay) *
      Math.min(1, i / (rate * attack), (1 - u) * 25);
  }
}
function wash(
  a: Float32Array,
  at: number,
  vol: number,
  len: number,
  lo: number,
  hi: number,
  attack = 0.001,
  seed = 1,
) {
  const s = Math.round(rate * at),
    r = stream(seed),
    total = len * rate;
  let x = 0,
    y = 0;
  for (let i = 0; i < total && s + i < a.length; i++) {
    const z = r();
    x += (z - x) * lo;
    y += (z - y) * hi;
    a[s + i] +=
      (y - x) *
      vol *
      Math.exp((-5 * i) / total) *
      Math.min(1, i / (rate * attack));
  }
}
function tail(a: Float32Array, amount: number) {
  for (const offset of [1423, 3061, 5107])
    for (let j = offset; j < a.length; j++) a[j] += a[j - offset] * amount;
  return a;
}
export type Clip =
  | "cannon"
  | "shell"
  | "detonate"
  | "ricochet"
  | "split"
  | "click"
  | "hit"
  | "hiss"
  | "feed"
  | "alarm"
  | "slide"
  | "power"
  | "horn"
  | "lock"
  | "fracture"
  | "ice"
  | "blast"
  | "surge"
  | "burn"
  | "music"
  | "win";
function impact(load: number, pitch: number) {
  const a = wave(1.62);
  wash(a, 0, 0.65, 0.096, 0.06, 0.9);
  wash(a, 0.004, 1.36, 0.6, 0.01, 0.16, 0.005, 12);
  wash(a, 0.01, 1.6, 1.34, 0.003, 0.04, 0.028, 21);
  tone(a, 0, 0.69, 0.28, 170 * pitch, 48 * pitch, 0.001, 0.38);
  tone(a, 0.006, 0.41, 0.62, 100 * pitch, 37 * pitch, 0.007, 0.4);
  for (let i = 0; i < 7; i++) {
    const n = i / 7;
    wash(
      a,
      load * (0.07 + n * n * 0.38),
      0.21,
      0.09,
      0.21,
      0.75,
      0.0015,
      i * 41,
    );
    tone(
      a,
      load * (0.07 + n * n * 0.38),
      0.072,
      0.12,
      680 + i * 183,
      435 + i * 316,
      0.001,
      0.21,
    );
  }
  return tail(a, 0.18);
}
function metal(pitch: number) {
  const a = wave(0.48);
  for (const dt of [0, 0.032]) {
    wash(a, dt, 0.48, 0.077, 0.09, 0.93);
    for (const n of [1, 1.42, 2.63, 3.35, 4.1]) {
      tone(a, dt, 0.17 / n, 0.26, pitch * n, pitch * n * 0.86, 0.0008, 0.4);
    }
  }
  return tail(a, 0.13);
}
function score() {
  const a = wave(45);
  // 20 bars at 106 2/3 bpm. The first five bars build up to the reveal.
  const beat = 0.5625;
  const kick = wave(0.6),
    snare = wave(0.6),
    hat = wave(0.18),
    clang = metal(158);
  tone(kick, 0, 0.82, 0.43, 172, 43, 0.0008, 0.34);
  wash(kick, 0, 0.58, 0.034, 0.15, 0.86);
  tone(snare, 0, 0.51, 0.21, 222, 147, 0.0005, 0.28);
  wash(snare, 0, 0.78, 0.36, 0.17, 0.98);
  wash(hat, 0, 0.55, 0.133, 0.59, 1);
  const roots = [
    0, 0, -2, 3, 0, 0, 0, -2, 3, 0, 0, 3, -2, 5, 0, 0, 0, -2, 3, 0,
  ];
  const hz = (s: number) => 55 * 2 ** (s / 12);
  const wind = stream(8);
  let filter = 0;
  for (let i = 0; i < a.length; i++) {
    filter += 0.008 * (wind() - filter);
    a[i] = filter * 0.48;
  }
  for (let bar = 0; bar < 20; bar++) {
    const pos = bar * beat * 4,
      base = roots[bar],
      low = hz(base);
    tone(a, pos, 0.19, 2.5, low * 0.996, low, 0.19, 0.28, 1.6);
    tone(a, pos, 0.12, 2.18, low * 3, low * 3.016, 0.44, 0.49, 1.3);
    tone(a, pos, 0.09, 2.5, low * 4.015, low * 3.993, 0.35, 0.12, 1.3);
    const section = bar < 5 ? 0 : bar < 10 ? 1 : bar < 15 ? 2 : 3;
    for (let n = 0; n < 16; n++) {
      const time = pos + (n * beat) / 4;
      if (
        n === 0 ||
        (section && [6, 10].includes(n)) ||
        (section > 1 && n === 3) ||
        (!section && n === 8)
      )
        blend(a, kick, time, 0.7);
      if ((section && n === 8) || (!section && n === 12))
        blend(a, snare, time, 0.48);
      if (n === 0 || n === 7 || n === 14) blend(a, clang, time, 0.24);
      if ((section > 1 || n % 2 === 0) && bar > 1)
        blend(a, hat, time, n % 4 === 2 ? 0.29 : 0.12);
      if (!(n % 2) || (section === 3 && n % 4 === 3)) {
        const pitch = low * (n === 6 || n === 12 ? 2 : 1);
        tone(a, time, 0.245, 0.31, pitch * 1.039, pitch, 0.008, 0.74, 4);
        tone(a, time, 0.078, 0.22, pitch * 4.04, pitch * 4, 0.02, 0.48);
      }
      if (bar >= 2 && n % 2 === 0) {
        const phrase =
          bar % 2 ? [7, 0, 3, 7, 12, 7, 15, 12] : [0, 7, 12, 7, 0, 3, 12, 7];
        const note = hz(24 + phrase[n / 2] + base);
        tone(a, time, 0.074, 0.34, note, note * 0.997, 0.008, 0.63);
        tone(a, time + 0.21, 0.044, 0.48, note, note * 1.003, 0.012, 0.27);
      }
    }
    if (bar === 4 || bar === 9 || bar === 14) {
      for (let i = 0; i < 8; i++)
        blend(a, snare, pos + beat * (3 + i / 8), 0.09 + 0.035 * i);
      wash(a, pos + beat * 2, 0.46, 2.6, 0.08, 0.55, 1.07);
    }
    if (bar >= 5 && bar < 18 && bar % 2) {
      const chord = bar % 4 === 1 ? [12, 19] : [15, 22];
      for (const pitch of chord) {
        const f = hz(pitch);
        tone(a, pos, 0.2, 2.55, f * 0.97, f, 0.09, 1.2, 2.75);
        tone(a, pos + 0.04, 0.13, 2.6, f, f * 1.014, 0.13, 0.9, 2.9);
      }
    }
  }
  return tail(a, 0.125);
}
export function bank(): Record<Clip, Float32Array> {
  const split = impact(0.32, 1.36),
    detonate = impact(1, 0.76),
    shell = impact(0.23, 1.92),
    cannon = impact(0.7, 0.98);
  const lock = wave(0.5),
    ice = wave(0.95),
    horn = wave(2.4),
    power = wave(1.25),
    slide = wave(0.71),
    burn = wave(0.22),
    surge = wave(2),
    win = wave(3.9);
  for (const t of [0, 0.127]) tone(lock, t, 0.35, 0.17, 990, 790, 0.002, 0.26);
  for (let i = 0; i < 23; i++)
    tone(
      ice,
      0.00068 * i * i,
      0.17,
      0.28,
      1640 + i * 108,
      840 + i * 42,
      0.001,
      0.08,
    );
  wash(ice, 0, 0.43, 0.24, 0.12, 0.9);
  for (const f of [57, 85.6, 113, 114.6])
    tone(horn, 0, 0.37, 2.3, f * 0.87, f, 0.18, 1.1, 2.8);
  for (const f of [105, 211, 214])
    tone(power, 0, 0.22, 1.2, f, f * 2, 0.23, 0.62, 2.1);
  wash(slide, 0, 0.64, 0.7, 0.022, 0.44, 0.065);
  blend(slide, metal(245), 0.34, 0.73);
  tone(slide, 0, 0.3, 0.5, 153, 92, 0.009, 0.71);
  wash(burn, 0, 0.78, 0.2, 0.025, 0.26, 0.017);
  wash(surge, 0, 2, 1.9, 0.005, 0.063, 0.11);
  for (let i = 0; i < 22; i++) blend(surge, metal(118), i * 0.056, 0.15);
  for (const [i, n] of [0, 7, 12, 15, 19].entries())
    tone(
      win,
      i * 0.125,
      0.19,
      2.75,
      110 * 2 ** (n / 12),
      110 * 2 ** (n / 12),
      0.18,
      0.65,
      2.7,
    );
  return {
    music: score(),
    cannon,
    shell,
    detonate,
    split,
    lock,
    alarm: lock,
    ice,
    horn: tail(horn, 0.23),
    power,
    slide,
    burn,
    surge,
    win: tail(win, 0.23),
    hiss: slide,
    blast: impact(0.88, 0.65),
    hit: metal(189),
    feed: metal(1190),
    fracture: ice,
    click: metal(496),
    ricochet: metal(660),
  };
}
export type AudioHit = [Clip, number, number];
export function sounds(m: Mission, t: number): AudioHit[] {
  const result: AudioHit[] = [];
  const add = (id: Clip, v: number, x = 675) =>
    result.push([id, v, (x - 675) / 860]);
  if (t === 1) add("music", 0.28);
  if (m.won && t - m.w.tick > 0) {
    const q = t - m.w.tick;
    if (q < 105 && q % 18 === 0)
      add("detonate", 0.5, m.hull!.x + Math.sin(q * 1.14) * 352);
    if (q === 105) add("blast", 0.82);
    if (q === 124) add("win", 0.51);
  }
  if (t !== m.w.tick) return result;
  for (const e of m.w.events) {
    const x = e.x;
    switch (e.kind) {
      case "shot":
        add("shell", 0.36, x);
        break;
      case "load":
        add("feed", 0.13, x);
        break;
      case "boom":
        add("cannon", 0.61, x);
        break;
      case "hit":
        add("ricochet", 0.16, x);
        break;
      case "destroy":
        add("split", 0.42, x);
        break;
      case "blast":
      case "breach":
        add("detonate", 0.56, x);
        break;
      case "hurt":
        add("hit", 0.55, x);
        break;
      case "shatter":
        add("ice", 0.38, x);
        break;
      case "lock":
        add("lock", 0.53);
        break;
      case "ready":
        add("power", 0.2);
        break;
    }
  }
  for (const e of m.marks) {
    switch (e.kind) {
      case "shutter":
        add("slide", 0.46, e.x);
        break;
      case "jam":
      case "unlock":
        add("ice", 0.43, e.x);
        break;
      case "salvo":
        add("cannon", 0.37, e.x);
        break;
      case "advance":
      case "arrival":
        add("horn", 0.42);
        break;
      case "transfer":
        add("power", 0.24, e.x);
        break;
      case "stop":
        if (m.advanceBy > 0) add("surge", 0.54);
        break;
      case "shutdown":
        add("blast", 0.51, e.x);
        break;
      case "launch":
        add("hiss", 0.43, e.x);
        break;
    }
  }
  if (t % 6 === 0 && m.w.player.boosting) add("burn", 0.16, m.w.player.x);
  if (t % 9 === 0 && m.w.player.x !== m.w.player.px)
    add("click", 0.044, m.w.player.x);
  if (m.hull && m.hull.fireAt - m.hull.age === 32) add("alarm", 0.31, m.hull.x);
  return result;
}
export class AudioBus {
  enabled = true;
  ctx?: AudioContext;
  buffers = new Map<Clip, AudioBuffer>();
  gain?: GainNode;
  private active = new Set<AudioBufferSourceNode>();
  song?: AudioBufferSourceNode;
  unlock() {
    if (!this.enabled || !window.AudioContext) return;
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      const g = (this.gain = ctx.createGain()),
        comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -9;
      comp.ratio.value = 6;
      g.gain.value = 0.72;
      g.connect(comp).connect(ctx.destination);
      const samples = bank();
      for (const id of Object.keys(samples) as Clip[]) {
        const source = samples[id],
          b = ctx.createBuffer(1, source.length, rate);
        b.getChannelData(0).set(source);
        this.buffers.set(id, b);
      }
    }
    void this.ctx.resume().catch(() => {});
  }
  reset() {
    this.stopMusic();
    for (const source of this.active) source.stop();
    this.active.clear();
    if (this.ctx && this.gain) {
      this.gain.gain.value = 0.72;
    }
  }
  stopMusic() {
    this.song?.stop();
    this.song = undefined;
  }
  pause() {
    void this.ctx?.suspend().catch(() => {});
  }
  toggle(t: number) {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.pause();
      this.reset();
    } else {
      this.unlock();
      if (t > 0 && t < 2700) this.play(["music", 0.28, 0], t / 60);
    }
  }
  play([kind, level, pan]: AudioHit, offset = 0) {
    const c = this.ctx;
    if (!this.enabled || !this.gain || !c) return;
    const source = c.createBufferSource(),
      gain = c.createGain(),
      p = c.createStereoPanner();
    source.buffer = this.buffers.get(kind)!;
    gain.gain.value = level;
    p.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(gain).connect(p).connect(this.gain);
    this.active.add(source);
    source.onended = () => this.active.delete(source);
    source.start(0, offset);
    if (kind === "music") {
      this.song?.stop();
      this.song = source;
    }
  }
}
