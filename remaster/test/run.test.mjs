import { test } from "node:test";
import assert from "node:assert/strict";
import { rehearsed } from "./pilot.mjs";
import { replay, assertClear } from "./replay.mjs";

// Pin the actual outcomes under pressure-1. Run clear-routes.mjs separately
// to ask which historical controllers still win. No pilot retuning or retries.
function outcome({ w }) {
  return [
    w.phase,
    w.beforeLoss,
    w.level,
    w.tick,
    w.stats.score,
    w.deaths,
    w.cleared,
  ];
}
test("Normal 5 reaches Sweeper with identical inputs at five render rates", () => {
  const commands = [];
  const baseline = replay("Normal", 5, 60, commands);
  assert.deepEqual(outcome(baseline), [
    "lost",
    "fight",
    3,
    26599,
    1448,
    1,
    false,
  ]);
  Object.freeze(commands);
  for (const hz of [30, 120, 144, 240]) {
    const run = replay("Normal", 5, hz, commands);
    assert.deepEqual(run.states, baseline.states);
    assert.deepEqual(outcome(run), outcome(baseline));
  }
});
test("Easy 2 dismantles both engines and clears the full campaign", () =>
  assertClear(replay("Easy", 2, 60, [], true)));
test("Hard 629 loses during the station approach with retries available", () => {
  assert.deepEqual(outcome(replay("Hard", 629, 60, [], false, rehearsed)), [
    "lost",
    "approach",
    2,
    9504,
    563,
    1,
    false,
  ]);
});
test("Classic 302 ends in the first approach on global death", () => {
  assert.deepEqual(outcome(replay("Classic", 302, 60, [], false, rehearsed)), [
    "over",
    "approach",
    1,
    3000,
    203,
    1,
    false,
  ]);
});
