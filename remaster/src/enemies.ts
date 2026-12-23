import {
  approach,
  box,
  clamp,
  debut,
  emit,
  random,
  savePosition,
  WIDTH,
} from "./model.ts";
import type { World, Enemy, Spawn, Family } from "./model.ts";
import { projectile, hurt } from "./player.ts";
import { rocket, powered } from "./hazards.ts";

export const band = (f: Family) =>
  ["gunner", "sniper", "launcher", "drainer"].includes(f);
export const maxTier = (family: Family, level: number) =>
  Math.max(0, level - debut[family]);
const rosters: Family[][] = [
  [],
  ["runner", "runner", "runner", "runner", "runner", "sprinter"],
  // Ordinary Level II draws. Persistent snipers are rare and independent.
  [
    ...Array<Family>(11).fill("runner"),
    ...Array<Family>(4).fill("sprinter"),
    "gunner",
    "gunner",
    "gunner",
    "gunner",
    "sniper",
  ],
  [
    "runner",
    "runner",
    "sprinter",
    "armed",
    "armed",
    "guard",
    "gunner",
    "launcher",
    "drainer",
    "sniper",
  ],
  [
    "runner",
    "sprinter",
    "armed",
    "guard",
    "gunner",
    "launcher",
    "drainer",
    "sniper",
    "splitter",
    "splitter",
    "drone",
  ],
];
const roll = (w: World, n: number) => random(w, "spawn", n);
export function armor(w: World, f: Family) {
  const cap = maxTier(f, w.level);
  let tier = 0;
  const chance =
    w.level === 5 ? Math.min(96, 45 + w.time / 270) : w.level === 2 ? 30 : 37;
  while (tier < cap && roll(w, 100) < chance) tier++;
  return tier;
}
export function spawn(w: World, s: Spawn) {
  const { family: f, x, y } = s;
  const tier = clamp(s.tier, 0, maxTier(f, w.level));
  const size = s.small ? 40 : f === "armed" ? 80 : f === "drone" ? 54 : 70;
  const unit: Enemy = {
    ...box(clamp(x, size / 2, WIDTH - size / 2), y, size, Math.min(size, 70)),
    id: ++w.uid,
    family: f,
    hp: tier + 1,
    tier,
    age: 0,
    dir: x > 675 ? -1 : 1,
    delay: 0,
    ward: 0,
    protected: false,
    small: !!s.small,
    formation: !!s.formation,
    guarded: false,
    flash: 0,
    mark: 0,
    wind: 0,
  };
  w.enemies.push(unit);
  return unit;
}
export function budget(w: World) {
  return w.level === 5
    ? 12 + Math.floor(w.time / 1800)
    : Math.floor([0, 6, 8, 11, 13][w.level] / w.rules.density) + 2;
}
function count(w: World) {
  return w.enemies.length + w.plans.reduce((n, p) => n + p.units.length, 0);
}
export const jumpLimit = 480,
  stationJump = 675;
export const windup = 49,
  rush = windup + 24;
export const waveLead = (w: World) =>
  w.level <= 2
    ? Math.min(90, Math.round(60 * w.rules.lead))
    : Math.round(60 * w.rules.lead);
function ordinary(w: World) {
  const pool = rosters[Math.min(4, w.level)];
  let f = pool[roll(w, pool.length)];
  if (w.level >= 3 && w.level < 5) {
    const ranged = w.enemies.filter((e) => band(e.family));
    if (
      (band(f) &&
        (ranged.length >= 3 ||
          ranged.some((e) => e.family === f && f !== "gunner"))) ||
      (f === "drone" && w.enemies.length < 2)
    )
      f = "runner";
  }
  const limit = w.level === 2 ? stationJump : jumpLimit;
  const bounded = w.level <= 2 && w.lastX >= 0;
  const lo = bounded ? Math.max(40, w.lastX - limit) : 40;
  const hi = bounded ? Math.min(1310, w.lastX + limit) : 1310;
  let x = lo + roll(w, hi - lo + 1);
  if (w.lastX >= 0 && w.level > 2 && w.level < 5)
    x = clamp(x, w.lastX - 1050, w.lastX + 1050);
  w.lastX = x;
  spawn(w, { family: f, tier: armor(w, f), x, y: 0 });
  return f;
}
export type Shape =
  | "Mixed"
  | "Triangle"
  | "Wall"
  | "Column"
  | "Pincer"
  | "Guard"
  | "Assault"
  | "Swarm";
