import {
  CENTER,
  HEIGHT,
  RAIL,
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
import { targetRocket, powered } from "./hazards.ts";

// Player-facing collar on the Drainer's independent magnetic rotor.
// Both the renderer and the hit debris use the same bearing and sockets.
export function drainerMount(
  x: number,
  y: number,
  playerX: number,
  layer: number,
) {
  const angle = -Math.atan2(playerX - x, RAIL + 40 - (y + 35));
  const radius = 22 + (layer - 1) * 7;
  return { angle, radius };
}
export const band = (f: Family) =>
  ["gunner", "sniper", "launcher", "drainer"].includes(f);
export const maxTier = (family: Family, level: number) =>
  Math.max(0, level - debut[family]);
const rosters: Family[][] = [
  [],
  ["runner", "runner", "runner", "runner", "runner", "sprinter"],
  // 45 / 20 / 20 / 15, drawn independently throughout the approach.
  [
    ...Array<Family>(9).fill("runner"),
    ...Array<Family>(4).fill("sprinter"),
    ...Array<Family>(4).fill("gunner"),
    ...Array<Family>(3).fill("sniper"),
  ],
  [
    ...Array<Family>(30).fill("runner"),
    ...Array<Family>(12).fill("sprinter"),
    ...Array<Family>(15).fill("gunner"),
    ...Array<Family>(12).fill("sniper"),
    ...Array<Family>(9).fill("armed"),
    ...Array<Family>(15).fill("launcher"),
    ...Array<Family>(7).fill("drainer"),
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
    w.level === 5 ? Math.min(96, 45 + w.time / 270) : w.level === 2 ? 35 : 37;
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
    hp:
      tier + (f === "drainer" ? (s.drainerEscort && w.level === 3 ? 3 : 2) : 1),
    tier,
    age: 0,
    dir: x > CENTER ? -1 : 1,
    delay: 0,
    ward: 0,
    protected: false,
    small: !!s.small,
    formation: !!s.formation,
    guarded: false,
    flash: 0,
    mark: 0,
    wind: 0,
    recoil: 0,
    port: 0,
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
  if (w.level === 4) {
    // Keep the later support-family rule. Never substitute a runner for
    // a rolled gunner or sniper just because another one is still alive.
    if (
      (f === "launcher" || f === "drainer") &&
      (w.enemies.some((e) => e.family === f) ||
        w.enemies.filter((e) => band(e.family)).length >= 3)
    )
      f = "runner";
    if (f === "drone" && w.enemies.length < 2) f = "runner";
  }
  const limit = w.level === 1 ? jumpLimit : stationJump;
  // Honor a telegraphed squad even if another draw occurs before it arrives.
  const [left, right] = w.waveBounds ?? [40, WIDTH - 40];
  const lo = w.lastX < 0 ? left : Math.max(left, w.lastX - limit);
  const hi = w.lastX < 0 ? right : Math.min(right, w.lastX + limit);
  if (!w.plans.length) w.waveBounds = undefined;
  const x = lo + roll(w, hi - lo + 1);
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
  const l = w.level;
  // Build offsets first, then choose a legal center for the WHOLE footprint.
  // Clamping individual tanks could stack a wing at the edge.
  function at(family: Family, x: number, depth = 0, armored = false) {
    units.push({
      family,
      x,
      y: -70 - depth,
      tier: armored ? armor(w, family) : 0,
      formation: true,
    });
  }
  if (l === 3) {
    // The six patterns share one legal roster. The upper support arrives last.
    if (shape === "Triangle") {
      for (let row = 2; row >= 0; row--)
        for (let i = 0; i <= row; i++)
          at("runner", (i - row / 2) * 72, row * 76, true);
    } else if (shape === "Column") {
      const n = 4 + roll(w, 2);
      for (let i = 0; i < n; i++) at("runner", 0, i * 85, true);
      units[0].tier = Math.max(1, units[0].tier);
    } else if (shape === "Pincer") {
      const gap = 150 + roll(w, 95);
      for (let i = 0, n = 2 + roll(w, 2); i < n; i++)
        for (const side of [-1, 1])
          at(
            i === 0 ? "sprinter" : "runner",
            side * (gap + i * 88),
            i * 18,
            true,
          );
    } else if (shape === "Wall" || shape === "Mixed") {
      const n = 4 + roll(w, 3);
      for (let i = 0; i < n; i++)
        at(
          shape === "Mixed" && i === Math.floor(n / 2) ? "armed" : "runner",
          (i - (n - 1) / 2) * 104,
          0,
          true,
        );
    } else {
      at("runner", -156, 0, true);
      at("runner", 156, 0, true);
      at("armed", -54, 78);
      at("armed", 54, 78);
      at(roll(w, 2) ? "drainer" : "launcher", 0, 158);
    }
  } else if (shape === "Triangle") {
    // 72 px spacing leaves a common firing column for a 15 px shell.
    const rows = l === 1 ? 2 : l === 2 || w.waves % 2 === 0 ? 3 : 2;
    for (let row = rows - 1; row >= 0; row--)
      for (let i = 0; i <= row; i++)
        at("runner", (i - row / 2) * 72, row * 76, l > 2 && rows === 2);
  } else if (shape === "Pincer") {
    const gap = 170 + roll(w, 110);
    const perWing = l === 2 ? 2 + roll(w, 2) : 2;
    for (let i = 0; i < perWing; i++)
      for (const side of [-1, 1])
        at(
          i === 0 && (l > 2 || side === 1) ? "sprinter" : "runner",
          side * (gap + 84 * i),
        );
  } else if (l <= 2) {
    const n = (l === 1 ? 4 : 5) + roll(w, 2);
    for (let i = 0; i < n; i++)
      at(
        shape === "Mixed" && i === Math.floor(n / 2) ? "sprinter" : "runner",
        (i - (n - 1) / 2) * 106,
      );
  } else
    switch (shape) {
      case "Wall":
      case "Mixed":
        at("runner", -136);
        at("sprinter", 0);
        at("runner", 136);
        break;
      case "Column":
        for (let i = 0; i < 3; i++) at("runner", 0, i * 76, true);
        break;
      case "Guard":
        at("runner", -80);
        at("runner", 80);
        at("drone", 0, 60);
        break;
      case "Assault":
        at("guard", 0);
        at("armed", -90, 70);
        at("sniper", 90, 70);
        break;
      case "Swarm":
        at("splitter", 0, 25);
        at("runner", -140);
        at("armed", 140);
        break;
    }
  const margin = Math.max(...units.map((s) => Math.abs(s.x))) + 40;
  // Fit the entire footprint inside the same 480 px reach as a solo spawn.
  // During the Pursuer fight the last ordinary spawn is stale. Use the rail.
  const anchor = w.lastX < 0 || w.phase === "fight" ? w.player.x : w.lastX;
  const reach = jumpLimit - (margin - 40);
  const low = l === 1 ? Math.ceil(Math.max(margin, anchor - reach)) : margin;
  const high =
    l === 1
      ? Math.floor(Math.min(WIDTH - margin, anchor + reach))
      : WIDTH - margin;
  const center = low + roll(w, high - low + 1);
  for (const unit of units) unit.x += center;
  // Queue the whole footprint once. Start each vehicle's movement and
  // rusher wind-up only when it physically arrives above the field.
  if (shape === "Wall" || shape === "Mixed") {
    const reverse = roll(w, 2);
    const line = [...units].sort((a, b) => (reverse ? b.x - a.x : a.x - b.x));
    line.forEach((unit, i) => (unit.entryDelay = i * 21));
  } else if (shape === "Pincer") {
    const lead = roll(w, 2);
    units.forEach(
      (unit, i) =>
        (unit.entryDelay = (i % 2 === lead ? 0 : 66) + Math.floor(i / 2) * 18),
    );
  }
  return units;
}
export function queue(w: World, name: string, units: Spawn[], wait = 60) {
  if (!units.length || (w.level > 3 && count(w) + units.length > budget(w)))
    return false;
  if (w.level === 1) {
    const xs = units.map((u) => u.x);
    w.waveBounds = [
      Math.max(40, Math.max(...xs) - jumpLimit),
      Math.min(WIDTH - 40, Math.min(...xs) + jumpLimit),
    ];
  }
  w.plans.push({
    name,
    units,
    due:
      w.time + (w.level <= 2 ? waveLead(w) : Math.round(wait * w.rules.lead)),
  });
  if (units.length >= 3) emit(w, "alarm", units[0].x, 30);
  else if (name === "Deployment") emit(w, "lock", units[0].x, units[0].y);
  return true;
}
export function dueWaves(w: World) {
  for (const plan of w.plans) {
    if (w.time < plan.due) continue;
    plan.units = plan.units.filter((s) => {
      if (w.time < plan.due + (s.entryDelay ?? 0)) return true;
      spawn(w, s);
      return false;
    });
  }
  w.plans = w.plans.filter((p) => p.units.length);
}
export function schedule(w: World) {
  const endless = w.level === 5;
  const pressure = endless ? 1 + w.time / 5400 : 1;
  const density = w.rules.density / pressure;
  const fight = w.phase === "fight";
  if (!fight && w.phase !== "alarm" && w.time >= w.nextEnemy) {
    if (w.level > 3 && count(w) >= budget(w)) w.nextEnemy = w.time + 15;
    else {
      const f = ordinary(w);
      const base =
        w.level <= 2
          ? 65
          : w.level === 3
            ? 70
            : f === "gunner"
              ? 48
              : w.level === 4
                ? 74
                : 90;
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
    else if (w.level === 3)
      name = (["Column", "Wall", "Mixed", "Pincer", "Assault"] as const)[
        roll(w, 5)
      ];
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
      x: clamp(e.x, 72, WIDTH - 72) + dx,
      y,
      tier: 0,
      small: true,
    });
}
// The same pivot and muzzle are used by the simulation and renderer.
export function aim(e: Enemy, mark: number, x = e.x, y = e.y) {
  const dy = RAIL + 36 - (y + 35),
    dx = mark - x,
    dist = Math.hypot(dx, dy);
  const ux = dx / dist,
    uy = dy / dist,
    barrel = e.family === "sniper" ? 62 : 42;
  return { ux, uy, x: x + barrel * ux, y: y + 35 + barrel * uy };
}
export const sniperSpeed = 70;
function aimedFire(w: World, e: Enemy) {
  const sniper = e.family === "sniper";
  if (!e.wind) e.wind = sniper ? Math.round(85 * w.rules.lead) : 24;
  if (e.wind > 1) e.mark = w.player.x;
  if (sniper && e.wind === 10) emit(w, "lock", e.x, e.y);
  if (--e.wind) return;
  e.recoil = 10;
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
// The forward gun is fixed to the rusher's centerline. Its lip meets
// the back of the new 18 px shell before the barrel kicks back.
export const armedMuzzle = 69;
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
    if (e.recoil > 0) e.recoil--;
    if (band(f)) {
      const stop =
        f === "gunner" ? 204 : f === "sniper" || f === "launcher" ? 44 : 168;
      if (e.y < stop) e.y = Math.min(stop, e.y + 4 * speed);
      else if (f === "drainer")
        e.x = approach(e.x, clamp(w.player.x, 140, WIDTH - 140), 1.45 * speed);
      else if (f === "gunner") {
        e.x = clamp(e.x + e.dir * speed * 2, 35, WIDTH - 35);
        if (e.x <= 35 || e.x >= WIDTH - 35) e.dir *= -1;
      }
      if (e.y >= stop && !e.delay) {
        if (f === "gunner" || f === "sniper") aimedFire(w, e);
        if (f === "launcher") {
          targetRocket(w, e);
          e.delay = Math.round(120 * w.rules.interval);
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
        const start = windup,
          go = rush;
        // A rusher in a wall rolls in alongside its squad before winding up.
        v = e.age < start ? (e.formation ? 2 : 1.35) : e.age < go ? 0.4 : 5.4;
        if (e.age === start) emit(w, "charge", e.x, e.y);
      }
      e.guarded = f === "guard" && e.age % 136 >= 65 && e.age % 136 < 117;
      e.y += v * speed;
      if (f === "armed" && !e.delay && e.y >= 0 && e.y + 70 < RAIL - 155) {
        projectile(
          w,
          "ball",
          e.x,
          e.y + armedMuzzle,
          16,
          18,
          6 * w.rules.speed,
          10,
        );
        emit(w, "gun", e.x, e.y + armedMuzzle);
        e.recoil = 10;
        e.delay = Math.round(90 * w.rules.interval);
      }
    }
    if (e.y + e.h > HEIGHT) {
      e.hp = 0;
      w.stats.breaches++;
      hurt(w, 50, false, e.x);
    }
  }
  w.enemies = w.enemies.filter((e) => e.hp > 0);
}
