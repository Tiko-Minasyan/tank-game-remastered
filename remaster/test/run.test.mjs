import { test } from "node:test";
import assert from "node:assert/strict";
import { rehearsed } from "./pilot.mjs";
import { assertClear, replay } from "./replay.mjs";

// Pin the actual outcomes under sweeper-b1. Run clear-routes.mjs separately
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
test("Normal 5 clears the campaign with identical inputs at five render rates", () => {
  const commands = [];
  const baseline = replay("Normal", 5, 60, commands);
  assertClear(baseline);
  assert.deepEqual(outcome(baseline), [
    "over",
    "survival",
    5,
    41821,
    2853,
    0,
    true,
  ]);
  Object.freeze(commands);
  for (const hz of [30, 120, 144, 240]) {
    const run = replay("Normal", 5, hz, commands);
    assert.deepEqual(run.states, baseline.states);
    assert.deepEqual(outcome(run), outcome(baseline));
  }
});
test("Easy 2 clears all four bosses with both engines disabled", () => {
  const run = replay("Easy", 2, 60, [], true);
  assertClear(run);
  assert.deepEqual(outcome(run), ["over", "survival", 5, 41030, 2426, 0, true]);
  assert.deepEqual(
    [...new Set(run.states.filter((s) => s[2] === "reward").map((s) => s[1]))],
    [1, 2, 3, 4],
  );
});
test("Hard 629 loses during the Pursuer fight with retries available", () => {
  assert.deepEqual(outcome(replay("Hard", 629, 60, [], false, rehearsed)), [
    "lost",
    "fight",
    1,
    6604,
    237,
    1,
    false,
  ]);
});
test("Classic 302 ends against Pursuer on global death", () => {
  assert.deepEqual(outcome(replay("Classic", 302, 60, [], false, rehearsed)), [
    "over",
    "fight",
    1,
    7127,
    283,
    1,
    false,
  ]);
});
