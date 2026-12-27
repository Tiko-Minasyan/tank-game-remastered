import assert from "node:assert/strict";
import test from "node:test";
import { RAIL, config, createWorld, idle, shieldCap } from "../src/model.ts";
import { start, step, continueRun } from "../src/game.ts";
import { hurt, playerStep, rewardHit, projectile } from "../src/player.ts";
import {
  aim,
  formation,
  queue,
  enemyStep,
  spawn,
  schedule,
  stationJump,
} from "../src/enemies.ts";
import { bossStep } from "../src/boss.ts";
import { musicTrack, cues } from "../src/cues.ts";

const drill = (level = 2, practiceApproach = false) =>
  start({ ...config("Normal", 5), practice: level, practiceApproach });
const near = (a, b) => assert(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
test("Pursuer speeds up while keeping the original surge", () => {
  const w = drill(1),
    b = w.boss;
  b.hp = 18;
  w.player.x = 120;
  step(w);
  b.fireAt = b.age + 1;
  step(w);
  assert.equal(b.px - b.x, 3.75);
  assert.equal(b.fireAt - b.age, Math.round(45 * w.rules.interval));
  b.specialAt = b.age + 1;
  step(w);
  assert.equal(b.px - b.x, 7.5);
  b.end = b.age + 1;
  step(w);
  assert.equal(b.specialAt - b.age, 240);
});
test("Power Station practice restarts its approach, separate from boss practice", () => {
  const w = drill(2, true);
  assert.equal(w.phase, "approach");
  assert.equal(musicTrack(w), "grid");
  step(w, { move: -1, fire: true, boost: true });
  assert.equal(w.player.load, 36);
  assert.equal(w.player.fuel, 153);
  w.player.hp = 0;
  hurt(w, 200);
  w.phase = "lost";
  continueRun(w);
  assert.equal(w.phase, "approach");
  assert.equal(w.player.ammo, 10);
  assert.equal(w.time, 0);
  assert.equal(drill().boss.stage, 2);
});
test("Station formations enter from above and ordinary draws stay in reach even in crowds", () => {
  const w = drill(2, true);
  for (const shape of ["Wall", "Triangle", "Mixed", "Pincer"]) {
    const pack = formation(w, shape);
    assert(pack.every((e) => e.y <= -70 && e.formation && e.tier === 0));
    if (shape === "Pincer") assert(pack[1].x - pack[0].x >= 340);
  }
  for (let i = 0; i < 80; i++) {
    const prev = w.lastX;
    w.time = w.nextEnemy;
    w.nextWave = Infinity;
    schedule(w);
    assert.equal(w.enemies.length, i + 1);
    if (i) assert(Math.abs(w.lastX - prev) <= stationJump);
  }
  assert(w.enemies.some((e) => e.tier === 1));
  assert(w.enemies.filter((e) => e.family === "gunner").length > 3);
  assert(w.enemies.filter((e) => e.family === "sniper").length > 1);
});
test("A plate breaks once. Killing a charging unit cancels its pending shot", () => {
  const w = drill(2, true);
  w.nextEnemy = Infinity;
  const e = spawn(w, { family: "runner", x: 430, y: 90, tier: 1 });
  const hit = () => {
    projectile(w, "shell", 430, e.y + 78, 15, 32, -15, 1);
    step(w);
  };
  hit();
  assert.equal(e.hp, 1);
  assert(w.events.some((e) => e.kind === "plate"));
  assert(cues(w).some((s) => s[0] === "armor"));
  hit();
  assert.equal(w.enemies.length, 0);
  const g = spawn(w, { family: "gunner", x: 430, y: 204, tier: 0 });
  g.wind = 3;
  projectile(w, "shell", 430, 278, 15, 32, -15, 1);
  for (let i = 0; i < 10; i++) step(w);
  assert.equal(w.shots.length + w.enemies.length, 0);
});
test("Snipers can lock simultaneously and fired rounds leave the actual muzzle without homing", () => {
  const w = drill(2, true);
  const units = [140, 280, 440].map((x) =>
    spawn(w, { family: "sniper", x, y: 44, tier: 0 }),
  );
  for (const e of units) e.wind = 2;
  enemyStep(w);
  const target = w.player.x;
  w.player.x += 12;
  enemyStep(w);
  assert.equal(w.shots.length, 3);
  w.shots.forEach((s, i) => {
    const a = aim(units[i], target);
    near(Math.hypot(s.vx, s.vy), 70 * w.rules.speed);
    near(s.x, a.x);
    near(s.y + s.h / 2, a.y);
    near(s.vx / s.vy, a.ux / a.uy);
  });
  const first = w.shots[0],
    vx = first.vx;
  w.enemies = [];
  w.nextEnemy = Infinity;
  step(w, { move: -1, boost: true });
  assert.equal(first.vx, vx);
  assert(w.shots.includes(first));
});
test("Sniper evasion depends on separation, timing and boost", () => {
  const dodge = (distance, wait, boost) => {
    const w = drill(2, true);
    w.player.px = w.player.x = 85 + distance;
    w.nextEnemy = Infinity;
    const e = spawn(w, { family: "sniper", x: 85, y: 44, tier: 0 });
    e.wind = 2;
    step(w);
    step(w);
    for (let i = 0; i < 40 && w.shots.length; i++)
      step(w, { move: i < wait ? 0 : 1, boost });
    return w.player.hp === 200;
  };
  assert(dodge(0, 2, true));
  assert(!dodge(0, 3, true));
  assert(dodge(850, 4, true));
  assert(!dodge(850, 6, true));
  assert(!dodge(850, 0, false));
  assert(!dodge(850, 9, true));
});
test("Twin Coils alternates eight barrels' shots, brings in a plated escort and shortens recovery", () => {
  const w = drill(),
    b = w.boss,
    offsets = [];
  b.fireAt = 1;
  for (let i = 1; i <= 140; i++) {
    w.time = i;
    bossStep(w, b);
    for (const e of w.events)
      if (e.kind === "bolt" && i < 90) offsets.push([i, e.x - b.x]);
    w.events = [];
  }
  assert.deepEqual(
    offsets,
    Array.from({ length: 8 }, (_, i) => [1 + 6 * i, i % 2 ? 35 : -35]),
  );
  assert.equal(w.enemies[0].y, -70);
  assert.equal(w.enemies[0].ward, 1);
  b.specialAt = b.age + 1;
  bossStep(w, b);
  assert.equal(b.action, "pull");
  assert(cues(w).some((s) => s[0] === "induct"));
  const p = w.player;
  p.shield = 30;
  p.fuel = 154;
  p.x = b.x;
  b.end = b.age + 1;
  bossStep(w, b);
  assert(cues(w).some((s) => s[0] === "arc"));
  assert.equal(b.action, "field");
  assert.equal(b.end - b.age, 150);
  assert.deepEqual([p.shield, p.hp, p.fuel], [30, 199, 155]);
  for (let i = 0; i < 35; i++) {
    playerStep(w, { move: 1, boost: true });
    bossStep(w, b);
  }
  const hp = p.hp;
  bossStep(w, b);
  assert.equal(p.hp, hp);
  assert(p.x > b.x + 325);
  b.phase = 1;
  b.end = b.age + 1;
  bossStep(w, b);
  assert.equal(b.specialAt - b.age, 625);
});
test("Shield absorbs exact fractions at the point of impact. Hull receives only the overflow", () => {
  const w = drill(3),
    p = w.player;
  hurt(w, 50, false, 98);
  assert.deepEqual([p.hp, p.shield, p.hurt, p.shieldPulse], [200, 10, 0, 10]);
  assert.deepEqual(w.events, [{ kind: "absorb", x: 98, y: RAIL + 63 }]);
  playerStep(w, idle);
  hurt(w, 50, false, 1270);
  near(p.hp, 160.025);
  assert.equal(p.shield, 0);
  assert.equal(w.events.at(-1).kind, "breach");
  assert.equal(w.events.at(-1).x, 1270);
  assert(p.hurt > 0);
  playerStep(w, idle);
  near(p.shield, 0.025);
  const hp = p.hp;
  hurt(w, 1);
  near(p.hp, hp - 0.975);
  assert.equal(p.shieldPulse, 10);
  assert(p.hurt > 0);
});
test("Shield is a flat 1.5/s at every tier. Hit repair and passive hull repair are identical across levels", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(shieldCap), [0, 0, 60, 120, 200]);
  for (const mode of ["Easy", "Normal", "Hard", "Classic"])
    for (let level = 1; level <= 5; level++) {
      const w = createWorld(config(mode));
      w.level = level;
      w.player.hp = 80;
      for (let i = 0; i < 60; i++) playerStep(w, idle);
      near(w.player.hp, 80 + 0.05 * w.rules.recovery);
      rewardHit(w, true);
      near(w.player.hp, 80 + 0.25 * w.rules.recovery);
      near(w.player.shield, level < 3 ? 0 : 1.5);
    }
});
test("Each clear repairs 60 once and only the new shield capacity arrives charged. Skipping any transfer is equivalent", () => {
  for (const level of [1, 2, 3, 4]) {
    const w = drill(level);
    w.player.hp = 75;
    w.player.shield = level >= 3 ? 11 : 0;
    const b = w.boss,
      core = b.fort?.fixed[0] ?? b;
    projectile(w, "shell", b.x, core.y + core.h + 2, 15, 32, -15, 200);
    step(w);
    const hp = 135 + (0.2 + 0.05 / 60) * w.rules.recovery;
    near(w.player.hp, hp);
    const charge = w.player.shield;
    const skipped = structuredClone(w);
    assert.equal(w.departure.boss.x, b.x);
    step(skipped, { move: 0, skip: true });
    for (let t = 0; t < 300; t++)
      step(w, { move: 1, fire: true, boost: true, heavy: true });
    if (level === 4) {
      assert.equal(w.phase, "clear");
      assert.equal(skipped.phase, "clear");
      assert.equal(w.clearScore, skipped.clearScore);
      continueRun(w);
      continueRun(skipped);
    }
    assert.equal(w.level, level + 1);
    assert.deepEqual(
      [w.player.ammo, w.player.fuel, w.player.heavy],
      [10, 155, 0],
    );
    near(w.player.hp, hp);
    near(w.player.shield, charge + shieldCap(level + 1) - shieldCap(level));
    assert.deepEqual(w.checkpoint, skipped.checkpoint);
  }
});