const formations: Shape[] = [
  "Triangle",
  "Wall",
  "Column",
  "Pincer",
  "Assault",
  "Guard",
  "Swarm",
];
export function formation(w: World, shape: Shape) {
  const units: Spawn[] = [];
  const x = 210 + roll(w, 920),
    l = w.level;
  function at(family: Family, dx: number, y = 0, armored = false) {
    units.push({
      family,
      x: clamp(x + dx, 40, 1310),
      y,
      tier: armored ? armor(w, family) : 0,
      formation: true,
    });
  }
  if (l === 1) {
    // The point crosses the edge first. A 15 px shell centered within
    // 6.5 px of the axis can still hit either trailing runner.
    if (shape === "Triangle") {
      at("runner", -36, -146);
      at("runner", 36, -146);
      at("runner", 0, -70);
    } else {
      at("runner", -124, -70);
      at(shape === "Mixed" ? "sprinter" : "runner", 0, -70);
      at("runner", 124, -70);
    }
    return units;
  }
  if (l === 2) {
    if (shape === "Triangle") {
      at("runner", -36, -146, true);
      at("runner", 36, -146, true);
      at("runner", 0, -70, true);
    } else if (shape === "Pincer") {
      const gap = 170 + roll(w, 110);
      const center = clamp(x, 40 + gap, 1310 - gap);
      at("runner", center - x - gap, -70, true);
      at("sprinter", center - x + gap, -70, true);
    } else {
      for (const dx of [-155, 0, 155])
        at(shape === "Mixed" && !dx ? "sprinter" : "runner", dx, -70, true);
    }
    return units;
  }
  switch (shape) {
    case "Triangle": {
      const rows = l >= 3 && w.waves % 2 === 0 ? 3 : 2;
      for (let row = 0; row < rows; row++)
        for (let i = 0; i < rows - row; i++)
          at("runner", (i - (rows - row - 1) / 2) * 35, row * 35, rows === 2);
      break;
    }
    case "Wall":
      at("runner", -136);
      at("sprinter", 0);
      at("runner", 136);
      break;
    case "Column":
      for (let i = 0; i < 3; i++) at("runner", 0, i * 70, true);
      break;
    case "Pincer":
      at("sprinter", -185);
      at("sprinter", 185);
      break;
    case "Guard":
      at("runner", -80, 54);
      at("runner", 80, 54);
      at("drone", 0);
      break;
    case "Assault":
      at("guard", 0, 70);
      at("armed", -90);
      at("sniper", 90);
      break;
    case "Swarm":
      at("splitter", 0);
      at("runner", -140, 25);
      at("armed", 140, 25);
      break;
  }
  return units;
}
export function queue(w: World, name: string, units: Spawn[], wait = 60) {
  if (w.level !== 2 && count(w) + units.length > budget(w)) return false;
  w.plans.push({
    name,
    units,
    due:
      w.time + (w.level <= 2 ? waveLead(w) : Math.round(wait * w.rules.lead)),
  });
  emit(w, "alarm", units[0]?.x, 30);
  return true;
}
export function dueWaves(w: World) {
  for (const plan of w.plans)
    if (w.time === plan.due) for (const s of plan.units) spawn(w, s);
  w.plans = w.plans.filter((p) => p.due > w.time);
}
export function schedule(w: World) {
  const endless = w.level === 5;
  const pressure = endless ? 1 + w.time / 5400 : 1;
  const density = w.rules.density / pressure;
  const fight = w.phase === "fight";
  if (!fight && w.phase !== "alarm" && w.time >= w.nextEnemy) {
    if (w.level !== 2 && count(w) >= budget(w)) w.nextEnemy = w.time + 15;
    else {
      const f = ordinary(w);
      const base =
        w.level === 2 ? 90 : f === "gunner" ? 48 : w.level === 4 ? 74 : 90;
      w.nextEnemy = w.time + Math.max(5, Math.round(base * density));
    }
  }
  if (
    (!fight || w.level === 1) &&
    w.phase !== "alarm" &&
    w.time + waveLead(w) >= w.nextWave
  ) {
    const available = [0, 2, 4, 5, 7, 7][w.level];
    // Keep the first triangle and the post-enrage cadence. The faster
    // group takes the wall's slot in the enraged escort pool.
    let name: Shape;
    if (w.waves % 3 === 0) name = "Triangle";
    else if (w.level === 1) {
      const pick = roll(w, 4);
      name =
        pick < 2 ? "Triangle" : pick === 2 && !w.boss?.phase ? "Wall" : "Mixed";
    } else if (w.level === 2)
      name = (["Wall", "Mixed", "Mixed", "Pincer"] as const)[roll(w, 4)];
    else name = formations[roll(w, available)];
    if (queue(w, name, formation(w, name))) {
      w.waves++;
      w.nextWave += Math.max(
        145,
        Math.round((w.boss?.phase ? 710 : 900) * density),
      );
    } else w.nextWave += 60;
  }
}
export function split(w: World, e: Enemy) {
  if (e.family !== "splitter") return;
  const y = Math.min(e.y, 345);
  for (const dx of [-44, 44])
    spawn(w, {
      family: "runner",
      x: clamp(e.x, 72, 1278) + dx,
      y,
      tier: 0,
      small: true,
    });
}
// The same pivot and muzzle are used by the simulation and renderer.
export function aim(e: Enemy, mark: number, x = e.x, y = e.y) {
  const dy = 556 - (y + 35),
    dx = mark - x,
    dist = Math.hypot(dx, dy);
  const ux = dx / dist,
    uy = dy / dist,
    barrel = e.family === "sniper" ? 62 : 42;
  return { ux, uy, x: x + barrel * ux, y: y + 35 + barrel * uy };
}
export const sniperSpeed = 64;
function stationFire(w: World, e: Enemy) {
  const sniper = e.family === "sniper";
  if (!e.wind) e.wind = sniper ? Math.round(85 * w.rules.lead) : 24;
  if (e.wind > 1) e.mark = w.player.x;
  if (sniper && e.wind === 10) emit(w, "lock", e.x, e.y);
  if (--e.wind) return;
  const a = aim(e, e.mark);
  const v = (sniper ? sniperSpeed : 7.4) * w.rules.speed;
  const d = sniper ? 17 : 19;
  projectile(
    w,
    sniper ? "sniper" : "ball",
    a.x,
    a.y - d / 2,
    d,
    d,
    v * a.uy,
    sniper ? 24 : 13,
    v * a.ux,
  );
  emit(w, sniper ? "rifle" : "gun", a.x, a.y);
  e.delay = Math.round(
    (sniper ? 155 : e.protected && w.boss?.phase ? 65 : 84) * w.rules.interval,
  );
}
function snipe(w: World, e: Enemy) {
  if (e.wind === 0) {
    if (w.tick < w.nextSniper) return;
    e.wind = Math.round(92 * w.rules.lead);
    w.nextSniper = w.tick + e.wind + 60;
    emit(w, "charge", e.x, e.y);
  }
  if (e.wind >= 3) e.mark = w.player.x;
  if (e.wind === 3) emit(w, "lock", e.mark);
  if (!--e.wind) {
    const dx = e.mark - e.x,
      dy = 556 - e.y - e.h;
    const speed = (146 * w.rules.speed) / Math.hypot(dx, dy);
    projectile(w, "sniper", e.x, e.y + e.h, 17, 19, dy * speed, 24, dx * speed);
    e.delay = Math.round(160 * w.rules.interval);
    emit(w, "boom", e.x, e.y);
  }
}
export function enemyStep(w: World) {
  const haste = powered(w, "accelerator") ? 1.25 : 1;
  const escortWard = powered(w, "escort");
  const crowd = w.level === 5 ? 1 + w.time / 45000 : 1;
  const speed = w.rules.speed * haste * crowd;
  const drones = w.enemies.filter((e) => e.family === "drone");
  for (const e of w.enemies) {
    savePosition(e);
    e.age++;
    e.flash = Math.max(0, e.flash - 1);
    const f = e.family;
    if (
      !e.protected &&
      f !== "drone" &&
      (escortWard ||
        drones.some((d) => d.hp > 0 && Math.hypot(e.x - d.x, e.y - d.y) < 160))
    ) {
      e.protected = true;
      e.ward = 1;
    }
    if (e.delay > 0) e.delay--;
    if (band(f)) {
      const stop =
        f === "gunner" ? 204 : w.level === 2 && f === "sniper" ? 44 : 168;
      if (e.y < stop) e.y = Math.min(stop, e.y + 4 * speed);
      else if (f === "drainer")
        e.x = approach(e.x, clamp(w.player.x, 140, 1210), 1.45 * speed);
      else if (f === "gunner" || f === "launcher") {
        e.x = clamp(e.x + e.dir * speed * (f === "launcher" ? 1 : 2), 35, 1315);
        if (e.x <= 35 || e.x >= 1315) e.dir *= -1;
      }
      if (e.y >= stop && !e.delay) {
        if (w.level === 2) {
          stationFire(w, e);
          continue;
        }
        if (f === "sniper") snipe(w, e);
        if (f === "launcher") {
          rocket(w, w.player.x, 78);
          e.delay = Math.round(216 * w.rules.interval);
        }
        if (f === "gunner") {
          projectile(w, "ball", e.x, e.y + 70, 25, 20, 6 * w.rules.speed, 15);
          e.delay = Math.round(60 * w.rules.interval);
        }
      }
    } else if (f === "drone") {
      const mate = w.enemies.find(
        (a) =>
          a.family !== "drone" &&
          Math.abs(a.x - e.x) < 200 &&
          Math.abs(a.y - e.y) < 180,
      );
      if (mate) {
        e.x = approach(e.x, mate.x, 1);
        e.y = approach(e.y, Math.max(0, mate.y - 60), 3 * speed);
      } else e.y += 2 * speed;
    } else {
      let v = e.small ? 3.2 : f === "runner" && !e.tier && !e.formation ? 3 : 2;
      if (f === "sprinter") {
        const start = w.level <= 2 ? windup : 108,
          go = w.level <= 2 ? rush : 150;
        // A rusher in a wall rolls in alongside its squad before winding up.
        v =
          e.age < start
            ? w.level <= 2 && e.formation
              ? 2
              : 1.35
            : e.age < go
              ? 0.4
              : 5.4;
        if (e.age === start) emit(w, "charge", e.x, e.y);
      }
      e.guarded = f === "guard" && e.age % 136 >= 65 && e.age % 136 < 117;
      e.y += v * speed;
      if (f === "armed" && !e.delay) {
        projectile(w, "ball", e.x, e.y + 65, 25, 20, 6 * w.rules.speed, 10);
        e.delay = Math.round(90 * w.rules.interval);
      }
    }
    if (e.y + e.h > 600) {
      e.hp = 0;
      w.stats.breaches++;
      hurt(w, 50, false, e.x);
    }
  }
  w.enemies = w.enemies.filter((e) => e.hp > 0);
}
