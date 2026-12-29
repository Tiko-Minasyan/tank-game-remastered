// Reads visible state, returns player commands. Never writes to the simulation.
import { start, step, continueRun } from "../src/game.ts";
import {
  CENTER,
  WIDTH,
  HEIGHT,
  RAIL,
  config,
  clamp,
  stageDuration,
  fuelCapacity,
  fuelRecharge,
} from "../src/model.ts";
import { band } from "../src/enemies.ts";
import { arcCenter } from "../src/hazards.ts";
import { pathToFileURL } from "node:url";
const dodges = new WeakMap();
const escapes = new WeakMap();
// Common aim selection for comparisons. Reads no boss timers.
export function selectTarget(w, intercept = false) {
  const p = w.player.x;
  const candidates = w.enemies
    .map((e) => {
      const move =
        band(e.family) &&
        e.y >= 158 &&
        ["gunner", "launcher"].includes(e.family);
      const x =
        e.x +
        (move ? e.dir * (e.family === "gunner" ? 28 : 14) * w.rules.speed : 0);
      const n = w.shots.filter(
        (s) =>
          s.friendly && s.y + s.h > e.y && Math.abs(s.x - x) < (e.w + 10) / 2,
      ).length;
      const value =
        (band(e.family)
          ? e.family === "sniper"
            ? 40
            : 200
          : e.family === "sprinter"
            ? 10
            : 190 - e.y / 2) +
        Math.abs(x - p) * 0.12;
      // Rehearsed late approaches must not stall on an invulnerable guard
      // while a column of runners crosses the line.
      return { x, value, needs: e.hp + e.ward - n, guarded: e.guarded };
    })
    .filter((t) => t.needs > 0 && !(intercept && t.guarded))
    .sort((a, b) => a.value - b.value);
  return candidates[0];
}
// Use only visible rounds. Track the moving stream until it has cleared the rail.
// Wait to boost until the stream is close, leaving fuel for a reversal.
function crossFire(w, goal) {
  const x = w.player.x,
    b = w.boss;
  const pull = b?.action === "pull",
    field = b?.action === "field";
  if (pull || field) {
    if (!escapes.has(w)) escapes.set(w, b.x < CENTER ? 1 : -1);
    if (field && b.x + 325 >= WIDTH - 40) escapes.set(w, -1);
    if (field && b.x - 290 <= 40) escapes.set(w, 1);
    const dir = escapes.get(w);
    goal = pull ? (dir > 0 ? WIDTH - 40 : 40) : b.x + dir * 390;
  }
  const near = w.shots.filter(
    (s) => !s.friendly && s.y < HEIGHT && s.y + s.h + s.vy * 29 > RAIL - 5,
  );
  const usual = {
    move: Math.abs(x - goal) < 4 ? 0 : Math.sign(goal - x),
    boost: Math.abs(x - goal) > 160,
  };
  if (!near.length) return usual;
  let best = Infinity,
    result = usual;
  // Allow some travel toward the target, followed by a single sustained dodge.
  for (const before of [usual.move * 6, usual.move * 12, 0, -6, 6])
    for (const after of [-6, 6, -12, 12])
      for (const turn of [1, 6, 13, 22]) {
        let cost = 0,
          px = x,
          fuel = w.player.fuel;
        const shots = near.map((s) => ({ ...s }));
        for (let i = 1; i <= 42; i++) {
          const speed = i <= turn ? before : after;
          const boost = Math.abs(speed) > 6 && fuel >= 2;
          if (boost) cost += 2;
          const prev = px;
          px = clamp(px + Math.sign(speed) * (boost ? 12 : 6), 40, WIDTH - 40);
          fuel = boost ? fuel - 2 : Math.min(fuelCapacity, fuel + fuelRecharge);
          if (pull)
            px += clamp(b.x - px, -2 * w.rules.speed, 2 * w.rules.speed);
          cost += Math.abs(px - goal) * 0.015;
          for (const s of shots) {
            if (s.y >= HEIGHT) continue;
            if (s.type === "bolt")
              s.vx += clamp(
                clamp((px - s.x) * 0.22, -w.rules.steering, w.rules.steering) -
                  s.vx,
                -0.48,
                0.48,
              );
            const prevX = s.x;
            s.x += s.vx;
            s.y += s.vy;
            if (s.y + s.h > RAIL) {
              const gap =
                Math.min(Math.abs(s.x - px), Math.abs(prevX - prev)) -
                40 -
                s.w / 2;
              if (gap < 0.1) {
                cost += 10000 - i * 38;
                s.y = HEIGHT;
              } else if (gap < 10) cost += 3;
            }
          }
          if (cost >= best) break;
        }
        if (cost < best) {
          best = cost;
          result = { move: Math.sign(before), boost: Math.abs(before) > 6 };
        }
      }
  return result;
}
export function pilot(w, dismantle = false, alternate = false, spec = {}) {
  const p = w.player.x,
    b = w.boss;
  const target = selectTarget(w, spec.intercept);
  let aim = target?.x ?? w.plans[0]?.units[0].x ?? CENTER,
    shoot = !!target && !target.guarded && Math.abs(p - aim) < (spec.aim ?? 32),
    goal = aim,
    burst = false;
  const time = w.time;
  if (!target && !b && w.level === 1) goal = CENTER;
  if (b) {
    const dir = b.dir;
    let lead =
      b.x +
      dir *
        (b.stage === 1
          ? 0
          : b.stage === 4
            ? ((RAIL - 30 - b.y - 171) / 15) * 2.5
            : (spec.beat ?? 70) * w.rules.speed);
    if (dismantle && b.fort) {
      const engine = b.fort.fixed.find((m) => m.name === "engine" && m.hp > 0);
      if (engine) lead += engine.offset;
    }
    if (!target) goal = lead;
    shoot ||= Math.abs(p - lead) < (b.fort ? 43 : 64);
    burst = Math.abs(p - lead) < 44;
    if (b.stage === 1 && w.player.ammo <= 1)
      shoot = !!target && Math.abs(target.x - p) < 32;
    if (b.stage === 1) {
      if (!target) goal = b.x;
      if (b.fireAt - b.age === (spec.lead ?? 8))
        dodges.set(w, {
          sign: p >= CENTER ? -1 : 1,
          until: b.fireAt + (spec.turn ?? 16),
        });
      const dodge = dodges.get(w);
      if (dodge && b.age < dodge.until) goal = p + dodge.sign * 140;
    }
    // Select the longer escape once per magnetic pull.
    if (b.action === "patrol") escapes.delete(w);
    if (b.action === "seek" || b.action === "return")
      goal = clamp(goal, 310, WIDTH - 310);
    if (b.action === "sweep") {
      const side = (b.x - b.gap) * b.dir < 0 ? dir : -dir;
      const safety = side === dir ? 93 : 159;
      if (!target || side * (goal - b.x) < safety) goal = b.x + side * safety;
      if (side === dir)
        shoot ||= Math.abs(p - b.x - dir * 20 * b.scanSpeed) < 79;
    }
  }
  if (w.level === 2) return { ...crossFire(w, goal), fire: shoot };
  const lateDodge = (alternate || dismantle) && b?.stage === 4;
  const danger = w.shots.filter(
    (s) =>
      !s.friendly &&
      s.y + s.h - (RAIL - 520) > (lateDodge ? 420 : (spec.dodge ?? 363)) &&
      s.y < HEIGHT &&
      Math.abs(s.x - p) < (s.w + 80) / 2 + (lateDodge ? 20 : 38),
  );
  if (
    danger.length &&
    b?.stage !== 1 &&
    b?.action !== "pull" &&
    b?.action !== "field" &&
    b?.action !== "sweep"
  ) {
    const s = danger.sort((a, b) => b.y - a.y)[0];
    goal = p + (p >= s.x ? 1 : -1) * 148;
  }
  for (const r of w.rockets)
    if (r.due - w.tick < 24 && Math.abs(r.x - p) < r.radius)
      goal = r.x + (p >= r.x ? 1 : -1) * (r.radius + 55);
  for (const a of w.arcs)
    if (w.tick >= a.land - 40 && w.tick < a.end)
      goal = arcCenter(a, Math.max(a.land, w.tick));
  return {
    move: Math.abs(goal - p) < 4 ? 0 : Math.sign(goal - p),
    boost: Math.abs(goal - p) > (spec.run ?? 105) && w.player.fuel > 4,
    fire: shoot,
    heavy:
      burst ||
      (!b &&
        shoot &&
        w.enemies.length >= 3 &&
        time + 1300 < stageDuration[w.level]),
  };
}
export function run(mode, seed, dismantle = false, alternate = false) {
  const w = start(config(mode, seed));
  let was = "",
    trace = [];
  for (let tick = 0; tick < 60 * 1100; tick++) {
    const now = w.level + w.phase;
    if (was !== now) {
      trace.push([
        w.level,
        w.phase,
        Number((w.tick / 60).toFixed(1)),
        Math.ceil(w.player.hp),
        Math.ceil(w.player.shield),
        w.stats.score,
        w.boss?.hp,
      ]);
      was = now;
    }
    if (w.phase === "over" || w.phase === "lost") break;
    if (w.phase === "clear") continueRun(w);
    step(w, pilot(w, dismantle, alternate));
  }
  return {
    mode,
    seed,
    dismantle,
    trace,
    clear: w.cleared,
    duration: w.endlessTicks,
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [mode = "Normal", total = "5", path] = process.argv.slice(2);
  for (let seed = 1; seed <= Number(total); seed++) {
    const r = run(mode, seed, path === "parts", path === "alternate");
    console.log(seed, JSON.stringify(r.trace));
    if (r.clear) break;
  }
}

// Rehearsed input policies for the two high difficulty clear fixtures.
// The fixed strategy comparison intentionally does not use these settings.
export function rehearsed(w) {
  if (w.config.mode === "Hard") {
    const spec = [
      {},
      { turn: 12 },
      { beat: 32, aim: 18 },
      {},
      w.boss ? {} : { intercept: true, dodge: 460 },
    ][w.level];
    return pilot(w, false, w.level === 2, spec);
  }
  const spec = [
    {},
    { lead: 10, turn: 12 },
    { beat: 80, aim: 39 },
    w.boss ? {} : { intercept: true, dodge: 460 },
    w.boss ? {} : { aim: 27, dodge: 468, intercept: true },
  ][w.level];
  return pilot(w, false, true, spec);
}