test("Twin Coils escort delays follow preset and phase, pairs stay separated and unannounced", () => {
  for (const mode of ["Easy", "Normal", "Hard", "Classic"]) {
    const w = start({ ...config(mode, 5), practice: 2 });
    const b = w.boss;
    assert.equal(w.nextEnemy, 140);
    for (const phase of [0, 1]) {
      b.phase = phase;
      const sizes = new Set();
      // Jump only the escort timer. No combat pilot, active escorts or gunfire.
      for (let i = 0; i < 12; i++) {
        w.time = w.nextEnemy;
        w.enemies = [];
        w.events = [];
        bossStep(w, b);
        const delay = w.nextEnemy - w.time;
        assert(
          delay >= Math.round((210 - 34 * phase) * w.rules.density) &&
            delay <= Math.round((350 - 34 * phase) * w.rules.density),
        );
        assert(!w.events.some((e) => e.kind === "alarm"));
        const [a, c] = w.enemies;
        sizes.add(w.enemies.length);
        assert(
          w.enemies.every(
            (e) => e.family === "gunner" && e.y === -70 && e.ward === 1,
          ),
        );
        if (c) {
          assert(Math.abs(a.x - c.x) >= 160);
          assert.equal(a.dir, c.dir);
        }
      }
      assert.deepEqual([...sizes].sort(), phase ? [1, 2] : [1]);
    }
  }
});

