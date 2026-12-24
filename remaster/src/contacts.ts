import type { Box, Enemy, Part, Shot, World, Boss } from "./model.ts";
import { WIDTH, HEIGHT, emit, savePosition, approach } from "./model.ts";
import { hurt, rewardHit } from "./player.ts";
import { split } from "./enemies.ts";
import { falloff } from "./hazards.ts";

// Relative swept AABB. Coordinates are horizontal centers and top edges.
// Return entry time so one shell resolves only its first physical impact.
export function impact(s: Shot, target: Box) {
  const x = s.px - target.px,
    y = s.py - target.py;
  const dx = s.x - target.x - x,
    dy = s.y - target.y - y;
  let start = 0,
    end = 1;
  function cut(origin: number, v: number, min: number, max: number) {
    if (v === 0) return min < origin && origin < max;
    const a = (min - origin) / v,
      b = (max - origin) / v;
    start = Math.max(start, Math.min(a, b));
    end = Math.min(end, Math.max(a, b));
    return start < end;
  }
  const span = (s.w + target.w) / 2;
  return cut(x, dx, -span, span) && cut(y, dy, -s.h, target.h)
    ? start
    : Infinity;
}
type Target = Enemy | Part | Boss;
function strip(w: World, e: Enemy, layer: number) {
  if (e.family === "gunner") {
    w.events.push({
      kind: "plate",
      x: e.x,
      y: e.y + e.h / 2,
      gunnerLayer: layer,
    });
  } else emit(w, "plate", e.x, e.y + e.h * 0.68);
}
function damage(w: World, target: Target, power: number) {
  if ("guarded" in target && target.guarded) return;
  if ("ward" in target && target.ward > 0) {
    target.ward--;
    power--;
    if ("family" in target && w.level === 2) strip(w, target, 1);
    else emit(w, "break", target.x, target.y + target.h / 2);
    if (power <= 0) return;
  }
  if ("family" in target) {
    const layers = target.hp - 1;
    target.hp -= power;
    if (target.hp > 0 && layers > 0) strip(w, target, layers);
    if (target.hp <= 0) {
      w.stats.kills++;
      split(w, target);
    }
  } else {
    target.hp = Math.max(0, target.hp - power);
    if ("name" in target) {
      if (target.name === "core" && w.boss) w.boss.hp = target.hp;
      if (!target.hp) target.returnAt = w.tick + 300;
    }
  }
  target.flash = 5;
  emit(
    w,
    target.hp <= 0 ? "destroy" : "hit",
    target.x,
    target.y + target.h * 0.6,
  );
}
function strike(w: World, s: Shot, targets: Target[]) {
  let first: Target | undefined,
    at = Infinity;
  for (const target of targets) {
    if (target.hp <= 0) continue;
    const t = impact(s, target);
    if (t < at) {
      first = target;
      at = t;
    }
  }
  if (!first) return false;
  if ("guarded" in first && first.guarded) {
    emit(w, "break", first.x, first.y + first.h);
    if (s.type !== "heavy") return true;
  } else {
    w.stats.hits++;
    rewardHit(w, !("family" in first));
  }
  damage(w, first, s.damage);
  if (s.type === "heavy") {
    const cx = first.x,
      cy = first.y + first.h / 2;
    emit(w, "blast", cx, cy);
    for (const t of targets) {
      if (t === first || t.hp <= 0) continue;
      const d = Math.hypot(t.x - cx, t.y + t.h / 2 - cy);
      if (d < 175) damage(w, t, Math.ceil(s.damage * falloff(d, 175)));
    }
  }
  return true;
}
export function contacts(w: World, lastShot = w.uid) {
  const b = w.boss;
  const targets: Target[] = [...w.enemies];
  if (b) targets.push(...(b.fort ? [...b.fort.fixed, ...b.fort.bays] : [b]));
  w.shots = w.shots.filter((s) => {
    if (s.id > lastShot) return true;
    savePosition(s);
    if (s.type === "bolt") {
      const steering = w.rules.steering;
      s.vx = approach(
        s.vx,
        Math.max(-steering, Math.min(steering, (w.player.x - s.x) * 0.22)),
        0.48,
      );
    }
    s.x += s.vx;
    s.y += s.vy;
    if (s.friendly) {
      if (strike(w, s, targets)) return false;
      if (s.y <= 0) {
        w.stats.score = Math.max(0, w.stats.score - 1);
        return false;
      }
    } else {
      // The Pursuer's original 10-tick dodge needs the final 6 px. A
      // continuous corner test hits a full-speed aligned dodge at tick 9.17.
      // Its vertical travel cannot skip the player, so sample on the beat.
      const hit =
        s.type === "slug"
          ? Math.abs(s.x - w.player.x) < (s.w + w.player.w) / 2 &&
            s.y + s.h > w.player.y &&
            s.y < w.player.y + w.player.h
          : impact(s, w.player) < Infinity;
      if (s.type === "pulse") {
        if (hit && w.tick >= (s.nextContact ?? 0)) {
          hurt(w, s.damage);
          s.nextContact = w.tick + 6;
        }
        return s.y < HEIGHT;
      }
      if (hit) {
        hurt(w, s.damage);
        return false;
      }
      if (s.y > HEIGHT || s.x < -50 || s.x > WIDTH + 50) return false;
    }
    return true;
  });
  w.enemies = w.enemies.filter((e) => e.hp > 0);
}
