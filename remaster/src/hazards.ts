import { RAIL, HEIGHT, clamp, emit, WIDTH } from "./model.ts";
import type { World, Arc, Boss, Enemy, Module, Rocket } from "./model.ts";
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
// Coordinates relative to the launcher's top center. Both renderer and
// simulation use these four tubes, alternating left and right.
export function tubePort(port: number) {
  return { x: port % 2 === 0 ? -16 : 16, y: port < 2 ? 37 : 15 };
}
export function targetRocket(w: World, e: Enemy) {
  const launch = w.tick + Math.round(47 * w.rules.lead);
  const port = e.port;
  e.port = (port + 1) % 4;
  w.rockets.push({
    source: e.id,
    port,
    x: w.player.x,
    y: e.y,
    start: w.tick,
    launch,
    due: launch + Math.round(18 / w.rules.speed),
    power: 38,
    radius: 130,
  });
  emit(w, "lock", w.player.x);
}
export function flight(r: Rocket, t: number) {
  const k = clamp((t - r.launch!) / (r.due - r.launch!), 0, 1);
  const { x, y } = r.origin!;
  return { x: x + (r.x - x) * k, y: y + (RAIL + 36 - y) * k };
}
export function falloff(distance: number, radius: number) {
  return clamp(1 - Math.abs(distance) / radius, 0, 1);
}
export function trap(w: World, x: number, count: number) {
  if (w.traps.length >= count) return;
  const start = w.tick + Math.round(84 * w.rules.lead);
  w.traps.push({
    x: w.level === 3 ? clamp(x, 142, WIDTH - 142) : clamp(x, 100, WIDTH - 100),
    r: w.level === 3 ? 142 : 95,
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
    Math.abs(e.x - w.player.x) <= 295
  );
}
export function status(w: World) {
  let strength = powered(w, "em") ? 1.55 : 0;
  for (const e of w.enemies)
    if (draining(w, e)) strength = Math.max(strength, 1);
  const slowed = w.traps.some(
    (a) =>
      a.start <= w.tick && w.tick < a.end && Math.abs(w.player.x - a.x) < a.r,
  );
  w.player.drain = strength;
  w.player.speed = slowed
    ? w.level === 3
      ? 0.35
      : 0.32
    : strength
      ? strength === 1
        ? 0.85
        : 0.82
      : 1;
}
// Angles are measured from straight down towards +X. Rendering and
// collision use the same rotating sector and outer/inner radii.
export const emitterY = 99,
  ringWidth = 16;
export function ringAngle(a: Arc, t: number) {
  const q = clamp((t - a.start) / (a.land - a.start), 0, 1.24);
  return a.gap + a.drift * (1 - q);
}
export const arcCenter = (a: Arc, t: number) =>
  a.x + Math.tan(ringAngle(a, t)) * (RAIL + 40 - a.y);
export const radiusAt = (a: Arc, t: number) => (t - a.start) * a.speed;
export function rings(w: World, x: number, phase: number) {
  const dir = w.boss!.dir;
  const speed = (phase === 2 ? 6.6 : 6) * w.rules.speed;
  const far = Math.hypot(Math.max(x, WIDTH - x), HEIGHT - emitterY);
  for (let i = 0; i <= phase; i++) {
    const sign = i % 2 ? -dir : dir;
    const start =
      w.tick + 42 + i * Math.round((phase === 2 ? 91 : 105) * w.rules.interval);
    const offset = sign * (phase === 2 ? 132 : 112);
    const land =
      start + Math.round(Math.hypot(offset, RAIL + 40 - emitterY) / speed);
    w.arcs.push({
      x,
      y: emitterY,
      start,
      land,
      speed,
      end: start + Math.ceil((far + ringWidth) / speed) + 1,
      gap: Math.atan2(offset, RAIL + 40 - emitterY),
      drift: -sign * 0.56,
      half: phase === 2 ? 0.235 : 0.26,
      hit: false,
    });
  }
  emit(w, "charge", x, emitterY);
}
// Clip the 80 × 80 hitbox to the solid side of each gap ray. At a
// given height, the nearest point to the origin lies on the vertical
// face or ray. Both distances increase with y. The farthest point is
// a corner or an intersection of that ray with a box edge.
export function ringContact(a: Arc, t: number, px: number) {
  const r = radiusAt(a, t),
    top = RAIL - a.y,
    bottom = HEIGHT - a.y;
  if (r + ringWidth / 2 < top) return false;
  const angle = ringAngle(a, t);
  for (const side of [-1, 1]) {
    // Reflect the left half so both exterior regions have x >= slope*y.
    const slope = Math.tan(angle + side * a.half) * side;
    const left = (px - a.x) * side - 40,
      right = left + 80;
    let low = top,
      high = bottom;
    if (slope < 0) low = Math.max(top, right / slope);
    else if (slope > 0) high = Math.min(bottom, right / slope);
    else if (right < 0) continue;
    if (low > high) continue;
    const nearX = clamp(0, Math.max(left, slope * low), right);
    const near = Math.hypot(nearX, low);
    const far = Math.hypot(
      Math.max(Math.abs(right), Math.abs(Math.max(left, slope * high))),
      high,
    );
    if (near <= r + ringWidth / 2 && far >= r - ringWidth / 2) return true;
  }
  return false;
}
export const fieldLeft = (x: number) => x - 250;
export const fieldRight = (x: number) => x + 285;
export const muzzleY = 155,
  beamStep = 15,
  beamWidth = 36,
  breakRadius = 108;
// At age 1 the first strip occupies [muzzleY, muzzleY + beamStep].
export const beamArrival = Math.floor((RAIL - muzzleY) / beamStep);
export const beamEnd = Math.ceil((HEIGHT - muzzleY) / beamStep);
export const liveStrip = (age: number) => age > beamArrival && age <= beamEnd;
export function breakOpen(w: World, b: Boss) {
  const distance = (b.x - b.gap) * b.dir;
  return (
    b.action === "sweep" &&
    distance >= -breakRadius + b.scanSpeed * (beamEnd - 1) &&
    distance <= breakRadius + b.scanSpeed * beamArrival &&
    !w.beam.some((s) => liveStrip(s.age))
  );
}
export function hazards(w: World) {
  const p = w.player;
  for (const r of w.rockets) {
    if (r.source !== undefined && !r.origin) {
      // Resolve after shells. A kill on the launch tick cancels the lock.
      const e = w.enemies.find((e) => e.id === r.source && e.hp > 0);
      if (!e) {
        r.due = -1;
        continue;
      }
      if (w.tick === r.launch) {
        const port = tubePort(r.port!);
        r.origin = { x: e.x + port.x, y: e.y + port.y };
        e.recoil = 10;
        emit(w, "launch", r.origin.x, r.origin.y);
      }
    } else if (r.source === undefined && w.tick === r.due - 12)
      emit(w, "charge", r.x);
    if (w.tick === r.due) {
      hurt(w, r.power * falloff(p.x - r.x, r.radius));
      emit(w, "blast", r.x, RAIL + 33);
    }
  }
  w.rockets = w.rockets.filter((r) => r.due > w.tick);
  w.traps = w.traps.filter((r) => r.end > w.tick);
  for (const a of w.arcs) {
    if (w.tick === a.start) emit(w, "ring", a.x, a.y);
    if (
      !a.hit &&
      w.tick >= a.start &&
      w.tick < a.end &&
      ringContact(a, w.tick, p.x)
    ) {
      hurt(w, 32);
      a.hit = true;
    }
  }
  w.arcs = w.arcs.filter((a) => a.end > w.tick);
  let touch = false;
  const wasLive = w.beam.some((s) => liveStrip(s.age));
  for (const s of w.beam) {
    s.age++;
    if (liveStrip(s.age) && Math.abs(p.x - s.x) < p.w / 2 + beamWidth / 2)
      touch = true;
  }
  w.beam = w.beam.filter((s) => s.age <= beamEnd);
  if (w.boss) {
    if (wasLive && breakOpen(w, w.boss)) emit(w, "break", w.boss.gap);
    if (touch && !w.boss.contact) hurt(w, 50);
    w.boss.contact = touch;
  }
}