test("Pursuer exposes the narrow barrel first, then its full hull", () => {
  for (const [offset, y] of [
    [0, 193],
    [45, 122],
    [78, 91],
  ]) {
    const w = drill(1),
      b = w.boss;
    w.player.x = b.x;
    projectile(w, "shell", b.x + offset, 200, 15, 32, -15, 1);
    for (let i = 0; i < 10 && b.hp === 60; i++) step(w);
    const hit = w.events.find((e) => e.kind === "hit");
    assert.equal(b.hp, 59);
    assert.equal(hit.y, y);
    assert(Math.abs(hit.x - b.x) <= 73);
  }
  const w = drill(1),
    b = w.boss;
  w.player.x = b.x;
  b.fireAt = 1;
  step(w);
  projectile(w, "shell", b.x, 194, 15, 32, -15, 1);
  step(w);
  assert.equal(b.hp, 60);
  step(w);
  assert.equal(b.hp, 59);
});
test("Twin Coils spends shield first, carries overflow and enrages at 30% hull", () => {
  const w = drill(),
    b = w.boss;
  assert.deepEqual([b.hp, b.max, b.shield], [85, 85, 15]);
  const fire = (power) => {
    projectile(w, "shell", b.x, 196, 15, 32, -15, power);
    step(w);
  };
  fire(15);
  assert.equal(b.hp, 85);
  assert.equal(b.shield, 0);
  assert(w.events.some((e) => e.kind === "absorb"));
  b.specialAt = b.age + 1;
  for (let i = 0; i < 60; i++) step(w);
  near(b.shield, 0.25);
  fire(1);
  near(b.hp, 84.25 + 1 / 240);
  assert.equal(b.shield, 0);
  fire(58);
  assert.equal(b.phase, 0);
  fire(1);
  assert.equal(b.phase, 1);
  assert(b.hp < 25.5);
});

test("The first draw waits 75 ticks after entry and level retry. A late wave survives the alarm", () => {
  const w = drill(2, true);
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < 74; i++) step(w);
    assert.equal(w.enemies.length, 0);
    step(w);
    assert.equal(w.enemies.length, 1);
    if (!n) {
      hurt(w, 500);
      w.phase = "lost";
      continueRun(w);
    }
  }
  w.time = 5398;
  w.nextEnemy = Infinity;
  w.nextWave = Infinity;
  w.enemies = [];
  const squad = formation(w, "Wall");
  queue(w, "Wall", squad);
  for (let t = 0; t < 200; t++) step(w);
  assert(!w.plans.length);
  assert.equal(w.enemies.filter((e) => e.formation).length, squad.length);
  assert(w.enemies.every((e) => e.tier === 0));
});
