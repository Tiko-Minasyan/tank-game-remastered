import assert from "node:assert/strict";
import test from "node:test";
import { start, step } from "../src/game.ts";
import { CENTER, config, createWorld, idle } from "../src/model.ts";
import { playerStep, rewardHit, projectile } from "../src/player.ts";
import {
  formation,
  enemyStep,
  spawn,
  schedule,
  jumpLimit,
} from "../src/enemies.ts";
import { pilot } from "./pilot.mjs";

test("I • the continuous loader retains partial progress and stops at ten", () => {
  const w = createWorld();
  const fire = () => playerStep(w, { move: 0, fire: true });
  for (let i = 0; i < 20; i++) fire();
  assert.equal(w.player.ammo, 7);
  assert.equal(w.player.load, 29);
  for (let i = 0; i < 28; i++) playerStep(w, idle);
  assert.equal(w.player.ammo, 7);
  playerStep(w, idle);
  assert.equal(w.player.ammo, 8);
  for (let i = 0; i < 100; i++) playerStep(w, idle);
  assert.equal(w.player.ammo, 10);
  assert.equal(w.player.load, 0);
});
test("I • accuracy outweighs passive repair, with difficulty applied to both", () => {
  for (const mode of ["Normal", "Classic", "Easy", "Hard"]) {
    const w = createWorld(config(mode));
    w.player.hp = 100;
    for (let i = 0; i < 60; i++) playerStep(w, idle);
    assert.ok(Math.abs(w.player.hp - 100 - 0.05 * w.rules.recovery) < 1e-8);
    rewardHit(w, true);
    rewardHit(w, false);
    assert.ok(Math.abs(w.player.hp - 100 - 0.45 * w.rules.recovery) < 1e-8);
  }
});
test("I • uniform capped spawns, unchanged roster from the first draw", () => {
  const w = createWorld();
  let edge = 0,
    early = 0;
  for (let i = 0; i < 4000; i++) {
    w.enemies = [];
    w.lastX = CENTER;
    w.time = w.nextEnemy = 1;
    schedule(w);
    const d = Math.abs(w.lastX - CENTER);
    assert.ok(d <= jumpLimit);
    if (d === jumpLimit) edge++;
    if (w.enemies[0].family === "sprinter") early++;
  }
  assert.ok(edge < 35);
  assert.ok(early > 550 && early < 800);
});
test("I • wind-up lasts 24 ticks and acceleration occurs high in the field", () => {
  const w = createWorld();
  const e = spawn(w, { family: "sprinter", tier: 0, x: 500, y: 0 });
  for (let i = 0; i < 48; i++) enemyStep(w);
  assert.equal(w.events.length, 0);
  for (let i = 0; i < 24; i++) enemyStep(w);
  assert.equal(w.events.filter((e) => e.kind === "charge").length, 1);
  assert.ok(e.y - e.py < 0.5);
  enemyStep(w);
  assert.ok(e.y < 80 && e.y - e.py > 4);
});
test("I • warned waves descend offscreen with stable spacing and a common firing column", () => {
  const w = createWorld();
  w.time = 824;
  w.nextEnemy = Infinity;
  schedule(w);
  assert.equal(w.plans.length, 0);
  step(w);
  assert.equal(w.plans.length, 1);
  const plan = w.plans[0];
  assert.equal(plan.name, "Triangle");
  assert.equal(plan.due, 900);
  assert.equal(w.events.filter((e) => e.kind === "alarm").length, 1);
  assert.ok(plan.units.every((s) => s.y <= -70));
  while (w.time < 900) step(w);
  assert.ok(w.enemies[2].y > -70 && w.enemies[0].y < -70);
  const x = w.enemies[2].x;
  w.player.x = w.player.px = x;
  for (let i = 0; i < 105; i++) step(w, { move: 0, fire: i < 21 });
  assert.equal(w.stats.kills, 3);
  assert.equal(w.stats.fired, 3);
  assert.equal(w.stats.breaches, 0);
  for (const shape of ["Wall", "Mixed"])
    assert.ok(formation(w, shape).every((e) => e.y === -70));
});
test("I • max-distance rush still allows a real interception after 0.3 s reaction", () => {
  for (const mode of ["Normal", "Classic"]) {
    const w = createWorld(config(mode));
    w.nextEnemy = Infinity;
    const x = w.player.x + jumpLimit;
    spawn(w, { x, y: 0, family: "sprinter", tier: 0 });
    while (w.tick < 180 && w.enemies.length) {
      const d = x - w.player.x;
      step(w, { move: w.tick >= 18 && d > 0 ? 1 : 0, fire: d === 0 });
    }
    assert.equal(w.stats.kills, 1);
    assert.equal(w.stats.breaches, 0);
  }
});
test("I • an off-center victory installs upgrades once, skips safely and preserves progress", () => {
  const w = start({ ...config("Normal", 5), practice: 1 });
  w.player.x = 216;
  w.player.hp = 75;
  w.stats.score = 135;
  projectile(w, "shell", CENTER, 200, 15, 32, -15, 60);
  step(w);
  assert.ok(w.departure);
  assert.equal(w.stats.score, 186);
  const score = w.stats.score,
    hp = w.player.hp;
  const skip = structuredClone(w);
  step(skip, { ...idle, skip: true });
  for (let i = 1; i < 300; i++) {
    step(w, { move: -1, fire: true });
    assert.equal(w.level, 1);
    assert.equal(w.player.hp, hp);
    assert.equal(w.stats.score, score);
    assert.ok(!w.shots.length && !w.enemies.length && !w.boss);
  }
  assert.equal(w.player.x, CENTER);
  step(w);
  assert.equal(w.level, 2);
  assert.equal(w.time, 0);
  assert.equal(w.departure, undefined);
  assert.deepEqual(w.checkpoint, skip.checkpoint);
  step(w, { move: 1, boost: true, fire: true });
  assert.equal(w.player.x, CENTER + 12);
  assert.equal(w.player.load, 36);
  assert.equal(w.time, 1);
});
test("I • same input reaches the boss with the 60s approach and short entrance", () => {
  const w = start(config("Normal", 5));
  while (w.tick < 3600 && w.phase !== "lost") step(w, pilot(w));
  assert.equal(w.phase, "alarm");
  for (let i = 0; i < 108; i++) step(w, pilot(w));
  assert.equal(w.boss.age, 1);
  assert.equal(w.boss.hp, 60);
  assert.equal(w.boss.fireAt, 73);
  assert.equal(w.nextWave - w.time, 840);
});

