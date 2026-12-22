import { test } from "node:test";
import assert from "node:assert/strict";
import { config, createWorld, debut } from "../src/model.ts";
import {
  armor,
  spawn,
  enemyStep,
  formation,
  queue,
  dueWaves,
} from "../src/enemies.ts";
import { rocket, hazards, status, trap } from "../src/hazards.ts";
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
    rocket(w, add(w, "launcher", 200), w.player.x, 48, 120, 40);
    w.player.x += offset;
    w.tick = 48;
    hazards(w);
    hazards(w);
    assert.equal(w.player.hp, 200 - 40 * Math.max(0, 1 - offset / 120));
  }
});
test("a delayed sniper tracks then locks, bounded even with two shooters", () => {
  const w = setup();
  const e = add(w, "sniper", 800);
  add(w, "sniper", 650);
  while (e.wind !== 2 && w.tick < 200) {
    w.tick++;
    enemyStep(w);
  }
  assert.equal(e.mark, 670);
  w.player.x = 1000;
  enemyStep(w);
  enemyStep(w);
  assert.equal(e.mark, 670);
  assert.equal(w.shots.length, 1);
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
    projectile(w, "sniper", 670, 350, 17, 19, 300, 24);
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
  add(w, "runner", 400, 530);
  add(w, "runner", 600, 350);
  projectile(w, "shell", 600, 428, 15, 32, -15, 1);
  enemyStep(w);
  contacts(w);
  assert.equal(w.player.hp, 0);
});
test("Easy bolts compensate for their longer flight, Classic steering is preserved", () => {
  for (const [mode, x] of [
    ["Easy", 212.3],
    ["Classic", 213],
  ]) {
    const w = createWorld(config(mode));
    const s = projectile(w, "bolt", 210, 155, 40, 40, 8 * w.rules.speed, 10);
    contacts(w);
    assert.equal(s.x, x);
  }
});
test("a drone transfers one charge, which outlives its source and shatters once", () => {
  const w = setup();
  const d = add(w, "drone", 375);
  const e = add(w, "runner", 510);
  enemyStep(w);
  assert.equal(e.transfer.x, d.x);
  assert.equal(e.ward, 1);
  e.y = e.py = 190;
  w.enemies = [e];
  enemyStep(w);
  assert.equal(e.ward, 1);
  projectile(w, "shell", e.x, e.y + e.h + 2, 15, 32, -15, 1);
  contacts(w);
  assert.equal(e.hp, 1);
  assert.equal(e.ward, 0);
  assert.equal(w.events.filter((v) => v.kind === "shatter").length, 1);
  d.hp = 1;
  w.enemies.push(d);
  enemyStep(w);
  assert.equal(e.ward, 0);
});
test("thrown slow anchors use the indicated bounds, arming tick and lifetime", () => {
  const w = setup();
  trap(w, w.player.x, 1, 300, 145);
  const a = w.traps[0];
  assert.deepEqual([a.fromX, a.fromY, a.fired], [300, 145, w.tick]);
  w.tick = a.start - 1;
  status(w);
  assert.equal(w.player.speed, 1);
  w.tick++;
  status(w);
  assert.equal(w.player.speed, 0.32);
  for (const side of [-1, 1]) {
    w.player.x = a.x + side * a.r;
    status(w);
    assert.equal(w.player.speed, 1);
    w.player.x -= side;
    status(w);
    assert.equal(w.player.speed, 0.32);
  }
  w.tick = a.end;
  hazards(w);
  status(w);
  assert.equal(w.player.speed, 1);
  assert.equal(w.traps.length, 0);
});
