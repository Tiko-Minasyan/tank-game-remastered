// Controlled Pursuer study. Recreate the same approach for each strategy.
// Continuous movement uses positions only. No shot clock, warnings, incoming
// shot positions, future positions or commands from the timing controller.
import { start, step } from "../src/game.ts";
import { config } from "../src/model.ts";
import { pilot, selectTarget } from "./pilot.mjs";

function moving(strategy) {
  let dir = 1;
  return (w) => {
    const p = w.player.x;
    let front;
    for (const e of w.enemies) if (!front || e.y > front.y) front = e;
    const center = front?.x ?? w.boss.x;
    // Explore turn distances on seeds 1–20, then compare on fresh seeds.
    const compact = strategy === "compact" || strategy === "reserve";
    const span = compact ? (front ? 100 : 265) : front ? 30 : 310;
    if (p >= 1304) dir = -1;
    else if (p <= 46) dir = 1;
    else if (strategy === "sweep" || compact) {
      if (p >= center + span) dir = -1;
      else if (p <= center - span) dir = 1;
    }
    const target = selectTarget(w);
    const allowBoss = strategy !== "reserve" || w.player.ammo > 1;
    const fire =
      (allowBoss && Math.abs(p - w.boss.x) < (compact ? 37 : 64)) ||
      (target && Math.abs(target.x - p) < 32);
    return { move: dir, fire };
  };
}
function fight(mode, seed, strategy, practice) {
  const w = start({
    ...config(mode, seed),
    practice: practice ? 1 : undefined,
  });
  const control = strategy === "timed" ? pilot : moving(strategy);
  while (w.phase === "approach" || w.phase === "alarm") step(w, pilot(w));
  if (w.phase !== "fight") return null;
  const startTick = w.tick,
    breaches = w.stats.breaches;
  let shots = 0;
  while (w.phase === "fight" && w.tick - startTick < 180 * 60) {
    step(w, control(w));
    if (w.events.some((e) => e.kind === "boom")) shots++;
  }
  return {
    won: w.phase === "reward",
    seconds: (w.tick - startTick) / 60,
    breaches: w.stats.breaches - breaches,
    shots,
  };
}
const first = Number(process.argv[2] ?? 101),
  count = Number(process.argv[3] ?? 100);
for (const mode of ["Normal", "Classic"]) {
  for (const practice of [true, false]) {
    for (const strategy of ["timed", "edges", "sweep", "compact", "reserve"]) {
      const runs = [];
      for (let n = first; n < first + count; n++) {
        const result = fight(mode, n, strategy, practice);
        if (result) runs.push(result);
      }
      const mean = (name) =>
        +(runs.reduce((sum, r) => sum + r[name], 0) / runs.length).toFixed(2);
      console.log(
        JSON.stringify({
          mode,
          practice,
          strategy,
          first,
          count,
          reached: runs.length,
          won: runs.filter((r) => r.won).length,
          breaches: mean("breaches"),
          seconds: mean("seconds"),
          shots: mean("shots"),
        }),
      );
    }
  }
}
