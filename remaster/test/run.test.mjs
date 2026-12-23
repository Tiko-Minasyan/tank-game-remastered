import { test } from "node:test";
import assert from "node:assert/strict";
import { Clock } from "../src/clock.ts";
import { start, step, continueRun } from "../src/game.ts";
import { config } from "../src/model.ts";
import { pilot, rehearsed } from "./pilot.mjs";

// No direct-entry fixtures or retries. Decisions are recorded once and replayed
// across synthetic frame schedules. A clear is irrevocable after survival.
function replay(mode, seed, hz, commands, parts = false, control = pilot) {
  const w = start(config(mode, seed)),
    clock = new Clock(),
    states = [];
  let last = "",
    engines = 0,
    n = 0;
  for (
    let frame = 0;
    frame <= hz * 1100 && w.phase !== "over" && w.phase !== "lost";
    frame++
  ) {
    clock.frame((frame * 1000) / hz, () => {
      if (w.phase === "over" || w.phase === "lost") return;
      if (w.phase === "clear") continueRun(w);
      const cmd = commands[n] ?? (commands[n] = control(w, parts));
      step(w, cmd);
      n++;
      if (w.boss?.fort)
        engines = Math.max(
          engines,
          w.boss.fort.fixed.filter((p) => p.name === "engine" && !p.hp).length,
        );
      if (w.phase !== last || n % 120 === 0) {
        states.push([
          w.tick,
          w.level,
          w.phase,
          w.stats.score,
          w.player.hp,
          w.player.shield,
          w.player.x,
          w.player.ammo,
          w.player.fuel,
          w.boss?.hp,
          w.enemies.length,
          w.spawn,
          w.combat,
        ]);
        last = w.phase;
      }
    });
  }
  assert.equal(w.phase, "over");
  assert(w.cleared && w.endlessTicks > 0 && w.clearScore > 0);
  assert.equal(w.deaths, 0);
  assert.equal(w.level, 5);
  assert.deepEqual(
    states
      .filter((r) => r[2] === "fight")
      .map((r) => r[1])
      .filter((v, i, a) => !i || v !== a[i - 1]),
    [1, 2, 3, 4],
  );
  if (parts) assert.equal(engines, 2);
  return states;
}
test("Normal seed 5 from first spawn to terminal survival, one input stream, five render rates", () => {
  const commands = [];
  const baseline = replay("Normal", 5, 60, commands);
  Object.freeze(commands);
  for (const hz of [30, 120, 144, 240])
    assert.deepEqual(replay("Normal", 5, hz, commands), baseline);
});
test("Easy seed 2 dismantles both engines and clears the full campaign", () =>
  replay("Easy", 2, 60, [], true));

test("Hard seed 629 clears with no retries", () =>
  replay("Hard", 629, 60, [], false, rehearsed));
test("Classic seed 302 clears with the alternate late dodge", () =>
  replay("Classic", 302, 60, [], false, rehearsed));
