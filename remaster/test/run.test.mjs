import { test } from "node:test";
import assert from "node:assert/strict";
import { rehearsed } from "./pilot.mjs";
import { replay } from "./replay.mjs";

// Pin the actual outcomes under pre-iv-1. Run clear-routes.mjs separately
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
test("Normal 5 reaches Foundry with identical inputs at five render rates", () => {
  const commands = [];
  const baseline = replay("Normal", 5, 60, commands);
  assert.deepEqual(outcome(baseline), [
    "lost",
    "approach",
    3,
    24705,
    1073,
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
test("Easy 2 reaches Sweeper before its first loss", () => {
  const run = replay("Easy", 2, 60, [], true);
  assert.deepEqual(outcome(run), ["lost", "fight", 3, 25361, 1025, 1, false]);
  assert.deepEqual(
    [...new Set(run.states.filter((s) => s[2] === "reward").map((s) => s[1]))],
    [1, 2],
  );
});
test("Hard 629 loses during the Twin Coils fight with retries available", () => {
  assert.deepEqual(outcome(replay("Hard", 629, 60, [], false, rehearsed)), [
    "lost",
    "fight",
    2,
    21512,
    831,
    1,
    false,
  ]);
});
test("Nightmare 302 ends against Pursuer on global death", () => {
  assert.deepEqual(outcome(replay("Classic", 302, 60, [], false, rehearsed)), [
    "over",
    "fight",
    1,
    5702,
    250,
    1,
    false,
  ]);
});
