import { test } from "node:test";
import assert from "node:assert/strict";
import { CENTER, HEIGHT, config, createWorld, debut } from "../src/model.ts";
import {
  armor,
  spawn,
  enemyStep,
  formation,
  queue,
  dueWaves,
} from "../src/enemies.ts";
import { rocket, hazards, status } from "../src/hazards.ts";
import { contacts } from "../src/contacts.ts";
import { projectile, playerStep } from "../src/player.ts";
const setup = () => {
  const w = createWorld(config("Classic", 53));
  w.level = 4;
  return w;
};
const add = (w, f, x, y = 168, tier = 0) => spawn(w, { family: f, x, y, tier });
test("armor respects family debut including endless, markers match entry", () => {
  const w = setup();
  for (w.level = 1; w.level <= 5; w.level++)
    for (const [family, intro] of Object.entries(debut))
      if (intro <= w.level)
        for (let i = 0; i < 200; i++)
          assert(armor(w, family) <= w.level - intro);
  w.level = 3;
  const units = formation(w, "Triangle");
  assert.equal(units.length, 6);
  queue(w, "Triangle", units);
  w.time = 60;
  dueWaves(w);
  assert.deepEqual(
    w.enemies.map((e) => e.x),
    units.map((e) => e.x),
  );
});
test("range and strongest-only interference reset on removal", () => {
  const w = setup();
  const a = add(w, "drainer", 680),
    b = add(w, "drainer", 670);
  a.age = b.age = 120;
  status(w);
  assert.equal(w.player.drain, 1);
  w.player.fuel = 22;
  playerStep(w, { move: -1 });
  assert.equal(w.player.fuel, 22);
  a.hp = 0;
  status(w);
  assert.equal(w.player.drain, 1);
  b.x = 100;
  status(w);
  assert.equal(w.player.drain, 0);
});
test("rocket locks impact coordinate, falls off and has a strict outer edge", () => {
  for (const offset of [0, 60, 120, 160]) {
    const w = setup();
    rocket(w, w.player.x, 48, 120, 40);
    w.player.x += offset;
    w.tick = 48;
    hazards(w);
    hazards(w);
    assert.equal(w.player.hp, 200 - 40 * Math.max(0, 1 - offset / 120));
  }
});
test("later snipers share the high band, late lock and simultaneous release", () => {
  const w = setup();
  const e = add(w, "sniper", 800, -70);
  add(w, "sniper", 650, -70);
  while (e.wind !== 1 && w.tick < 200) {
    w.tick++;
    enemyStep(w);
  }
  assert.equal(e.mark, CENTER - 5);
  w.player.x = 1000;
  enemyStep(w);
  enemyStep(w);
  assert.equal(e.mark, CENTER - 5);
  assert.equal(e.y, 44);
  assert.equal(w.shots.length, 2);
});
test("simultaneous contacts and heavy explosion resolve once per target", () => {
  const w = setup();
  add(w, "runner", 600, 310);
  add(w, "runner", 700, 310);
  for (const x of [600, 700]) projectile(w, "shell", x, 390, 15, 32, -15, 1);
  contacts(w);
  assert.equal(w.enemies.length, 0);
  assert.equal(w.stats.score, 6);
  add(w, "splitter", 650, 360);
  add(w, "runner", 720, 360);
  add(w, "runner", 900, 360);
  projectile(w, "heavy", 650, 436, 28, 42, -9, 7);
  contacts(w);
  assert.equal(w.enemies.length, 3);
  assert.equal(w.enemies.filter((e) => e.small).length, 2);
  assert.equal(w.stats.hits, 3);
  assert.equal(w.stats.kills, 4);
});
test("no tunnelling and no adjacent projectile skipped", () => {
  const w = setup();
  for (let i = 0; i < 2; i++)
    projectile(w, "sniper", w.player.x, 350, 17, 19, 300, 24);
  contacts(w);
  assert.equal(w.player.hp, 152);
  assert.equal(w.shots.length, 0);
});
test("drone protection has one charge and cannot form a shield loop", () => {
  const w = setup();
  const d = add(w, "drone", 400),
    b = add(w, "drone", 445),
    e = add(w, "runner", 430);
  enemyStep(w);
  assert.equal(e.ward, 1);
  assert.equal(d.ward + b.ward, 0);
  e.ward = 0;
  enemyStep(w);
  assert.equal(e.ward, 0);
});
test("a breach cannot be healed away with an ordinary hit on the lethal tick", () => {
  const w = setup();
  w.player.hp = 1;
  add(w, "runner", 400, HEIGHT - 70);
  add(w, "runner", 600, 350);
  projectile(w, "shell", 600, 428, 15, 32, -15, 1);
  enemyStep(w);
  contacts(w);
  assert.equal(w.player.hp, 0);
});
test("Bolts accelerate smoothly up to the difficulty steering cap", () => {
  for (const [mode, cap] of [
    ["Easy", 2.3],
    ["Classic", 3],
  ]) {
    const w = createWorld(config(mode));
    const s = projectile(w, "bolt", 210, 155, 40, 40, 8 * w.rules.speed, 10);
    contacts(w);
    assert.equal(s.vx, 0.48);
    for (let i = 0; i < 6; i++) contacts(w);
    assert.equal(s.vx, cap);
  }
});
