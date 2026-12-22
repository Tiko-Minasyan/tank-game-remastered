// A standalone, unranked encounter. Reuse the campaign tick and replace only
// its encounter director. All contacts, rocket releases and damage stay live.
import { createWorld, config, clamp, emit, savePosition } from "../model.ts";
import type { Boss, World, Part, Family, Input } from "../model.ts";
import { step } from "../game.ts";
import { enterBoss } from "../boss.ts";
import { spawn } from "../enemies.ts";
import { projectile } from "../player.ts";
import { rocket, trap } from "../hazards.ts";
import { advanceLimit } from "../fortress.ts";

export const duration = 2700,
  arrival = 660;
export const coreHP = 54;
export const convoy: [number, Family, number, number][] = [
  [1, "launcher", 965, 1],
  [1, "runner", 560, 1],
  [36, "armed", 400, 1],
  [155, "drone", 743, 0],
  [168, "runner", 665, 1],
  [168, "runner", 819, 1],
  [277, "sniper", 250, 1],
  [320, "guard", 1040, 1],
  [390, "armed", 915, 1],
  [438, "launcher", 505, 1],
  [512, "runner", 673, 1],
  [518, "runner", 744, 0],
];
export const partList = (b: Boss) => [...b.fort!.fixed, ...b.fort!.bays];
export const getPart = (b: Boss, name: Part["name"]) =>
  partList(b).find((a) => a.name === name)!;
