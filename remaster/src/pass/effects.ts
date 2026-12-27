import { line, glow, disk, polygon } from "../art.ts";
import type { C } from "../art.ts";
import { WIDTH, HEIGHT, RAIL, clamp } from "../model.ts";
import type { World } from "../model.ts";
import { departureTime, ease } from "../game.ts";
import { rush, windup } from "../enemies.ts";

export const noise = (i: number) => {
  const v = Math.sin(74.358 * i + 57.111) * 15007.83;
  return v - Math.floor(v);
};
export const tau = Math.PI * 2;
// Share the exact pivot and plate angles between the chassis and its debris.
export const gunnerTurn = (top: number) =>
  -Math.PI * 0.5 * ease((top - 165) / 39);
export const skirtAngle = (layer: number) => (2 - layer) * Math.PI * 0.5;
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
  ground = layer(WIDTH, HEIGHT);
  shake = 0;
  failureAge = -1;
  get failed() {
    return this.failureAge >= 0;
  }
  failureStep(w: World, skip: boolean) {
    const age = (this.failureAge = skip ? 108 : this.failureAge + 1);
    const t = w.tick + age,
      x = w.player.x;
    this.shake *= 0.84;
    if (age === 15 || age === 33)
      this.blast(
        t,
        x + (age === 15 ? -22 : 12),
        RAIL + 23,
        age === 33 ? 96 : 45,
      );
    if (age < 96 && age % 3 === 0) {
      this.add(
        "soot",
        t,
        x + noise(age) * 46 - 23,
        RAIL + 21,
        52 + noise(t) * 26,
        -1.1,
        -3,
        79,
      );
      this.add("flare", t, x + noise(t) * 44 - 22, RAIL + 31, 23, 0, -1.8, 21);
    }
    return age >= 108;
  }
  reset() {
    this.failureAge = -1;
    this.lastFire = this.lastPhase = -500;
    this.debris = [];
    this.ground.clearRect(0, 0, WIDTH, HEIGHT);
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
    g.scale(0.86, 0.62);
    g.rotate(noise(t + x) * tau);
    glow(g, 0, 0, r * 1.5, "#160e0c9e");
    for (let i = 0; i < 34; i++) {
      g.rotate(noise(i + 19) * 3);
      const l = r * (0.52 + noise(i + 2) * 0.8);
      line(g, 4, 0, l, 0, "#2d1e1932", 1 + noise(i) * 4);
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
  lastFire = -500;
  lastPhase = -500;
  update(w: World) {
    const t = w.tick,
      p = w.player,
      b = w.boss;
    this.shake *= 0.81;
    // Snow fills in old tracks and impact craters. Fade on simulation ticks,
    // so high-refresh screens retain the same amount of history.
    if (t % 30 === 0) {
      const g = this.ground;
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = "rgba(0,0,0,0.05)";
      g.fillRect(0, 0, WIDTH, HEIGHT);
      g.restore();
    }
    this.debris = this.debris.filter((d) => t - d.t < d.life);
    if (w.departure) {
      const a = departureTime(w),
        x = w.departure.wreck,
        Y = w.departure.height;
      if (a === 15 || a === 31 || a === 44)
        this.blast(t, x + (a === 31 ? 47 : -38), Y + (a === 31 ? 46 : 100), 53);
      if (a === 61) this.blast(t, x, Y + 69, 119);
      if (a < 112 && t % 2 === 0)
        this.add("soot", t, x + noise(t) * 86 - 43, Y + 83, 72, -1, -1.24, 77);
      if (a === 151 || a === 161) {
        this.sparks(
          t,
          p.x + (a === 151 ? -1 : 1) * 44,
          RAIL + 42,
          20,
          9,
          "ice",
        );
        this.add("ring", t, p.x, RAIL + 35, 78, 0, 0, 25);
      }
      if (a > 161 && a < 191 && t % 3 === 0)
        this.add("mist", t, p.x - 46, RAIL + 38, 26, -4, 0, 22);
    }
    if (b && b.stage === 1) {
      const speed = b.x - b.px;
      const charging = b.action === "surge" || b.specialAt - b.age < 34;
      if (t % (charging ? 2 : 5) === 0) {
        this.add(
          "soot",
          t,
          b.x - 64,
          52,
          charging ? 34 : 20,
          -2 - speed * 0.1,
          -0.65,
          38,
        );
        if (charging || b.phase)
          this.add("mist", t, b.x + 58, 110, 28, -speed * 0.4, 0.55, 23);
      }
      if (Math.abs(speed) > 0 && t % 2 === 0) {
        for (const y of [23, 104])
          line(
            this.ground,
            b.x - 59 * Math.sign(speed),
            y,
            b.x - 59 * Math.sign(speed) - speed * 2,
            y,
            "#0b1e2d2f",
            12,
          );
      }
    }
    for (const e of w.enemies) {
      if (e.family === "sprinter" && e.age >= windup && t % 2 === 0) {
        this.add("mist", t, e.x, e.y + 8, 21, 0, -1.3, 24);
        if (e.age >= rush) this.add("soot", t, e.x, e.y, 19, -0.8, -1.5, 19);
      }
      if (e.family === "gunner" && e.x !== e.px && t % 2 === 0) {
        for (const d of [-1, 1])
          line(
            this.ground,
            e.px,
            e.y + 35 + 26 * d,
            e.x,
            e.y + 35 + 26 * d,
            "#110e0d33",
            12,
          );
      }
      if (t % 2 === 0 && e.y !== e.py && e.family !== "drone")
        for (const side of [-1, 1]) {
          const x = e.x + side * 23;
          line(this.ground, x, e.y + 9, x, e.y + 15, "#2f445425", 10);
          if (t % 4 === 0)
            this.add("mist", t, x, e.y + 9, 14, side * 0.32, -0.9, 27);
        }
    }
    for (const e of w.events) {
      const { kind } = e;
      let { x, y } = e;
      if (e.gunnerLayer) {
        const a = gunnerTurn(y - 35) + skirtAngle(e.gunnerLayer);
        x -= 24 * Math.sin(a);
        y += 24 * Math.cos(a);
      }
      if (kind === "absorb" && (y > RAIL + 40 || y < RAIL)) {
        this.sparks(t, x, y, 15, 7, "ice");
        this.add(
          "shield",
          t,
          x,
          y,
          y < RAIL ? 51 : 99,
          0,
          -1,
          y < RAIL ? 14 : 28,
        );
      }
      if (kind === "plate") {
        for (const d of [-1, 1]) this.add("shard", t, x, y, 12, d * 5, -4, 29);
      }
      if (kind === "plate" || (kind === "break" && y !== RAIL + 20)) {
        this.sparks(t, x, y, 18, 8);
        for (const d of [-1, 1]) this.add("metal", t, x, y, 11, d * 6, -3, 32);
      }
      if (kind === "launch") {
        this.add("hot", t, x, y, 42, 0, 0, 9);
        for (let j = 0; j < 7; j++)
          this.add("soot", t + j, x, y, 23, noise(t + j) * 4 - 2, -2, 28);
      }
      if (kind === "bolt" || kind === "shock")
        this.sparks(t, x, y, 8, 6, "ice");
      if (kind === "gun" || kind === "rifle") {
        this.add("hot", t, x, y, kind === "rifle" ? 69 : 36, 0, 0, 7);
        this.sparks(t, x, y, 8, 5);
      }
      if (kind === "discharge") this.shake = 6;
      if (kind === "shot") this.lastFire = t;
      if (kind === "boom" && y !== RAIL + 20) {
        this.add("muzzle", t, x, y, 56, 0, 1, 7);
        this.add("soot", t, x, y, 37, -0.85, 1.1, 31);
        this.shake = 3.6;
      }
      if (kind === "phase") {
        this.lastPhase = t;
        this.sparks(t, x, 98, 18, 9);
      }
      if (kind === "hit") {
        this.sparks(t, x, y, 13, 7);
        this.add("hot", t, x, y, 45, 0, 0, 7);
      }
      if (kind === "hurt") {
        this.shake = 5;
        this.sparks(t, x, RAIL + 28, 20, 9);
        this.add("ring", t, x, RAIL + 35, 68, 0, 0, 14);
      }
      if (kind === "failure") {
        this.failureAge = 0;
        this.blast(t, x, y, 62);
        for (const side of [-1, 1])
          this.add("shard", t, x + side * 28, y, 16, side * 4, -11, 70);
      }
      if (kind === "destroy") this.blast(t, x, y, 50);
      if (kind === "breach") {
        this.blast(t, x, y, 103);
        for (let j = 0; j < 7; j++)
          this.add(
            "flare",
            t + j * 1.5,
            x + noise(t + j) * 58 - 29,
            y - 14,
            48,
            noise(j) - 0.5,
            -5,
            21,
          );
      }
      if (kind === "blast") this.blast(t, x, y, 67);
    }
    if (t === this.lastFire) {
      this.shake = Math.max(this.shake, 1.2);
      this.add("muzzle", t, p.x, RAIL - 17, 36, 0, -1, 6);
      this.add("case", t, p.x + 13, RAIL + 26, 4, 3, -1, 24);
      for (let j = 0; j < 4; j++)
        this.add("mist", t + j, p.x, RAIL - 20, 18, (j - 2) * 0.7 - 1, -2, 25);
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
      } else if (k === "shard") {
        c.translate(0, age * age * 0.09);
        c.rotate(q * 6 * Math.sign(d.vx));
        polygon(c, [-r, -6, r, -6, r - 4, 5, -r, 6], "#8e8776", "#261f1b", 2);
        line(c, 2, -4, 0, 5, "#e59441", 4);
        disk(c, -6, 0, 1.6, "#161412");
      } else if (k === "shield") {
        glow(c, 0, 0, r, "#51c5f7dd");
        disk(c, 0, 0, 16 + r * q, "#4feaff18", "#a1fcff", 2);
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
