import { test } from "node:test";
import assert from "node:assert/strict";
import { start, continueRun, step } from "../src/game.ts";
import { CENTER, RAIL, config, box } from "../src/model.ts";
import { projectile } from "../src/player.ts";
import { fortStep, advanceLimit, incompatible } from "../src/fortress.ts";
import { beamArrival, hazards } from "../src/hazards.ts";
const practice = (l) => start({ ...config("Classic"), practice: l });
function hit(w, x, y, damage = 1) {
  projectile(w, "shell", x, y, 15, 32, -15, damage);
  step(w);
}
function lethal(w) {
  const b = w.boss,
    core = b.fort?.fixed[0] ?? b;
  hit(w, b.x, core.y + core.h + 2, 200);
}
test("fresh campaign alarm, transitions and clear isolate all queues", () => {
  const w = start(config());
  for (let level = 1; level <= 4; level++) {
    w.time = (level === 1 ? 3600 : 5400) - 1;
    step(w);
    assert.equal(w.phase, "alarm");
    for (let i = 0; i < (level <= 2 ? 108 : 234); i++) step(w);
    assert.equal(w.boss.stage, level);
    w.player.hp = 1;
    projectile(w, "slug", w.player.x, RAIL - 15, 35, 50, 30, 30);
    w.rockets.push({
      x: w.player.x,
      due: w.tick + 1,
      start: 1,
      y: 0,
      power: 300,
      radius: 500,
    });
    lethal(w);
    assert.equal(w.shots.length + w.enemies.length + w.rockets.length, 0);
    assert(w.player.hp > 0);
    assert.equal(w.phase, "reward");
    if (level === 4) assert(w.cleared && w.clearTick === w.tick);
    for (let i = 0; i < 300; i++) step(w);
    if (level < 4) assert.equal(w.level, level + 1);
  }
  assert.equal(w.phase, "clear");
  assert(w.cleared);
  continueRun(w);
  assert.equal(w.level, 5);
  assert(w.player.shield >= 40);
  const score = w.clearScore;
  for (let i = 0; i < 80000 && w.phase === "survival"; i++) step(w);
  assert.equal(w.phase, "over");
  assert.equal(w.boss, null);
  assert.equal(w.clearScore, score);
  assert(w.cleared);
});
test("all enrage signals fire once per threshold", () => {
  for (const [l, points] of [
    [1, [18]],
    [2, [18]],
    [3, [84, 36]],
    [4, [112, 75, 37]],
  ]) {
    const w = practice(l),
      b = w.boss;
    for (const hp of points) {
      hit(w, b.x, b.fort ? 167 : 196, b.hp + b.shield - hp);
      assert.equal(w.events.filter((e) => e.kind === "phase").length, 1);
      step(w);
      assert(!w.events.some((e) => e.kind === "phase"));
    }
    assert.equal(b.phase, points.length);
  }
});
test("retries roll back or penalize, limited ends, global never silently continues", () => {
  for (const retry of ["level", "limited", "global", "respawn"]) {
    const w = start({ ...config(), retry, limit: 1 });
    w.checkpoint.stats.score = 250;
    w.stats.score = 500;
    const kill = () => {
      projectile(w, "ball", w.player.x, RAIL - 10, 25, 20, 15, 999);
      step(w);
    };
    kill();
    continueRun(w);
    if (retry === "global") assert.equal(w.phase, "over");
    else if (retry === "respawn") {
      assert.equal(w.stats.score, 400);
      assert.equal(w.player.fuel, 200);
      assert(w.player.grace > 0);
    } else {
      assert.equal(w.stats.score, 200);
      assert.equal(w.player.fuel, 200);
      kill();
      assert.equal(w.phase, retry === "limited" ? "over" : "lost");
    }
  }
});
test("laser damage is rate-limited and both passes can be crossed", () => {
  const z = practice(3);
  z.player.shield = 0;
  z.beam = [{ x: z.player.x, age: beamArrival - 1 }];
  hazards(z);
  assert.equal(z.player.hp, 200);
  hazards(z);
  hazards(z);
  assert.equal(z.player.hp, 186.5);
  for (const dir of [-1, 1]) {
    const w = practice(3),
      b = w.boss;
    b.action = "sweep";
    b.dir = dir;
    b.x = CENTER - 200 * dir;
    b.gap = CENTER;
    b.scanSpeed = 5;
    w.player.x = CENTER + 120 * dir;
    w.nextEnemy = 9999;
    for (let i = 0; i < 360; i++) {
      step(w, { move: i >= 62 && i < 82 ? -dir : 0, boost: true });
      assert(!b.contact);
    }
  }
});
test("tank with fewer engines advances slower, parts retain HP and finite reserves empty", () => {
  const w = practice(4),
    b = w.boss,
    f = b.fort;
  const target = f.bays[0];
  hit(w, target.x, 139, 5);
  assert.equal(target.hp, 8);
  assert.equal(b.hp, 150);
  const old = b.y;
  step(w);
  const delta = b.y - old;
  f.fixed.filter((m) => m.name === "engine").forEach((m) => (m.hp = 0));
  const startY = b.y;
  step(w);
  assert(b.y - startY < delta);
  f.swapSlot = 0;
  f.swapAt = w.tick + 1;
  step(w);
  assert.equal(f.reserve.at(-1).hp, 8);
  const lost = new Set();
  for (let i = 0; i < 33000; i++) {
    w.tick++;
    b.age++;
    fortStep(w, b, f);
    if (i % 395 === 0) {
      const m = f.bays.find((p) => p.hp);
      if (m) {
        lost.add(m.id);
        m.hp = 0;
        m.returnAt = w.tick + 300;
      }
    }
    assert(f.reserve.every((p) => !lost.has(p.id)));
    assert(f.bays.every((p) => !lost.has(p.id) || !p.hp));
    const selected = f.bays.filter((p) => f.routing.includes(p.id));
    assert(
      !selected.some((a) => selected.some((z) => incompatible(a.name, z.name))),
    );
  }
  assert.equal(lost.size, 8);
  assert.equal(f.reserve.length, 0);
  assert.equal(b.y, advanceLimit);
  assert(b.y + b.h < RAIL);
});
test("flash and movement are independent of damage, no repeated heavy damage to core", () => {
  const w = practice(4),
    b = w.boss;
  Object.assign(w.player, box(b.x, RAIL, 80, 80));
  projectile(w, "heavy", b.x, 173, 28, 42, -9, 7);
  step(w);
  assert.equal(b.hp, 143);
  assert.equal(b.fort.fixed[0].hp, 143);
  assert.equal(w.stats.hits, 1);
  assert(b.fort.bays.some((p) => p.hp < p.max));
});
test("Pursuer projectile starts at muzzle and has twelve ticks of flight from alignment", () => {
  const w = practice(1);
  for (let i = 0; i < 60; i++) step(w);
  assert.equal(w.shots[0].y, 195);
  for (let i = 0; i < 11; i++) step(w);
  assert.equal(w.player.hp, 200);
  step(w);
  assert.equal(w.player.hp, 170);
});
test("a full-speed dodge from the Pursuer's muzzle cue still clears at tick twelve", () => {
  for (const move of [-1, 1]) {
    const w = practice(1);
    for (let i = 0; i < 60; i++) step(w);
    for (let i = 0; i < 14; i++) step(w, { move });
    assert.equal(w.player.hp, 200);
  }
});
test("Sweeper phase budgets and openings persist through a return", () => {
  const w = practice(3),
    b = w.boss;
  w.player.grace = 5000;
  hit(w, CENTER, 197, 36);
  let high = 0;
  for (let i = 0; i < 520; i++) {
    step(w);
    high = Math.max(high, w.traps.length);
  }
  assert.equal(high, 1);
  hit(w, b.x, 197, 48);
  let waves = 0;
  for (let i = 0; i < 3700; i++) {
    step(w);
    high = Math.max(high, w.traps.length);
    waves = Math.max(waves, w.arcs.length);
  }
  assert.equal(high, 2);
  assert.equal(waves, 3);
  assert(b.scans >= 3);
});
test("electric field includes the visible edge, restores fuel with shield bypass", () => {
  const w = practice(2),
    b = w.boss;
  b.action = "field";
  b.end = 100;
  const p = w.player;
  p.fuel = 1;
  p.shield = 0;
  p.x = b.x - 291;
  step(w);
  assert.equal(p.hp, 200);
  p.x = b.x - 290;
  step(w);
  assert.equal(p.hp, 199);
  assert.equal(p.fuel, 5);
});
