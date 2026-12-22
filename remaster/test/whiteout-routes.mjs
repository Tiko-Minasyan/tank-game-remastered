// Compare decisions from the same entry state. Keep measurement outside the
// shipped player. Each individual debit is counted, even on a tick with healing.
import { Mission, arrival } from "../src/whiteout/mission.ts";
import { play } from "../src/whiteout/demo.ts";
import assert from "node:assert/strict";
const rows = [];
let entry;
for (const route of ["rush", "late", "drive", "flank"]) {
  const m = new Mission(),
    p = m.w.player;
  while (m.w.tick < arrival) m.advance(play(m, route));
  const state = structuredClone(m.w);
  if (!entry) entry = state;
  else assert.deepEqual(state, entry);
  let lost = 0;
  for (const key of ["hp", "shield"]) {
    let current = p[key];
    Object.defineProperty(p, key, {
      get: () => current,
      set: (value) => {
        lost += Math.max(0, current - value);
        current = value;
      },
    });
  }
  const launched = m.stats.launched;
  while (!m.finished) m.advance(play(m, route));
  const sec = (t) => +(t / 60).toFixed(2);
  rows.push({
    route,
    result: m.won ? "win" : "loss",
    ticks: m.w.tick,
    bossSecs: sec(m.w.tick - arrival),
    core: m.hull.hp,
    drives: m.stats.engines,
    jam: m.stats.jammed,
    sent: m.stats.deployed,
    launch: m.stats.launched - launched,
    cancel: m.stats.cut,
    heavy: m.stats.heavy,
    lastStand: sec(m.stats.stand),
    lost: Math.round(lost),
    left: Math.round(p.hp + p.shield),
  });
}
console.log(
  "At arrival",
  entry.tick,
  "hull",
  entry.player.hp,
  "shield",
  entry.player.shield,
  "rounds",
  entry.player.ammo,
  "boost",
  entry.player.fuel,
);
console.table(rows);