export const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
export type Mark = {
  kind:
    | "arrival"
    | "jam"
    | "release"
    | "advance"
    | "stop"
    | "kill"
    | "unlock"
    | "crash"
    | "salvo"
    | "shutdown"
    | "shutter"
    | "launch"
    | "transfer";
  x: number;
  y: number;
  at: number;
};
export class Mission {
  w = createWorld({ ...config("Normal", 41), practice: 4 });
  hull: Boss | null = null;
  door: Part | null = null;
  doorEnd = 0;
  doorStart = 0;
  ramp = 0;
  chargeAt = -1000;
  advanceFrom = 0;
  advanceBy = 0;
  shotAt = -1000;
  lastFire = -1000;
  private doorHP = 0;
  lastPhase = 0;
  finished = false;
  won = false;
  marks: Mark[] = [];
  stats = {
    jammed: 0,
    launched: 0,
    cut: 0,
    deployed: 0,
    heavy: 0,
    stand: 0,
    engines: 0,
  };
  constructor() {
    this.w.nextEnemy = this.w.nextWave = Infinity;
    this.w.player.shield = 200;
  }
  mark(kind: Mark["kind"], x: number, y: number) {
    this.marks.push({ kind, x, y, at: this.w.tick });
  }
  private arrive() {
    const w = this.w;
    enterBoss(w);
    const b = (this.hull = w.boss!),
      f = b.fort!;
    b.y = b.py = -222;
    b.max = b.hp = coreHP;
    b.fireAt = 207;
    // In this short encounter all four systems are visible from the start.
    f.bays[1].name = "trap";
    f.reserve = [];
    for (const p of partList(b)) {
      p.y = p.py = b.y + 18;
      if (p.name === "door") p.offset = 275 * Math.sign(p.offset);
      p.hp = p.max =
        p.name === "core"
          ? coreHP
          : p.name === "engine"
            ? 6
            : p.name === "door"
              ? 4
              : 5;
    }
    this.mark("arrival", 675, 0);
  }
  // An active ramp owns its order until the release tick. Its position is
  // read after movement and collisions, so a last-frame shot can jam it.
  open(side: number, wind = 116) {
    const b = this.hull!,
      f = b.fort!;
    const door = f.fixed.find(
      (p) => p.name === "door" && Math.sign(p.offset) === side,
    );
    if (!door?.hp) return;
    this.door = door;
    this.doorHP = door.hp;
    this.doorStart = this.w.tick;
    this.doorEnd = this.w.tick + wind;
    this.mark("shutter", door.x, door.y + 95);
  }
  private resolveDoor() {
    const d = this.door,
      w = this.w;
    if (!d) return;
    if (d.hp < this.doorHP) {
      this.mark("jam", d.x, d.y + 88);
      this.stats.jammed++;
      this.door = null;
    } else if (w.tick >= this.doorEnd) {
      this.stats.deployed++;
      this.mark("release", d.x, d.y + 105);
      spawn(w, {
        x: d.x,
        y: d.y + 90,
        tier: 1,
        family: this.hull!.phase ? "armed" : "runner",
        formation: true,
      });
      this.door = null;
    }
  }
  private drive = (w: World, b: Boss) => {
    const f = b.fort!,
      t = b.age + 1;
    b.age = t;
    savePosition(b);
    const engines = f.fixed.filter(
      (p) => p.name === "engine" && p.hp > 0,
    ).length;
    if (t <= 150) b.y = -222 + 243 * smooth(t / 150);
    if (t > 150) {
      if (b.phase > this.lastPhase) {
        this.lastPhase = b.phase;
        this.chargeAt = w.tick;
        this.mark("advance", b.x, b.y + 95);
      }
      const age = w.tick - this.chargeAt;
      if (age === 55) {
        this.advanceFrom = b.y;
        this.advanceBy = engines * 31;
        this.mark("stop", b.x, b.y + 85);
      }
      if (age >= 55 && age <= 115) {
        this.advanceBy = Math.min(engines * 31, this.advanceBy);
        b.y = Math.max(
          b.y,
          Math.min(
            advanceLimit,
            this.advanceFrom + this.advanceBy * smooth((age - 55) / 60),
          ),
        );
      } else b.y = Math.min(advanceLimit, b.y + engines * 0.012);
      if (b.y >= advanceLimit) this.stats.stand++;
      // The side drives turn the treads through a wide, eased patrol.
      this.ramp += 0.0035 + engines * 0.0023;
      b.x = 675 + 174 * Math.sin(this.ramp);
    }
    for (const m of partList(b)) {
      savePosition(m);
      m.x = b.x + m.offset;
      m.y = b.y + 18;
      m.flash = Math.max(0, m.flash - 1);
    }
    if ([149, 519, 866, 1190, 1538, 1790].includes(t))
      this.open([149, 866, 1538].includes(t) ? -1 : 1);
    // A single, readable power pair. Switch off on the exact end tick.
    if (w.tick === f.powerEnd) f.routing = [];
    if ([169, 735, 1360, 1770].includes(t)) {
      const chosen = t === 735 ? ["trap", "auxiliary"] : ["escort", "rocket"];
      f.routing = f.bays
        .filter((p) => p.hp && chosen.includes(p.name))
        .map((p) => p.id);
      f.powerAt = w.tick + 72;
      f.powerEnd = f.powerAt + 328;
      if (f.routing.length) emit(w, "charge", b.x, b.y + 85);
    }
    const phase = w.tick - f.powerAt;
    for (const p of f.bays) {
      if (
        !p.hp ||
        !f.routing.includes(p.id) ||
        phase < 0 ||
        w.tick >= f.powerEnd
      )
        continue;
      if (p.name === "rocket" && (phase === 0 || phase === 163))
        rocket(w, p, w.player.x, 108, 145, 48);
      if (p.name === "trap" && phase === 0)
        trap(w, w.player.x, 1, p.x, p.y + 64);
      if (p.name === "auxiliary" && phase % 82 === 0) {
        projectile(
          w,
          "ball",
          p.x,
          p.y + 113,
          19,
          25,
          7,
          14,
          clamp((w.player.x - p.x) * 0.018, -4, 4),
        );
        this.mark("salvo", p.x, p.y + 110);
      }
    }
    if (t >= b.fireAt) {
      b.fireAt = t + (b.y === advanceLimit ? 77 : 155 - 18 * b.phase);
      b.burst = b.phase === 3 ? 5 : 3;
      b.shotIndex = 0;
      b.nextShot = t;
    }
    if (b.burst && t >= b.nextShot) {
      const muzzle = b.y + 214;
      const spread = [0, -1, 1, -2, 2][b.shotIndex++ % 5];
      projectile(
        w,
        "ball",
        b.x,
        muzzle,
        26,
        35,
        b.y === advanceLimit ? 10 : 8,
        16,
        spread * 1.45,
      );
      b.nextShot = t + 8;
      b.burst--;
      this.shotAt = w.tick;
      this.mark("salvo", b.x, muzzle);
    }
  };
  advance(input: Input) {
    this.marks = [];
    const w = this.w;
    if (this.finished) {
      w.events.length = 0;
      return;
    }
    for (const [at, family, x, tier] of convoy)
      if (w.tick + 1 === at)
        spawn(w, { x, y: -68, tier, family, formation: true });
    if (w.tick + 1 === arrival) this.arrive();
    const live = this.hull ? partList(this.hull).filter((m) => m.hp > 0) : [];
    const locks = w.rockets.filter((r) => !r.launched);
    step(w, input, this.drive);
    if (
      w.events.some(
        (e) => e.kind === "shot" || (e.kind === "boom" && e.y === 540),
      )
    ) {
      this.lastFire = w.tick;
      if (w.player.heavy === 1320) this.stats.heavy++;
    }
    for (const r of locks) {
      if (r.launched) {
        this.stats.launched++;
        this.mark("launch", r.originX, r.y);
      } else if (!w.rockets.includes(r) && w.phase !== "clear") {
        this.stats.cut++;
        this.mark("unlock", r.x, 556);
      }
    }
    for (const e of w.enemies)
      if (e.transfer?.at === w.tick) this.mark("transfer", e.x, e.y + 34);
    for (const m of live)
      if (m.hp === 0) {
        if (m.name === "engine") this.stats.engines++;
        this.mark("shutdown", m.x, m.y + 65);
      }
    if (w.boss) this.resolveDoor();
    if (w.phase === "clear") {
      this.door = null;
      this.won = true;
      this.mark("kill", this.hull!.x, this.hull!.y + 80);
    }
    this.finished =
      this.won ||
      w.tick >= duration ||
      w.phase === "lost" ||
      w.phase === "over";
    if (this.finished && !this.won) this.mark("crash", w.player.x, 555);
  }
}
