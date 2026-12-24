import { test } from "node:test";
import assert from "node:assert/strict";
import { rehearsed } from "./pilot.mjs";
import { replay } from "./replay.mjs";

// Pin the actual outcomes under playability-a1. Run clear-routes.mjs separately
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
test("Normal 5 reaches Pursuer with identical inputs at five render rates", () => {
  const commands = [];
  const baseline = replay("Normal", 5, 60, commands);
  assert.deepEqual(outcome(baseline), [
    "lost",
    "fight",
    1,
    4631,
    179,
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
test("Easy 2 defeats both reviewed bosses, then loses on the III approach", () => {
  const run = replay("Easy", 2, 60, [], true);
  assert.deepEqual(outcome(run), ["lost", "approach", 3, 22853, 933, 1, false]);
  assert.deepEqual(
    [...new Set(run.states.filter((s) => s[2] === "reward").map((s) => s[1]))],
    [1, 2],
  );
});
test("Hard 629 loses during the Pursuer fight with retries available", () => {
  assert.deepEqual(outcome(replay("Hard", 629, 60, [], false, rehearsed)), [
    "lost",
    "fight",
    1,
    6571,
    257,
    1,
    false,
  ]);
});
test("Classic 302 ends in the first approach on global death", () => {
  assert.deepEqual(outcome(replay("Classic", 302, 60, [], false, rehearsed)), [
    "over",
    "approach",
    1,
    1371,
    51,
    1,
    false,
  ]);
});
