import { RAIL, clamp, emit, WIDTH } from "./model.ts";
import type { World, Arc, Enemy, Module } from "./model.ts";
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
export function rocket(
  w: World,
  x: number,
  delay: number,
  radius = 130,
  power = 38,
) {
  if (w.level < 5 && w.rockets.length >= 3) return;
  w.rockets.push({
    x: clamp(x, 0, WIDTH),
    y: w.boss?.y ?? 100,
    radius,
    start: w.tick,
    due: w.tick + Math.round(delay * w.rules.lead),
    power,
  });
  emit(w, "lock", x);
}
export function falloff(distance: number, radius: number) {
  return clamp(1 - Math.abs(distance) / radius, 0, 1);
}
export function trap(w: World, x: number, count: number) {
  if (w.traps.length >= count) return;
  const start = w.tick + Math.round(84 * w.rules.lead);
  w.traps.push({
    x: clamp(x, 100, WIDTH - 100),
    r: 95,
    start,
    end: start + 660,
  });
  emit(w, "charge", x);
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
  a.gap + a.drift * clamp((t - a.land) / 24, -1, 1);
export const fieldLeft = (x: number) => x - 250;
export const fieldRight = (x: number) => x + 285;
// A segment is 180 px long, emitted at y=155, advancing by 15 each tick.
// Rendering observes age after the collision step increments it.
export const beamArrival = Math.ceil((RAIL - 155 - 180) / 15);
export const beamEnd = beamArrival + 10;
export function hazards(w: World) {
  const p = w.player;
  for (const r of w.rockets) {
    if (w.tick === r.due - 12) emit(w, "charge", r.x);
    if (w.tick === r.due) {
      hurt(w, r.power * falloff(p.x - r.x, r.radius));
      emit(w, "blast", r.x, RAIL + 33);
    }
  }
  w.rockets = w.rockets.filter((r) => r.due > w.tick);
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
    if (s.age >= beamArrival && s.age < beamEnd && Math.abs(p.x - s.x) < 90)
      touch = true;
    s.age++;
  }
  w.beam = w.beam.filter((s) => s.age <= beamEnd);
  if (w.boss) {
    if (touch && !w.boss.contact) hurt(w, 50);
    w.boss.contact = touch;
  }
}
