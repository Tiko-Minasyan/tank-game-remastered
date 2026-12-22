import {
  approach,
  box,
  clamp,
  emit,
  random,
  savePosition,
  WIDTH,
} from "./model.ts";
import type { World, Boss } from "./model.ts";
import { queue } from "./enemies.ts";
import { fortress, fortStep } from "./fortress.ts";
import { projectile, shock } from "./player.ts";
import { blankRadius, fieldLeft, fieldRight, trap } from "./hazards.ts";

const gates = [[], [0.3], [0.3], [0.7, 0.3], [0.75, 0.5, 0.25]];
export function enterBoss(w: World) {
  const stage = w.level;
  if (stage > 4) throw Error("No boss in survival");
  const max = [0, 60, 100, 100, 150][stage];
  const b: Boss = {
    ...box(675, -5, stage === 4 ? 808 : 150, stage === 4 ? 171 : 200),
    stage,
    hp: max,
    max,
    phase: 0,
    age: 0,
    dir: -1,
    flash: 0,
    fireAt: Math.round([0, 60, 90, 90, 48][stage] * w.rules.interval),
    specialAt: stage === 2 ? 800 : 300,
    action: "patrol",
    end: 0,
    burst: 0,
    nextShot: 0,
    shotIndex: 0,
    gap: 0,
    scanSpeed: 1,
    contact: false,
    clearTicks: 15,
    scans: 0,
    arcAt: 0,
    trapAt: 0,
    fort: null,
  };
  if (stage === 4) b.fort = fortress(w, b);
  w.phase = "fight";
  w.boss = b;
  w.nextEnemy = w.time + (stage === 2 ? 140 : 210);
  w.nextWave = w.time + 840;
  w.timer = 0;
}
export function enrage(w: World, b: Boss) {
  const thresholds = gates[b.stage];
  while (
    b.hp > 0 &&
    b.phase < thresholds.length &&
    b.hp <= b.max * thresholds[b.phase]
  ) {
    b.phase++;
    emit(w, "phase", b.x, b.y);
    if (b.stage === 3) {
      b.trapAt = b.age + 72;
      b.arcAt = b.age + 95;
    }
    if (b.action === "patrol" && b.stage <= 2)
      b.specialAt = Math.min(b.specialAt, b.age + (b.stage === 2 ? 550 : 180));
  }
}
function patrol(b: Boss, v: number) {
  b.x = clamp(b.x + b.dir * v, 90, 1260);
  if (b.x === 90 || b.x === 1260) b.dir = b.x === 90 ? 1 : -1;
}
function pursuit(w: World, b: Boss) {
  if (b.action === "surge" && b.age >= b.end) {
    b.action = "patrol";
    b.specialAt = b.age + (b.phase ? 224 : 300);
  }
  if (b.action === "patrol" && b.age >= b.specialAt) {
    b.action = "surge";
    b.end = b.age + 100;
    emit(w, "charge", b.x);
  }
  b.x = approach(
    b.x,
    clamp(w.player.x, 75, WIDTH - 75),
    b.action === "surge" ? 7.5 : 3,
  );
  if (b.fireAt - b.age === Math.round(12 * w.rules.lead)) emit(w, "lock", b.x);
  if (b.age >= b.fireAt) {
    projectile(w, "slug", b.x, b.y + b.h, 35, 50, 30 * w.rules.speed, 30);
    emit(w, "boom", b.x, b.y + b.h);
    b.fireAt = b.age + Math.round((b.phase ? 54 : 60) * w.rules.interval);
  }
}
function burst(w: World, b: Boss) {
  const electric = b.stage === 2;
  if (b.age >= b.fireAt) {
    b.burst = electric ? 8 : 6;
    b.shotIndex = 0;
    b.nextShot = b.age;
    b.fireAt = b.age + Math.round((90 - 8 * b.phase) * w.rules.interval);
  }
  if (b.burst && b.age >= b.nextShot) {
    if (electric) {
      projectile(
        w,
        "bolt",
        b.x + (b.shotIndex % 2 ? 31 : -31),
        155,
        40,
        40,
        8 * w.rules.speed,
        10,
      );
      b.nextShot += 6;
    } else {
      projectile(w, "pulse", b.x, 155, 70, 130, 10 * w.rules.speed, 20);
      b.nextShot += b.shotIndex === 2 ? 18 : 12;
    }
    if (!b.shotIndex) emit(w, "boom", b.x, 155);
    b.shotIndex++;
    b.burst--;
  }
}
function electric(w: World, b: Boss) {
  const p = w.player;
  if (b.action === "patrol" && b.age >= b.specialAt) {
    b.action = "pull";
    b.end = b.age + 200;
    b.burst = 0;
    emit(w, "charge", b.x);
  }
  if (b.action === "pull" && b.age >= b.end) {
    b.action = "field";
    b.end = b.age + 150;
    emit(w, "shock", b.x);
  }
  if (b.action === "field" && b.age >= b.end) {
    b.action = "patrol";
    b.specialAt = b.age + (b.phase ? 625 : 800);
    b.fireAt = b.age + 90;
  }
  if (b.action === "patrol") {
    patrol(b, 4 * w.rules.speed);
    burst(w, b);
  } else if (b.action === "pull") {
    b.x = approach(b.x, clamp(p.x, 75, 1275), 2.5 * w.rules.speed);
    p.x = approach(p.x, b.x, 2 * w.rules.speed);
    p.fuel = Math.max(0, p.fuel - 1.5);
  } else if (p.x + 40 >= fieldLeft(b.x) && p.x - 40 <= fieldRight(b.x))
    shock(w);
}
function beginScan(w: World, b: Boss) {
  b.action = "sweep";
  b.scans++;
  b.dir = b.x < 675 ? 1 : -1;
  b.scanSpeed = [3, 3.6, 4.2][b.phase] * w.rules.speed;
  // Prefer the sampled crossing, then the closest unobstructed position.
  const desired = 290 + random(w, "combat", 771);
  b.gap = desired;
  let best = Infinity;
  for (let x = 250; x <= 1100; x += 5) {
    if (w.traps.some((a) => Math.abs(a.x - x) < a.r + 106)) continue;
    if (Math.abs(x - desired) < best) {
      best = Math.abs(x - desired);
      b.gap = x;
    }
  }
  emit(w, "charge", b.x);
}
function laser(w: World, b: Boss) {
  if (b.phase && b.age >= b.trapAt && !w.arcs.length) {
    const near = b.action === "sweep" && Math.abs(w.player.x - b.gap) < 205;
    if (!near) trap(w, w.player.x, b.phase, b.x, b.y + 155);
    b.trapAt = b.age + (b.phase === 1 ? 500 : 370);
  }
  if (b.action === "patrol") {
    if (b.phase && b.age >= b.arcAt && b.specialAt - b.age > 154) {
      // A 264 px crossing over 54 steps. The 80 px tank has 92 px
      // tolerance on either side. Standing still can never clear both ends.
      // Telegraph the entry before sliding, then retrace it on a double.
      const travel = 264,
        half = 132,
        active = 55;
      const lead = Math.round(81 * w.rules.lead);
      let cost = Infinity,
        entry = 0,
        drift = 0;
      const desired = w.player.x + random(w, "combat", 161) - 80;
      for (const sign of [-1, 1]) {
        for (let left = 140; left <= WIDTH - 140 - travel; left += 8) {
          const x = sign === 1 ? left : left + travel;
          const distance = Math.abs(x - w.player.x);
          if (distance > 250) continue;
          const blocked = w.traps.some(
            (a) =>
              a.end > w.tick + lead &&
              a.x + a.r > left &&
              a.x - a.r < left + travel,
          );
          const penalty = Math.abs(x - desired) + (blocked ? 300 : 0);
          if (penalty < cost) {
            cost = penalty;
            entry = x;
            drift = sign * travel;
          }
        }
      }
      for (let i = 0; i < b.phase; i++) {
        const start = w.tick + i * (active + lead),
          land = start + lead;
        w.arcs.push({
          start,
          land,
          end: land + active,
          gap: i ? entry + drift : entry,
          drift: i ? -drift : drift,
          half,
          fromX: b.x,
          fromY: b.y + 150,
          hit: false,
        });
      }
      b.arcAt = b.age + 380;
      emit(w, "alarm", entry);
    }
    // Capture the real emitter position on the second launch as well.
    for (const a of w.arcs) {
      if (a.start === w.tick) a.fromX = b.x;
    }
    patrol(b, 4 * w.rules.speed);
    // The slot can force the player to travel at the same speed and in
    // the same direction as a six-shot volley. Give the arc its own beat.
    if (w.arcs.length) {
      b.burst = 0;
      b.fireAt = b.age + 24;
    } else burst(w, b);
    if (b.age >= b.specialAt && w.arcs.length === 0) {
      b.action = "seek";
      b.burst = 0;
      emit(w, "charge", b.x);
    }
  } else if (b.action === "seek") {
    b.x = approach(b.x, b.dir > 0 ? 1260 : 90, 4);
    if (b.x === 90 || b.x === 1260) {
      b.action = "return";
      b.end = b.age + 70;
    }
  } else if (b.action === "return") {
    if (b.age >= b.end) beginScan(w, b);
  } else if (b.action === "sweep") {
    b.x = clamp(b.x + b.dir * b.scanSpeed, 90, 1260);
    const width = blankRadius(b.scanSpeed);
    if (Math.abs(b.x - b.gap) > width) w.beam.push({ x: b.x, age: 0 });
    if ((b.x - b.gap) * b.dir >= 0 && (b.px - b.gap) * b.dir < 0)
      emit(w, "break", b.gap);
    if (b.x <= 90 || b.x >= 1260) {
      b.dir *= -1;
      if (b.phase === 2 && b.scans % 2 === 1) {
        b.action = "return";
        b.end = b.age + 92;
      } else {
        b.action = "patrol";
        b.fireAt = b.age + 58;
        b.specialAt = b.age + 320;
        b.arcAt = b.age + 60;
      }
    }
  }
}
function escort(w: World, b: Boss) {
  if (w.time < w.nextEnemy || b.stage === 1 || b.stage === 4) return;
  const coil = b.stage === 2;
  const limit = coil ? 1 + b.phase : 2 + b.phase;
  if (w.enemies.length < limit) {
    const x = 80 + random(w, "spawn", 1191);
    const n = !coil && b.phase && w.config.mode !== "Easy" ? 2 : 1;
    queue(
      w,
      "Escort",
      Array.from({ length: n }, (_, i) => ({
        family: "gunner",
        tier: coil ? 0 : b.phase ? 1 : 0,
        x: clamp(x + i * (x > 675 ? -160 : 160), 50, 1300),
        y: 0,
      })),
      52,
    );
  }
  w.nextEnemy =
    w.time +
    Math.round(
      (coil
        ? 280 + random(w, "spawn", 190) - b.phase * 45
        : 500 - b.phase * 64) * w.rules.density,
    );
}
export function bossStep(w: World, b: Boss) {
  savePosition(b);
  b.age++;
  b.flash = Math.max(0, b.flash - 1);
  if (b.stage === 1) pursuit(w, b);
  if (b.stage === 2) electric(w, b);
  if (b.stage === 3) laser(w, b);
  if (b.fort) fortStep(w, b, b.fort);
  escort(w, b);
}
