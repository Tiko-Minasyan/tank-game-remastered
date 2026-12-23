// Reads visible state, returns player commands. Never writes to the simulation.
import { start, step, continueRun } from "../src/game.ts";
import { config, clamp, stageDuration } from "../src/model.ts";
import { band } from "../src/enemies.ts";
import { arcCenter } from "../src/hazards.ts";
import { pathToFileURL } from "node:url";
const dodges = new WeakMap();
const escapes = new WeakMap();
// Common aim selection for comparisons. Reads no boss timers.
export function selectTarget(w) {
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
      return { x, value, needs: e.hp + e.ward - n, guarded: e.guarded };
    })
    .filter((t) => t.needs > 0)
    .sort((a, b) => a.value - b.value);
  return candidates[0];
}
export function pilot(w, dismantle = false, alternate = false, spec = {}) {
  const p = w.player.x,
    b = w.boss;
  const target = selectTarget(w);
  let aim = target?.x ?? w.plans[0]?.units[0].x ?? 675,
    shoot = !!target && !target.guarded && Math.abs(p - aim) < (spec.aim ?? 32),
    goal = aim,
    burst = false;
  const time = w.time;
  if (!target && !b && w.level === 1) goal = 675;
  if (b) {
    const dir = b.dir;
    let lead =
      b.x +
      dir *
        (b.stage === 1
          ? 0
          : b.stage === 4
            ? ((490 - b.y - 171) / 15) * 2.5
            : (spec.beat ?? 70) * w.rules.speed);
    if (dismantle && b.fort) {
      const engine = b.fort.fixed.find((m) => m.name === "engine" && m.hp > 0);
      if (engine) lead += engine.offset;
    }
    if (!target) goal = lead;
    shoot ||= Math.abs(p - lead) < (b.fort ? 43 : 64);
    burst = Math.abs(p - lead) < 44;
    if (b.stage === 1) {
      if (!target) goal = b.x;
      if (b.fireAt - b.age === (spec.lead ?? 8))
        dodges.set(w, {
          sign: p >= 675 ? -1 : 1,
          until: b.fireAt + (spec.turn ?? 16),
        });
      const dodge = dodges.get(w);
      if (dodge && b.age < dodge.until) goal = p + dodge.sign * 140;
    }
    // The alternate policy commits to a long runway from off-center
    // charges. It also waits longer to sidestep fortress rounds.
    if (b.action === "patrol") escapes.delete(w);
    if (b.action === "pull" || b.action === "field") {
      if (!escapes.has(w))
        escapes.set(w, !alternate ? 0 : b.x < 530 ? 1 : b.x > 835 ? -1 : 0);
      const side = escapes.get(w);
      goal = side
        ? b.action === "pull"
          ? side > 0
            ? 1310
            : 40
          : b.x + side * 355
        : b.action === "pull"
          ? b.x < 675
            ? 1310
            : 40
          : b.x + (b.x < 675 ? 360 : -330);
    }
    if (b.action === "seek" || b.action === "return")
      goal = clamp(goal, 310, 1040);
    if (b.action === "sweep") {
      const side = (b.x - b.gap) * b.dir < 0 ? dir : -dir;
      const safety = side === dir ? 93 : 159;
      if (!target || side * (goal - b.x) < safety) goal = b.x + side * safety;
      if (side === dir)
        shoot ||= Math.abs(p - b.x - dir * 20 * b.scanSpeed) < 79;
    }
  }
  const lateDodge = alternate && b?.stage === 4;
  const danger = w.shots.filter(
    (s) =>
      !s.friendly &&
      s.y + s.h > (lateDodge ? 420 : (spec.dodge ?? 363)) &&
      s.y < 600 &&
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
      { run: 80, beat: 32, aim: 18 },
      {},
      { run: 65, aim: 18 },
    ][w.level];
    return pilot(w, false, w.level === 2, spec);
  }
  const spec = [
    {},
    { lead: 10, turn: 12 },
    { run: 135, beat: 80, aim: 39 },
    {},
    w.boss ? {} : { aim: 27, dodge: 468 },
  ][w.level];
  return pilot(w, false, true, spec);
}
