import { test } from "node:test";
import assert from "node:assert/strict";
import { Clock } from "../src/clock.ts";
import { CENTER, config, createWorld, random } from "../src/model.ts";
import { playerStep, shock } from "../src/player.ts";
const world = () => createWorld(config("Classic", 7));
test("fixed time, jitter cap, suspension and separate random streams", () => {
  for (const hz of [30, 60, 120, 144, 240]) {
    const c = new Clock(),
      w = world();
    for (let i = 0; i <= hz; i++)
      c.frame((1000 * i) / hz, () => playerStep(w, { move: 1 }));
    assert.equal(w.player.x, CENTER - 5 + 360);
    c.reset();
    c.frame(3000, () => assert.fail());
    let n = 0;
    c.frame(3500, () => n++);
    assert.equal(n, 6);
    assert.equal(c.dropped, 400000);
  }
  const a = world(),
    b = world();
  random(a, "combat", 100);
  assert.equal(random(a, "spawn", 1000), random(b, "spawn", 1000));
});
test("held fire, recoil, early partial refill and independent projectiles", () => {
  const w = world(),
    p = w.player;
  for (let i = 0; i < 91; i++) playerStep(w, { move: 0, fire: true });
  assert.equal(p.ammo, 0);
  assert.equal(w.shots.length, 11);
  assert.equal(p.load, 6);
  for (let i = 0; i < 9; i++) playerStep(w, { move: 0, fire: true });
  assert.equal(w.shots.length, 12);
  assert.equal(new Set(w.shots.map((s) => s.id)).size, 12);
  const z = world();
  playerStep(z, { move: 0, fire: true });
  for (let i = 0; i < 47; i++) playerStep(z, { move: 0 });
  assert.equal(z.player.ammo, 9);
  playerStep(z, { move: 0 });
  assert.equal(z.player.ammo, 10);
});
test("No early boost, then 100 moving ticks per tank and 400 idle ticks to refill", () => {
  const w = world(),
    p = w.player;
  playerStep(w, { move: 1, boost: true });
  assert.deepEqual([p.boosting, p.fuel], [false, 200]);
  w.level = 2;
  p.x = 40;
  for (let i = 0; i < 100; i++) playerStep(w, { move: 1, boost: true });
  assert.deepEqual([p.x, p.fuel], [1240, 0]);
  for (let i = 0; i < 24; i++) playerStep(w, { move: 1, boost: true });
  assert.deepEqual([p.boosting, p.exhausted, p.fuel], [false, true, 12]);
  for (let i = 24; i < 400; i++) playerStep(w, { move: 0 });
  assert.equal(p.fuel, 200);
});
test("symmetric fuel, shock bypasses armor, heavy has its own cooldown", () => {
  const w = world(),
    p = w.player;
  w.level = 4;
  playerStep(w, { move: 1 });
  assert.equal(p.fuel, 200);
  for (const move of [-1, 1]) playerStep(w, { move, boost: true });
  assert.equal(p.fuel, 196);
  p.shield = 50;
  shock(w);
  assert.equal(p.fuel, 199);
  assert.equal(p.hp, 199);
  assert.equal(p.shield, 50);
  shock(w);
  assert.equal(p.fuel, 200);
  for (let i = 0; i < 400; i++)
    playerStep(w, { move: 1, boost: true, heavy: true });
  assert.equal(p.ammo, 10);
  assert.equal(w.shots.length, 1);
  assert(p.fuel >= 0 && p.fuel <= 200);
});
