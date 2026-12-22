import { line, glow, disk, polygon } from "../art.ts";
import type { C } from "../art.ts";
import { clamp } from "../model.ts";
import type { Mission } from "./mission.ts";

export const noise = (i: number) => {
  const v = Math.sin(74.358 * i + 57.111) * 15007.83;
  return v - Math.floor(v);
};
export const tau = Math.PI * 2;
export function layer(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}
// Small precomputed turbulent textures, then ballistic particles per event.
// No rendering randomness can enter the gameplay streams.
function puff(kind: "soot" | "ash" | "flare", seed: number) {
  const c = layer(112, 112),
    data = c.createImageData(112, 112);
  function value(x: number, y: number, n: number) {
    const X = Math.floor(x),
      Y = Math.floor(y),
      a = x - X,
      b = y - Y;
    const at = (dx: number, dy: number) =>
      noise(X + dx + 183 * (Y + dy) + seed * 111 + n);
    return (
      ((1 - a) * at(0, 0) + a * at(1, 0)) * (1 - b) +
      ((1 - a) * at(0, 1) + a * at(1, 1)) * b
    );
  }
  for (let y = 0; y < 112; y++)
    for (let x = 0; x < 112; x++) {
      const o = 4 * (y * 112 + x),
        r = Math.hypot(x - 56, y - 56) / 56;
      const d =
        value(x / 22, y / 22, 0) * 0.52 +
        value(x / 10, y / 10, 9) * 0.25 +
        value(x / 5, y / 5, 3) * 0.14 +
        value(x / 2, y / 2, 2) * 0.09;
      const a =
        clamp((1 - r + (d - 0.54) * 0.9) * 1.35, 0, 1) * clamp(5 - 5 * r, 0, 1);
      const k = kind === "ash" ? 138 : 8;
      const light = k + Math.max(0, d * 100 + (56 - x - y * 0.55) * 0.55);
      const heat = a * 0.35 + d * 0.85;
      data.data.set(
        kind === "flare"
          ? [
              Math.max(85, heat * 355),
              Math.max(18, heat * 425 - 146),
              Math.max(3, heat * 500 - 333),
              255 * a,
            ]
          : [light, light + 5, light + 10, 235 * a],
        o,
      );
    }
  c.putImageData(data, 0, 0);
  return c.canvas;
}
type Particle = {
  t: number;
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: string;
  r: number;
  seed: number;
};
export class Effects {
  private cloud = Array.from({ length: 3 }, (_, i) => puff("soot", i));
  private vapor = puff("ash", 8);
  private flame = [puff("flare", 18), puff("flare", 9)];
  private debris: Particle[] = [];
  ground = layer(1350, 600);
  shake = 0;
  reset() {
    this.debris = [];
    this.ground.clearRect(0, 0, 1350, 600);
    this.shake = 0;
  }
  private add(
    kind: string,
    t: number,
    x: number,
    y: number,
    r: number,
    vx = 0,
    vy = 0,
    life = 60,
  ) {
    this.debris.push({
      kind,
      x,
      y,
      r,
      t,
      vx,
      vy,
      life,
      seed: noise(t + x * 34 + y * 15 + r * 52 + vx),
    });
  }
  private sparks(
    t: number,
    x: number,
    y: number,
    count: number,
    speed: number,
    kind = "spark",
  ) {
    for (let j = 0; j < count; j++) {
      const a = noise(x + t + j) * tau,
        v = speed * (0.28 + 0.8 * noise(y + t - j));
      this.add(
        kind,
        t,
        x,
        y,
        1 + noise(j + t) * 1.8,
        Math.cos(a) * v,
        Math.sin(a) * v,
        10 + noise(j + 8) * 24,
      );
    }
  }
  blast(t: number, x: number, y: number, r: number) {
    this.shake = Math.max(this.shake, r * 0.066);
    const g = this.ground;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.74);
    glow(g, 0, 0, r * 1.5, "#160e0cca");
    for (let i = 0; i < 34; i++) {
      g.rotate(noise(i + 19) * 3);
      const l = r * (0.52 + noise(i + 2) * 0.8);
      line(g, 4, 0, l, 0, "#2d1e1950", 1 + noise(i) * 4);
    }
    g.restore();
    this.add("ring", t, x, y, r * 2.3, 0, 0, 23);
    this.sparks(t, x, y, Math.round(r * 0.58), r * 0.19);
    for (let j = 0; j < 10; j++) {
      const a = noise(x + j) * tau,
        dx = Math.cos(a),
        dy = Math.sin(a),
        s = (0.34 + 0.7 * noise(t - j)) * r;
      this.add(
        "soot",
        t + j,
        x + dx * s * 0.34,
        y + dy * s * 0.34,
        s,
        dx * 0.85 - 1,
        dy * 0.85 - 0.38,
        60 + noise(j) * 52,
      );
      this.add(
        "flare",
        t + j * 0.5,
        x + dx * s * 0.25,
        y + dy * s * 0.25,
        s * 0.78,
        dx * s * 0.044,
        dy * s * 0.044,
        15 + noise(t + j) * 18,
      );
      this.add(
        "metal",
        t,
        x,
        y,
        3 + noise(x + j) * 3,
        dx * s * 0.13,
        dy * s * 0.13,
        38,
      );
    }
    this.add("hot", t, x, y, r * 2, 0, 0, 12);
  }
  update(m: Mission, t: number) {
    this.shake *= 0.81;
    this.debris = this.debris.filter((d) => t - d.t < d.life);
    const w = m.w,
      b = m.hull,
      p = w.player;
    if (m.won && b) {
      const a = t - w.tick;
      if (a > 0 && a < 105 && a % 9 === 0)
        this.blast(
          t,
          b.x + Math.sin(a * 1.14) * 352,
          b.y + 47 + noise(a) * 83,
          45 + noise(a + 2) * 57,
        );
      if (a === 105) this.blast(t, b.x, b.y + 96, 180);
    }
    if (t > w.tick) return;
    if (p.boosting && t % 2 === 0)
      this.add(
        "mist",
        t,
        p.x - Math.sign(p.x - p.px) * 40,
        570,
        22,
        Math.sign(p.px - p.x) * 2,
        0,
        23,
      );
    for (const e of w.enemies) {
      if (e.flash === 5 && e.tier && e.hp === 1) {
        for (const side of [-1, 1])
          this.add(
            "metal",
            t,
            e.x + side * e.w * 0.32,
            e.y + e.h * 0.5 - 12,
            8,
            side * 4,
            -3,
            36,
          );
      }
      if (e.family === "drone") continue;
      if (t % 2 === 0 && e.y !== e.py)
        for (const sign of [-1, 1]) {
          const x = e.x + sign * e.w * 0.34;
          line(this.ground, x, e.y + 9, x, e.y + 15, "#2f44542b", 11);
          if (t % 4 === 0)
            this.add("mist", t, x, e.y + 8, 14, sign * 0.32, -0.91, 29);
        }
    }
    if (b && b.fort)
      for (const z of [...b.fort.fixed, ...b.fort.bays]) {
        if (!z.hp && t % 4 === 0)
          this.add("soot", t, z.x, z.y + 55, 19, -0.75, -1.1, 52);
        if (z.name === "engine" && z.hp && t % 3 === 0) {
          this.add("soot", t, z.x, z.y - 2, 24, -1, -1.7, 32);
          if (b.y > b.py + 0.1)
            this.add(
              "mist",
              t,
              z.x,
              z.y + 113,
              35,
              Math.sign(z.offset) * 1.6,
              0.68,
              27,
            );
        }
      }
    for (const e of w.events) {
      const { x, y, kind } = e;
      if (kind === "hit" || kind === "break") {
        this.sparks(t, x, y, 14, 8);
        this.add("hot", t, x, y, 49, 0, 0, 8);
        this.add("soot", t, x, y, 21, -0.5, -1, 29);
      }
      if (kind === "hurt") {
        this.shake = 5;
        this.sparks(t, x, 548, 20, 8, p.shield > 0 ? "ice" : "spark");
        this.add("ring", t, x, 560, 76, 0, 0, 15);
      }
      if (kind === "destroy" || kind === "breach") this.blast(t, x, y, 47);
      if (kind === "blast") this.blast(t, x, y, y === 553 ? 83 : 94);
      if (kind === "shatter") {
        this.sparks(t, x, y, 22, 7, "ice");
        this.add("ring", t, x, y, 90, 0, 0, 18);
      }
    }
    if (t === m.lastFire) {
      const big = p.heavy === 1320;
      this.shake = Math.max(this.shake, big ? 5 : 1.2);
      this.add("muzzle", t, p.x, 503, big ? 69 : 32, 0, -1, big ? 10 : 6);
      this.add("case", t, p.x + 13, 546, 4, 3, -1, 24);
      for (let j = 0; j < 4; j++)
        this.add("mist", t + j, p.x, 500, 18, (j - 2) * 0.7 - 1, -2, 25);
    }
    for (const e of m.marks) {
      if (e.kind === "shutdown") this.blast(t, e.x, e.y, 38);
      if (e.kind === "salvo") {
        this.add("muzzle", t, e.x, e.y, 56, 0, 1, 8);
        this.add("soot", t, e.x, e.y, 36, -1.3, 1.4, 32);
        this.shake = 2.6;
      }
      if (e.kind === "jam" || e.kind === "unlock") {
        this.sparks(t, e.x, e.y, 16, 6, "ice");
        this.add("ring", t, e.x, e.y, 67, 0, 0, 22);
      }
      if (e.kind === "stop") this.shake = 3.1;
    }
  }
  draw(c: C, t: number, smoke: boolean) {
    for (const d of this.debris) {
      if (smoke !== (d.kind === "soot" || d.kind === "mist")) continue;
      const age = t - d.t,
        q = age / d.life;
      if (q < 0 || q >= 1) continue;
      const a = 1 - q,
        v = age * (1 - q * 0.49),
        x = d.x + d.vx * v,
        y = d.y + d.vy * v,
        s = d.seed;
      const r = d.r,
        k = d.kind;
      c.save();
      c.translate(x, y);
      c.globalAlpha = a;
      if (k === "soot" || k === "mist" || k === "flare") {
        const radius = r * (0.37 + Math.sqrt(q) * 1.12);
        if (k === "mist") c.globalAlpha *= 0.53;
        if (k === "soot") c.globalAlpha *= 0.68;
        c.rotate(s * tau + q * 1.6);
        const img =
          k === "mist"
            ? this.vapor
            : k === "soot"
              ? this.cloud[Math.floor(s * 3)]
              : this.flame[Math.floor(s * 2)];
        c.drawImage(img, -radius, -radius, radius * 2, radius * 2);
      } else if (k === "metal" || k === "case") {
        c.translate(0, age * age * 0.034);
        c.rotate(q * 11 + s * tau);
        line(c, -r, 0, r, 0, k === "case" ? "#573c1d" : "#241f1a", r);
        line(c, -r, -1, r, -1, k === "case" ? "#ffdc84" : "#aca49b", 1.4);
      } else if (k === "hot" || k === "muzzle") {
        c.globalCompositeOperation = "lighter";
        glow(c, 0, 0, r * a, "#ff681e");
        glow(c, 0, 0, r * a * 0.64, "#ffe785");
        if (k === "muzzle") {
          c.scale(a * r, d.vy * a * r);
          polygon(
            c,
            [
              -0.23, 0, -0.65, 0.6, -0.24, 0.42, 0, 1.65, 0.2, 0.59, 0.57, 0.78,
              0.21, 0,
            ],
            "#ffab41",
          );
          polygon(c, [-0.12, 0, 0, 1.25, 0.17, 0], "#fffbea");
        }
      } else if (k === "ring") {
        c.globalAlpha *= a * 0.7;
        disk(
          c,
          0,
          0,
          (0.25 + 0.75 * Math.sqrt(q)) * r,
          "#fff4cf10",
          "#fff4db",
          2 + 4 * a,
        );
      } else {
        line(
          c,
          0,
          0,
          -d.vx * a * 2,
          -d.vy * a * 2,
          k === "ice" ? "#599aff" : "#ff6a0f",
          r + 1,
        );
        line(
          c,
          0,
          0,
          -d.vx * a,
          -d.vy * a,
          k === "ice" ? "#c0f6ff" : "#fff4ae",
          r * 0.8,
        );
      }
      c.restore();
    }
  }
}
