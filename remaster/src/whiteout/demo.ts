import type { Mission } from "./mission.ts";
import type { Input } from "../model.ts";
import { getPart } from "./mission.ts";

// For the watch button. Every command can also be issued by a human.
// This pilot has precise positions and a rehearsed route through the demo.
export type Route = "flank" | "rush" | "drive" | "late";
export function play(m: Mission, route: Route = "flank"): Input {
  const { w } = m,
    p = w.player,
    b = w.boss,
    t = w.tick;
  const seek = (x: number, fire = false, heavy = false, boost = 140): Input => {
    const d = x - p.x;
    return {
      move: Math.abs(d) > 4 ? Math.sign(d) : 0,
      boost: Math.abs(d) > boost,
      fire,
      heavy,
    };
  };
  const priority = w.enemies
    .filter(
      (e) =>
        !e.guarded &&
        e.y > -28 &&
        e.hp + e.ward >
          w.shots.filter(
            (s) =>
              s.friendly &&
              Math.abs(s.x - e.x) < (e.w + s.w) / 2 &&
              s.y + s.h > e.y,
          ).length,
    )
    .sort((e, f) => f.y - e.y);
  const e = priority[0];
  if (!b) {
    if (e && (e.family !== "launcher" || t > 148)) {
      const d = e.x + (e.family === "launcher" ? 15 * e.dir : 0);
      return seek(d, Math.abs(d - p.x) < 27, false, 190);
    }
    if (t < 145) return seek(487);
    if (t < 300) return seek(742);
    return seek(t < 442 ? 790 : 590);
  }
  if (b.age < 115) return seek(400);
  const f = b.fort!;
  const eng = f.fixed.find((p) => p.name === "engine" && p.hp > 0);
  const rack = getPart(b, "rocket");
  const front = priority.find((a) => a.family !== "sniper" && a.y > 128);
  if (front) return seek(front.x, Math.abs(front.x - p.x) < 34);
  let target = f.fixed[0];
  const door = m.door;
  if (route === "drive" && eng) target = eng;
  if (route === "flank") {
    if (door && b.age > 420 && m.doorEnd - t > 19 && m.doorEnd - t < 100)
      target = door;
    else if (eng && b.age > 390 && b.age < 550) target = eng;
    else if (rack.hp && b.age > 1390) target = rack;
  }
  const dist = Math.max(1, Math.floor((490 - target.y - target.h) / 15) + 1);
  const goal = target.x + (b.x - b.px) * dist;
  if (route === "flank" && target.name === "core") {
    // Leave the threatened lane once, then wait outside it until the salvo passes.
    let left = -Infinity,
      right = Infinity;
    for (const shot of w.shots) {
      if (shot.friendly || shot.y < 331 || shot.y > 550) continue;
      const x = shot.x + shot.vx * Math.max(0, (510 - shot.y) / shot.vy);
      if (x <= p.x) left = Math.max(left, x + 72);
      else right = Math.min(right, x - 72);
    }
    for (const r of w.rockets) {
      if (r.due - t >= 28) continue;
      if (r.x <= p.x) left = Math.max(left, r.x + r.radius + 6);
      else right = Math.min(right, r.x - r.radius - 6);
    }
    const d = Math.max(left, Math.min(right, goal));
    if (Math.abs(goal - d) > 2)
      return seek(d, Math.abs(goal - p.x) < 42, false, 75);
  } else {
    const danger = w.shots.find(
      (s) =>
        !s.friendly &&
        s.y > (route === "late" ? 415 : 331) &&
        s.y < 530 &&
        Math.abs(s.x - p.x) < 65,
    );
    if (danger && target.name === "core" && danger.y < 470) {
      return seek(p.x + (p.x > danger.x ? 1 : -1) * 102);
    }
    for (const r of w.rockets)
      if (r.due - t < 28 && Math.abs(r.x - p.x) < r.radius && target !== rack)
        return seek(
          r.x + (p.x >= r.x ? 1 : -1) * (r.radius + 40),
          false,
          false,
          50,
        );
  }
  const canHit = Math.abs(goal - p.x) < target.w * 0.38;
  const pending = w.shots
    .filter((s) => s.friendly && Math.abs(goal - s.x) < target.w * 0.5)
    .reduce((d, s) => d + s.damage, 0);
  const heavy =
    canHit &&
    !p.heavy &&
    pending < target.hp &&
    ((route === "flank" &&
      (target === eng || target === rack || b.age > 1700)) ||
      route !== "flank");
  return seek(goal, canHit && !heavy && pending < target.hp, heavy, 180);
}