test("I • sound cues track actual shot and wave times without affecting gameplay", async () => {
  const { cues, musicLevel } = await import("../src/cues.ts");
  // Easy 2 reaches the salvage cues with the unchanged pilot strategy.
  const w = start(config("Easy", 2)),
    muted = start(config("Easy", 2));
  let lock = -1,
    shots = 0,
    waves = 0,
    mounts = 0,
    motor = 0;
  while (w.level === 1 && w.tick < 8000 && w.phase !== "lost") {
    const input = pilot(w);
    step(w, input);
    step(muted, input);
    const sounds = cues(w);
    const has = (name) => sounds.some(([key]) => key === name);
    if (w.plans.some((plan) => plan.due - w.time === 90)) {
      assert.ok(has("warn"));
      waves++;
    }
    if (w.boss && w.events.some((e) => e.kind === "lock")) {
      assert.ok(has("loader"));
      lock = w.tick;
    }
    if (w.boss && has("main")) {
      assert.equal(w.tick - lock, 11);
      shots++;
    }
    if (w.boss && has("motor")) motor++;
    if (w.departure) {
      assert.ok(musicLevel(w) < 0.17);
      if (has("install")) mounts++;
    }
  }
  assert.equal(w.level, 2);
  assert.ok(shots > 20 && motor > 1 && waves >= 3);
  assert.equal(mounts, 1);
  assert.deepEqual(w, muted);
});
