import {
  WIDTH,
  CENTER,
  box,
  clamp,
  emit,
  modules,
  random,
  savePosition,
} from "./model.ts";
import type { Boss, World, PartName, Part, Fortress, Spawn } from "./model.ts";
import { queue } from "./enemies.ts";
import { powered, rocket, trap } from "./hazards.ts";
import { projectile } from "./player.ts";

const offsets = [-200, -110, 110, 200];
export const advanceLimit = 220;
export function fortress(w: World, b: Boss): Fortress {
  function part(
    name: PartName,
    offset: number,
    width: number,
    hp: number,
    slot = -1,
  ): Part {
    return {
      ...box(b.x + offset, b.y + 20, width, name === "core" ? 151 : 116),
      id: ++w.uid,
      name,
      offset,
      slot,
      hp,
      max: hp,
      ward: 0,
      flash: 0,
      returnAt: 0,
    };
  }
  const utilities = modules.map((name, i) =>
    part(name, offsets[i] ?? 0, 78, 13, i),
  );
  return {
    fixed: [
      part("core", 0, 128, b.max),
      part("door", -285, 72, 12),
      part("door", 285, 72, 12),
      part("engine", -365, 76, 16),
      part("engine", 365, 76, 16),
    ],
    bays: utilities.slice(0, 4),
    reserve: utilities.slice(4),
    routing: [],
    powerAt: 0,
    powerEnd: 0,
    nextPower: w.tick + 165,
    swapAt: 0,
    swapSlot: -1,
    deployAt: w.tick + 360,
    door: 0,
    openUntil: 0,
  };
}
export const incompatible = (a: PartName, b: PartName) =>
  (a === "em" && (b === "trap" || b === "rocket")) ||
  (b === "em" && (a === "trap" || a === "rocket"));
