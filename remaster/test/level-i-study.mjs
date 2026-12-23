// Optional second argument points to the remaster directory of a reference checkout.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const base = pathToFileURL(resolve(process.argv[3] ?? ".") + "/");
const load = (path) => import(new URL(path, base));
const { start, step } = await load("src/game.ts"),
  { config, idle } = await load("src/model.ts"),
  { spawn } = await load("src/enemies.ts"),
  { pilot } = await load("test/pilot.mjs");
for (const mode of ["Normal", "Classic"]) {
  function isolate(family, wait = Infinity) {
    const w = start(config(mode));
    w.nextEnemy = Infinity;
    const x = w.player.x + 480;
    spawn(w, { family, x, y: 0, tier: 0 });
    while (w.enemies.length) {
      const d = x - w.player.x;
      step(w, { move: w.tick >= wait && d > 0 ? 1 : 0, fire: d === 0 });
    }
    return [w.tick, w.stats.kills];
  }
  const timing = {};
  for (const family of ["runner", "sprinter"]) {
    let i = 0;
    while (isolate(family, i)[1]) i++;
    timing[family] = {
      breach: isolate(family)[0],
      lastReaction: i - 1,
      interceptAfter18: isolate(family, 18)[0],
    };
  }
  let w = start(config(mode)),
    held = [];
  w.nextEnemy = Infinity;
  for (let i = 0; i < 600; i++) {
    step(w, { ...idle, fire: true });
    if (w.events.some((e) => e.kind === "shot")) held.push(w.tick);
  }
  let arrival = 0,
    clear = 0,
    hp = 0,
    elapsed = 0,
    breaches = 0,
    formations = 0,
    rushes = 0,
    launched = 0,
    shots = 0;
  const n = Number(process.argv[2] ?? 100);
  for (let seed = 1; seed <= n; seed++) {
    w = start(config(mode, seed));
    let begin = 0;
    const boosted = new Set();
    while (
      w.level === 1 &&
      !["lost", "over", "reward"].includes(w.phase) &&
      w.tick < 15000
    ) {
      const action = pilot(w);
      step(w, action);
      if (w.phase === "approach") {
        formations += w.events.filter((e) => e.kind === "alarm").length;
        for (const e of w.enemies)
          if (e.family === "sprinter" && !e.formation) {
            if (e.age === 1) rushes++;
            if (e.y - e.py > 4 && !boosted.has(e.id)) {
              boosted.add(e.id);
              launched++;
            }
          }
      }
      if (!begin && w.boss) {
        begin = w.tick;
        arrival++;
        hp += w.player.hp;
        breaches += w.stats.breaches;
      }
    }
    if (w.phase === "reward") {
      clear++;
      elapsed += w.tick - begin;
      shots += w.stats.fired;
    }
  }
  console.log({
    mode,
    timing,
    held: held.length,
    first: held.slice(0, 14),
    n,
    arrival,
    clear,
    hp: hp / arrival,
    breaches: breaches / arrival,
    formations,
    rushes,
    launched,
    winTime: elapsed / 60 / clear,
    shots: shots / clear,
  });
}
