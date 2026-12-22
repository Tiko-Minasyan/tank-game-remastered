import { clamp, emit, WIDTH } from "./model.ts";
import type { World, Arc, Enemy, Module, Part } from "./model.ts";
import { hurt } from "./player.ts";

export function powered(w: World, name: Module) {
  const f = w.boss?.fort;
  return (
    !!f &&
    w.tick >= f.powerAt &&
    w.tick < f.powerEnd &&
    f.bays.some((m) => m.name === name && m.hp > 0 && f.routing.includes(m.id))
  );
}
export const flightTicks = 12;
export function rocket(
  w: World,
  source: Enemy | Part,
  x: number,
  delay: number,
  radius = 130,
  power = 38,
) {
  if (w.level < 5 && w.rockets.length >= 3) return;
  const due = w.tick + Math.round(delay * w.rules.lead);
  // Avoid promising a launch that cannot fit inside this power window.
  if ("name" in source && due - flightTicks >= (w.boss?.fort?.powerEnd ?? 0))
    return;
  w.rockets.push({
    source: source.id,
    originX: source.x,
    y: source.y + source.h / 2,
    launched: false,
    x: clamp(x, 0, WIDTH),
    radius,
    start: w.tick,
    due,
    power,
  });
  emit(w, "lock", x);
}
export function falloff(distance: number, radius: number) {
  return clamp(1 - Math.abs(distance) / radius, 0, 1);
}
export function trap(
  w: World,
  x: number,
  count: number,
  fromX: number,
  fromY: number,
) {
  if (w.traps.length >= count) return;
  const start = w.tick + Math.round(84 * w.rules.lead);
  w.traps.push({
    x: clamp(x, 100, 1250),
    r: 95,
    start,
    end: start + 660,
    fromX,
    fromY,
    fired: w.tick,
  });
  emit(w, "charge", fromX, fromY);
}
export function draining(w: World, e: Enemy) {
  return (
    e.hp > 0 &&
    e.family === "drainer" &&
    e.y >= 168 &&
    e.age % 270 >= 95 &&
    Math.abs(e.x - w.player.x) <= 295
  );
}
export function status(w: World) {
  let strength = powered(w, "em") ? 1.55 : 0;
  for (const e of w.enemies)
    if (draining(w, e)) strength = Math.max(strength, 1 + e.tier * 0.18);
  const slowed = w.traps.some(
    (a) =>
      a.start <= w.tick && w.tick < a.end && Math.abs(w.player.x - a.x) < a.r,
  );
  w.player.drain = strength;
  w.player.speed = slowed ? 0.32 : strength ? 0.82 : 1;
}
export const arcCenter = (a: Arc, t: number) =>
  a.gap + a.drift * clamp((t - a.land) / (a.end - a.land - 1), 0, 1);
// Allow the tail at the rail to clear before the player crosses. Keeping
// this interval in ticks avoids tightening it as a side effect of speed.
export const blankRadius = (speed: number) => Math.max(50, speed * 27);
export const fieldLeft = (x: number) => x - 250;
export const fieldRight = (x: number) => x + 285;
export function hazards(w: World) {
  const p = w.player;
  // Resolve contacts first. Until release the specific launcher owns the
  // warning. Once in flight, both ends of the path are fixed in world space.
  w.rockets = w.rockets.filter((r) => {
    if (!r.launched) {
      const f = w.boss?.fort;
      const source =
        w.enemies.find((e) => e.id === r.source && e.family === "launcher") ??
        f?.bays.find(
          (m) =>
            m.id === r.source &&
            m.name === "rocket" &&
            f.routing.includes(m.id) &&
            w.tick >= f.powerAt &&
            w.tick < f.powerEnd,
        );
      if (!source || source.hp <= 0) return false;
      r.originX = source.x;
      r.y = source.y + source.h / 2;
      if (w.tick >= r.due - flightTicks) {
        r.launched = true;
        emit(w, "charge", r.originX, r.y);
      }
    }
    if (w.tick === r.due) {
      hurt(w, r.power * falloff(p.x - r.x, r.radius));
      emit(w, "blast", r.x, 553);
    }
    return r.due > w.tick;
  });
  w.traps = w.traps.filter((r) => r.end > w.tick);
  for (const a of w.arcs)
    if (
      !a.hit &&
      w.tick >= a.land &&
      w.tick < a.end &&
      Math.abs(p.x - arcCenter(a, w.tick)) + 40 > a.half
    ) {
      hurt(w, 32);
      a.hit = true;
    }
  w.arcs = w.arcs.filter((a) => a.end > w.tick);
  let touch = false;
  for (const s of w.beam) {
    if (s.age >= 13 && s.age <= 22 && Math.abs(p.x - s.x) < 90) touch = true;
    s.age++;
  }
  w.beam = w.beam.filter((s) => s.age <= 23);
  if (w.boss) {
    // A one-tick flicker at the moving rear edge is still the same contact.
    // Re-arm after a quarter second completely clear of the beam.
    const b = w.boss;
    if (touch && b.clearTicks >= 15) hurt(w, 50);
    b.clearTicks = touch ? 0 : Math.min(15, b.clearTicks + 1);
    b.contact = touch;
  }
}
