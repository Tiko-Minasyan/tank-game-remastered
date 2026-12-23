// Explicit, strict check of the old win routes. Balance changes can invalidate them.
import { test } from "node:test";
import { rehearsed } from "./pilot.mjs";
import { replay, assertClear } from "./replay.mjs";
for (const [mode, seed, parts, control] of [
  ["Easy", 2, true],
  ["Normal", 5, false],
  ["Hard", 629, false, rehearsed],
  ["Classic", 302, false, rehearsed],
])
  test(mode + " " + seed + " clears without retries", () =>
    assertClear(replay(mode, seed, 60, [], parts, control)),
  );