function route(w: World, b: Boss, f: Fortress) {
  // Start on a random live module and select a compatible subset.
  const pool = f.bays.filter((m) => m.hp > 0);
  if (!pool.length) return;
  const chosen: Part[] = [];
  const first = random(w, "combat", pool.length);
  for (
    let i = 0;
    i < pool.length &&
    chosen.length <
      (b.phase >= 2 ? 3 : b.phase || w.config.mode !== "Easy" ? 2 : 1);
    i++
  ) {
    const item = pool[(first + i) % pool.length];
    if (!chosen.some((m) => incompatible(m.name, item.name))) chosen.push(item);
  }
  f.routing = chosen.map((m) => m.id);
  f.powerAt = w.tick + Math.round(102 * w.rules.lead);
  f.powerEnd = f.powerAt + 300;
  f.nextPower =
    f.powerEnd + Math.round((305 - b.phase * 40) * w.rules.interval);
  emit(w, "charge", b.x, b.y);
}
function exchange(w: World, f: Fortress) {
  if (f.swapSlot < 0 || w.tick < f.swapAt) return;
  const old = f.bays[f.swapSlot];
  if (!old.hp && old.returnAt > w.tick) {
    f.swapAt = old.returnAt;
    return;
  }
  const fresh = f.reserve.shift();
  if (fresh) {
    if (old.hp > 0) f.reserve.push(old);
    fresh.slot = f.swapSlot;
    fresh.offset = offsets[f.swapSlot];
    fresh.x = fresh.px = old.x;
    fresh.y = fresh.py = old.y;
    f.bays[f.swapSlot] = fresh;
    emit(w, "ready", fresh.x, fresh.y);
  }
  f.swapSlot = -1;
}
function deploy(w: World, b: Boss, f: Fortress) {
  if (w.tick < f.deployAt) return;
  const doors = f.fixed.filter((m) => m.name === "door" && m.hp > 0);
  f.deployAt = w.tick + Math.round((660 - b.phase * 65) * w.rules.density);
  if (!doors.length || w.enemies.length > 3) return;
  const d = doors[random(w, "combat", doors.length)];
  const units: Spawn[] = [
    {
      family: "runner",
      x: d.x,
      y: d.y + 80,
      tier: b.phase > 0 ? 1 : 0,
      formation: true,
    },
  ];
  if (b.phase >= 1)
    units.push({
      family: b.phase > 1 ? "armed" : "runner",
      x: clamp(d.x - 90 * Math.sign(d.offset), 40, WIDTH - 40),
      y: d.y + 55,
      tier: 0,
    });
  if (queue(w, "Deployment", units, 68)) {
    f.door = d.id;
    f.openUntil = w.tick + Math.round(68 * w.rules.lead) + 22;
  }
}
export function fortStep(w: World, b: Boss, f: Fortress) {
  const engines = f.fixed.filter((m) => m.name === "engine" && m.hp > 0).length;
  b.y = Math.min(
    advanceLimit,
    b.y + (0.021 + 0.011 * b.phase) * (0.34 + engines * 0.33),
  );
  b.x += b.dir * (1.1 + engines * 0.72) * w.rules.speed;
  if (b.x <= 410 || b.x >= WIDTH - 410) b.dir = b.x < CENTER ? 1 : -1;
  for (const m of [...f.fixed, ...f.bays]) {
    savePosition(m);
    m.x = b.x + m.offset;
    m.y = b.y + 20;
    m.flash = Math.max(0, m.flash - 1);
  }
  if (f.powerEnd && w.tick === f.powerEnd) {
    f.routing = [];
    for (const m of [...f.fixed, ...f.bays]) m.ward = 0;
    if (f.reserve.length && f.swapSlot < 0) {
      const live = f.bays.filter((m) => m.hp > 0);
      if (live.length) {
        f.swapSlot = live[random(w, "combat", live.length)].slot;
        f.swapAt = w.tick + 95;
      }
    }
  }
  if (f.swapSlot < 0 && f.reserve.length) {
    const vacant = f.bays.find((m) => !m.hp && m.returnAt - w.tick <= 95);
    if (vacant) {
      f.swapSlot = vacant.slot;
      f.swapAt = Math.max(w.tick + 70, vacant.returnAt);
    }
  }
  exchange(w, f);
  if (w.tick >= f.nextPower && f.swapSlot < 0) route(w, b, f);
  deploy(w, b, f);
  const age = w.tick - f.powerAt;
  const guidance = powered(w, "radar");
  if (age === 0 && powered(w, "defense")) {
    const generator = f.bays.find((m) => m.name === "defense")!;
    for (const part of [...f.bays, ...f.fixed])
      if (
        part.hp &&
        part !== generator &&
        part.name !== "core" &&
        Math.abs(part.x - generator.x) < 225
      )
        part.ward = 1;
  }
  for (const m of f.bays) {
    if (
      !m.hp ||
      !f.routing.includes(m.id) ||
      w.tick < f.powerAt ||
      w.tick >= f.powerEnd
    )
      continue;
    if (m.name === "rocket" && age % 112 === 0)
      rocket(w, w.player.x, 78, 132, 36);
    if (m.name === "trap" && age === 0) trap(w, w.player.x, 1);
    if (m.name === "auxiliary" && age % 46 === 0)
      projectile(
        w,
        "ball",
        m.x,
        m.y + 90,
        23,
        24,
        7 * w.rules.speed,
        12,
        guidance ? clamp((w.player.x - m.x) * 0.03, -4, 4) : 0,
      );
  }
  const urgent = b.y === advanceLimit;
  if (b.age >= b.fireAt) {
    b.fireAt =
      b.age + Math.round((urgent ? 39 : 51 - b.phase * 3) * w.rules.interval);
    b.burst = 5;
    b.nextShot = b.age;
  }
  if (b.burst && b.age >= b.nextShot) {
    b.nextShot += 6;
    b.burst--;
    projectile(
      w,
      "ball",
      b.x,
      b.y + 171,
      36,
      38,
      (urgent ? 11 : 9.5) * w.rules.speed,
      10,
      guidance ? clamp((w.player.x - b.x) * 0.025, -3, 3) : 0,
    );
    if (b.burst === 4) emit(w, "boom", b.x, b.y + 170);
  }
}
