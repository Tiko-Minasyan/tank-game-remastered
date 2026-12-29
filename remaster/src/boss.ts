import {
  CENTER,
  coilCapacity,
  approach,
  box,
  clamp,
  emit,
  random,
  savePosition,
  WIDTH,
} from "./model.ts";
import type { World, Boss } from "./model.ts";
import { queue, spawn } from "./enemies.ts";
import { fortress, fortStep } from "./fortress.ts";
import { projectile, shock } from "./player.ts";
import {
  fieldLeft,
  fieldRight,
  trapChargeTicks,
  advanceTrapShot,
  rings,
  muzzleY,
  breakRadius,
} from "./hazards.ts";

const gates = [[], [0.3], [0.3], [0.7, 0.3], [0.75, 0.5, 0.25]];
export function enterBoss(w: World) {
  const stage = w.level;
  if (stage > 4) throw Error("No boss in survival");
  const max = [0, 60, 60, 120, 150][stage];
  const b: Boss = {
    ...box(CENTER, -5, stage === 4 ? 808 : 150, stage === 4 ? 171 : 200),
    stage,
    hp: max,
    shield: stage === 2 ? coilCapacity : 0,
    shieldFlash: 0,
    kick: 0,
    previousKick: 0,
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
    scans: 0,
    arcAt: 0,
    trapAt: 0,
    chargeStart: 0,
    specialStreak: 0,
    fort: null,
  };
  if (stage === 3) {
    b.fireAt = Math.round((68 + random(w, "combat", 45)) * w.rules.interval);
    b.specialAt = 240 + random(w, "combat", 121);
    b.arcAt = Infinity;
  }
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
      b.trapAt = b.age + 12 + random(w, "combat", 96);
      // Unlock rings without cancelling a near-ready or active special.
      if (b.phase === 1 && b.action === "patrol" && b.specialAt - b.age > 72)
        scheduleSpecial(w, b, true);
    }
    if (b.action === "patrol" && b.stage <= 2)
      b.specialAt = Math.min(b.specialAt, b.age + (b.stage === 2 ? 550 : 180));
  }
}
function patrol(b: Boss, v: number) {
  b.x = clamp(b.x + b.dir * v, 90, WIDTH - 90);
  if (b.x === 90 || b.x === WIDTH - 90) b.dir = b.x === 90 ? 1 : -1;
}
function pursuit(w: World, b: Boss) {
  // Keep recoil in simulation ticks so the hittable muzzle follows the sprite.
  b.previousKick = b.kick;
  b.kick = 17 * Math.max(0, Math.sqrt(b.kick / 17) - 1 / 11) ** 2;
  if (b.action === "surge" && b.age >= b.end) {
    b.action = "patrol";
    b.specialAt = b.age + (b.phase ? 240 : 300);
  }
  if (b.action === "patrol" && b.age >= b.specialAt) {
    b.action = "surge";
    b.end = b.age + 100;
    emit(w, "charge", b.x);
  }
  b.x = approach(
    b.x,
    clamp(w.player.x, 75, WIDTH - 75),
    b.action === "surge" ? 7.5 : b.phase ? 3.75 : 3,
  );
  if (b.fireAt - b.age === 11) emit(w, "lock", b.x);
  if (b.age >= b.fireAt) {
    b.kick = 17;
    projectile(w, "slug", b.x, b.y + b.h, 35, 50, 30 * w.rules.speed, 30);
    emit(w, "boom", b.x, b.y + b.h);
    b.fireAt = b.age + Math.round((b.phase ? 45 : 60) * w.rules.interval);
  }
}
function burst(w: World, b: Boss) {
  const electric = b.stage === 2;
  if (b.age >= b.fireAt) {
    b.burst = electric ? 8 : 5;
    b.shotIndex = 0;
    b.nextShot = b.age;
    const jitter = electric ? 0 : random(w, "combat", 35) - 17;
    b.fireAt =
      b.age + Math.round((90 - 8 * b.phase + jitter) * w.rules.interval);
  }
  if (b.burst && b.age >= b.nextShot) {
    if (electric) {
      projectile(
        w,
        "bolt",
        b.x + (b.shotIndex % 2 ? 35 : -35),
        168,
        40,
        40,
        8 * w.rules.speed,
        10,
      );
      emit(w, "bolt", b.x + (b.shotIndex % 2 ? 35 : -35), 176);
      b.nextShot += 6;
    } else {
      projectile(w, "pulse", b.x, muzzleY - 94, 14, 94, 12 * w.rules.speed, 6);
      emit(w, "laser", b.x, muzzleY);
      b.nextShot += 10;
    }
    b.shotIndex++;
    b.burst--;
  }
}
function electric(w: World, b: Boss) {
  b.shield = Math.min(coilCapacity, b.shield + 0.25 / 60);
  b.shieldFlash = Math.max(0, b.shieldFlash - 1);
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
    emit(w, "discharge", b.x);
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
    b.x = approach(b.x, clamp(p.x, 75, WIDTH - 75), 2.5 * w.rules.speed);
    p.x = approach(p.x, b.x, 2 * w.rules.speed);
    p.fuel = Math.max(0, p.fuel - 1.5);
  } else if (p.x + 40 >= fieldLeft(b.x) && p.x - 40 <= fieldRight(b.x))
    shock(w);
}
function beginScan(w: World, b: Boss) {
  b.action = "sweep";
  b.scans++;
  b.dir = b.x < CENTER ? 1 : -1;
  b.scanSpeed = [5, 6, 7][b.phase] * w.rules.speed;
  // Keep the crossing away from the edges and any energized floor.
  const choices: number[] = [];
  for (let x = 310; x <= WIDTH - 310; x += 40)
    if (w.traps.every((t) => Math.abs(x - t.x) > t.r + breakRadius))
      choices.push(x);
  b.gap = choices[random(w, "combat", choices.length)] ?? CENTER;
  emit(w, "charge", b.x, muzzleY);
}
function scheduleSpecial(w: World, b: Boss, unlocked = false) {
  const ring =
    b.phase > 0 &&
    (b.specialStreak >= 2 ||
      (b.specialStreak > -2 && random(w, "combat", 2) === 1));
  const base = unlocked ? 145 : ring ? 190 - 22 * b.phase : 260 - 35 * b.phase;
  const delay = Math.round(
    (base + random(w, "combat", 97) - 48) * w.rules.interval,
  );
  b.chargeStart = b.age;
  b.specialAt = ring ? Infinity : b.age + delay;
  b.arcAt = ring ? b.age + delay : Infinity;
}
function recover(w: World, b: Boss) {
  b.action = "patrol";
  b.fireAt =
    b.age + Math.round((22 + random(w, "combat", 53)) * w.rules.interval);
  scheduleSpecial(w, b);
  // An overdue trap may precede the first volley or come later in patrol.
  if (b.phase && b.trapAt <= b.age)
    b.trapAt = b.age + 1 + random(w, "combat", 106);
}
function laser(w: World, b: Boss) {
  const pulses = w.shots.some((s) => s.type === "pulse");
  if (b.action === "patrol") {
    const toRing = b.phase > 0 && b.age >= b.arcAt;
    const toSweep = b.age >= b.specialAt;
    if ((toRing || toSweep) && !w.trapShot) {
      b.action = toRing ? "align" : "seek";
      b.specialStreak = toRing
        ? Math.min(0, b.specialStreak) - 1
        : Math.max(0, b.specialStreak) + 1;
      b.burst = 0;
      if (!toRing) b.dir = b.x < CENTER ? -1 : 1;
      emit(w, "charge", b.x, muzzleY);
      return;
    }
    patrol(b, (5 + 0.45 * b.phase) * w.rules.speed);
    // Resolve the sole reservation before handing geometry to a special.
    // The boss keeps moving. Choose the lane at release from its live muzzle.
    if (w.trapShot) advanceTrapShot(w, b, w.trapShot);
    else if (b.phase && b.age >= b.trapAt) {
      if (w.traps.length < b.phase) {
        w.trapShot = { release: w.tick + trapChargeTicks };
        emit(w, "trapCharge", b.x, muzzleY);
      }
      b.trapAt = b.age + 72 + random(w, "combat", 87);
    }
    if (toRing || toSweep) return;
    if (b.fireAt - b.age === 14) emit(w, "lock", b.x);
    burst(w, b);
  } else if (b.action === "align") {
    b.x = approach(b.x, CENTER, 11);
    if (b.x === CENTER && !pulses && !w.beam.length) {
      b.action = "barrage";
      rings(w, b.x, b.phase);
    }
  } else if (b.action === "barrage") {
    if (!w.arcs.length) recover(w, b);
  } else if (b.action === "seek") {
    const edge = b.dir > 0 ? WIDTH - 90 : 90;
    b.x = approach(b.x, edge, 11);
    if (b.x === edge && !pulses) {
      b.action = "return";
      b.end = b.age + Math.round(38 * w.rules.lead);
    }
  } else if (b.action === "return") {
    if (b.age >= b.end) beginScan(w, b);
  } else if (b.action === "sweep") {
    b.x = clamp(b.x + b.dir * b.scanSpeed, 90, WIDTH - 90);
    if (Math.abs(b.x - b.gap) > breakRadius) w.beam.push({ x: b.x, age: 0 });
    else if (Math.abs(b.px - b.gap) > breakRadius)
      emit(w, "cutoff", b.x, muzzleY);
    if (b.x <= 90 || b.x >= WIDTH - 90) {
      b.dir *= -1;
      recover(w, b);
    }
  }
}
function escort(w: World, b: Boss) {
  if (w.time < w.nextEnemy || b.stage === 1 || b.stage === 4) return;
  const coil = b.stage === 2;
  if (coil) {
    // Keep the initial arrival at tick 140. A pair enters in parallel lanes
    // on the same side of center so they cannot immediately cross or stack.
    const pair = b.phase > 0 && random(w, "spawn", 4) === 0;
    const gap = 164;
    const x = 80 + random(w, "spawn", WIDTH - 159);
    const lead = pair
      ? x < CENTER
        ? Math.min(x, CENTER - gap - 1)
        : Math.max(x, CENTER + gap + 1)
      : x;
    for (let i = 0; i < (pair ? 2 : 1); i++) {
      const e = spawn(w, {
        family: "gunner",
        tier: 0,
        x: lead + i * (lead < CENTER ? gap : -gap),
        y: -70,
      });
      e.ward = 1;
      e.protected = true;
    }
    w.nextEnemy =
      w.time +
      Math.round(
        (210 + random(w, "spawn", 141) - b.phase * 34) * w.rules.density,
      );
    return;
  }
  if (b.action === "align" || b.action === "barrage") return;
  if (w.enemies.length < 3) {
    const x = 80 + random(w, "spawn", WIDTH - 159);
    const pair =
      b.phase === 2 &&
      w.config.mode !== "Easy" &&
      w.enemies.length < 2 &&
      random(w, "spawn", 3) === 0;
    const n = pair ? 2 : 1;
    queue(
      w,
      "Escort",
      Array.from({ length: n }, (_, i) => ({
        family: "drainer",
        drainerEscort: true,
        tier: 0,
        x: clamp(x + i * (x > CENTER ? -160 : 160), 50, WIDTH - 50),
        y: -70,
      })),
      52,
    );
  }
  w.nextEnemy = w.time + Math.round((270 - b.phase * 35) * w.rules.density);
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
