import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CENTER,
  WIDTH,
  RAIL,
  config,
  createWorld,
  presets,
  reload,
  idle,
} from "../src/model.ts";
import { start, step } from "../src/game.ts";
import {
  dueWaves,
  formation,
  queue,
  schedule,
  spawn,
  maxTier,
  jumpLimit,
} from "../src/enemies.ts";
import { playerStep, projectile } from "../src/player.ts";
import { contacts } from "../src/contacts.ts";
import {
  arcCenter,
  hazards,
  liveStrip,
  ringContact,
  rings,
  status,
  trap,
  tubePort,
  flight,
} from "../src/hazards.ts";
import { bossStep, enrage } from "../src/boss.ts";

function drill(approach = false, mode = "Classic") {
  const w = start({
    ...config(mode, 5),
    practice: 3,
    practiceApproach: approach,
  });
  w.nextEnemy = Infinity;
  return w;
}
const shoot = (w, e) =>
  projectile(w, "shell", e.x, e.y + e.h + 2, 15, 32, -15, 1);

test("I • whole wave respects the ordinary jump, including intervening and following draws", () => {
  for (const x of [40, CENTER, WIDTH - 40])
    for (const name of ["Triangle", "Mixed", "Wall"])
      for (const boss of [false, true]) {
        const w = start({
          ...config("Classic", 5),
          practice: 1,
          practiceApproach: !boss,
        });
        w.lastX = boss ? WIDTH - x : x;
        w.player.x = boss ? x : WIDTH - x;
        const units = formation(w, name);
        const check = (anchor) =>
          assert(
            units.every(
              (u) =>
                u.x >= 40 &&
                u.x <= WIDTH - 40 &&
                Math.abs(u.x - anchor) <= jumpLimit,
            ),
          );
        check(x);
        assert(queue(w, name, units));
        w.nextEnemy = 1;
        for (w.time = 1; w.plans.length && w.time <= 200; w.time++) {
          dueWaves(w);
          schedule(w);
          if (!boss) check(w.lastX);
        }
        assert.equal(w.plans.length, 0);
        assert.deepEqual(
          w.enemies
            .filter((e) => e.formation)
            .map((e) => e.x)
            .sort(),
          units.map((u) => u.x).sort(),
        );
        if (!boss) {
          w.time = w.nextEnemy;
          schedule(w);
          check(w.lastX);
          assert.equal(w.waveBounds, undefined);
        }
      }
});

test("III • 90 seconds on seed 5 includes full waves, base plates and all accumulated threats", () => {
  const costs = [];
  for (const mode of Object.keys(presets)) {
    const w = createWorld(config(mode, 5));
    w.level = 3;
    for (w.time = 1; w.time <= 5634; w.time++) {
      if (w.time === 5400) w.phase = "alarm";
      dueWaves(w);
      schedule(w);
    }
    const ordinary = w.enemies.filter((e) => !e.formation);
    assert.equal(new Set(ordinary.map((e) => e.family)).size, 7);
    const hp = w.enemies.reduce((total, e) => total + e.hp, 0);
    costs.push([mode, ordinary.length, w.enemies.length - ordinary.length, hp]);
    assert(hp < 10 + Math.floor(5399 / reload(3)));
    for (const e of w.enemies) {
      assert(!["splitter", "guard", "drone"].includes(e.family));
      assert(e.tier <= maxTier(e.family, 3));
      assert.equal(e.hp, e.tier + (e.family === "drainer" ? 2 : 1));
    }
    for (const shape of [
      "Triangle",
      "Column",
      "Wall",
      "Pincer",
      "Mixed",
      "Assault",
    ]) {
      const group = formation(w, shape);
      assert(group.length >= 4 && group.length <= 6);
      assert(
        group.every(
          (e) =>
            e.y <= -70 &&
            e.formation &&
            e.x >= 40 &&
            e.x <= WIDTH - 40 &&
            !["splitter", "guard", "drone"].includes(e.family),
        ),
      );
      if (shape === "Column") assert(group[0].tier >= 1);
    }
  }
  assert.deepEqual(costs, [
    ["Easy", 46, 22, 97],
    ["Normal", 60, 21, 114],
    ["Hard", 69, 25, 131],
    ["Classic", 77, 33, 147],
  ]);
  assert.deepEqual([maxTier("guard", 4), maxTier("guard", 5)], [0, 1]);
});

test("III • launcher dies on the firing tick or leaves a real rocket with a fixed target", () => {
  for (const offset of [null, 0, 65, 130, 155]) {
    const w = drill(true),
      e = spawn(w, { family: "launcher", x: 450, y: 44, tier: 0 });
    step(w);
    const r = w.rockets[0];
    assert.deepEqual([r.launch, r.due, r.radius], [48, 66, 130]);
    while (w.tick < r.launch - 1) step(w);
    if (offset === null) {
      shoot(w, e);
      step(w);
      assert.equal(w.rockets.length, 0);
      continue;
    }
    w.player.x = r.x + offset;
    step(w);
    assert.deepEqual(flight(r, w.tick), { x: 434, y: 81 });
    shoot(w, e);
    step(w);
    assert.equal(w.enemies.length, 0);
    assert.equal(w.rockets.length, 1);
    while (w.tick < r.due) step(w);
    assert.equal(w.player.shield, 60 - Math.max(0, 38 * (1 - offset / 130)));
    assert.equal(w.rockets.length, 0);
  }
  const w = drill(true),
    e = spawn(w, { family: "launcher", x: 860, y: 44, tier: 0 });
  const ports = [],
    times = [];
  for (let i = 0; i < 420; i++) {
    step(w);
    const r = w.rockets[0];
    if (r?.launch === w.tick) times.push(w.tick);
    if (r?.launch === w.tick)
      ports.push({ x: r.origin.x - e.x, y: r.origin.y - e.y });
  }
  assert.deepEqual(times, [48, 168, 288, 408]);
  assert.deepEqual(ports, [0, 1, 2, 3].map(tubePort));
});

test("III • multiple two-hit Drainers slow once, block recharge and release on exit", () => {
  const w = drill(true),
    p = w.player;
  const [a, b] = [p.x, p.x + 160].map((x) =>
    spawn(w, { family: "drainer", x, y: 168, tier: 0 }),
  );
  p.fuel = 70;
  step(w, { ...idle, move: 1 });
  assert.deepEqual([p.speed, p.fuel, p.hp, p.shield], [0.85, 70, 200, 60]);
  assert(Math.abs(p.x - p.px - 5.1) < 1e-6);
  shoot(w, a);
  step(w);
  assert.equal(a.hp, 1);
  assert(w.events.some((e) => e.kind === "plate"));
  shoot(w, a);
  step(w);
  assert.equal(a.hp, 0);
  assert.equal(p.drain, 1);
  p.x = b.x - 296;
  status(w);
  assert.equal(p.drain, 0);
  p.x = b.x - 295;
  status(w);
  assert.equal(p.drain, 1);
  shoot(w, b);
  step(w);
  shoot(w, b);
  step(w);
  step(w);
  assert.deepEqual([p.drain, p.speed, p.fuel], [0, 1, 70.7]);
});

test("Sweeper • a pulse keeps moving and only ticks after six frames of overlap", () => {
  const w = drill();
  w.boss.fireAt = 1;
  bossStep(w, w.boss);
  const pulse = w.shots[0];
  pulse.y = RAIL - 88;
  pulse.x = w.player.x;
  const hits = [];
  for (w.tick = 1; w.tick <= 24; w.tick++) {
    const before = w.player.shield;
    contacts(w);
    if (w.player.shield !== before)
      hits.push([w.tick, before - w.player.shield]);
  }
  assert.deepEqual(hits, [
    [1, 6],
    [7, 6],
    [13, 6],
  ]);
  assert.equal(w.shots.length, 0);
});

test("Sweeper • actual beam clears long enough to cross without boost both ways", () => {
  for (const phase of [0, 1, 2])
    for (const dir of [-1, 1]) {
      const w = drill(),
        b = w.boss;
      b.x = dir > 0 ? 90 : WIDTH - 90;
      b.action = "return";
      b.phase = phase;
      bossStep(w, b);
      assert.equal(b.scanSpeed, 5 + phase);
      b.gap = dir > 0 ? 310 : WIDTH - 310;
      w.player.x = b.gap + 90 * dir;
      let gap = 0,
        live = false,
        resumed = false;
      for (let i = 0; i < 160; i++) {
        step(w, { move: gap && gap <= 30 ? -dir : 0 });
        if (w.beam.some((s) => liveStrip(s.age))) {
          if (gap) resumed = true;
          live = true;
        } else if (live && !resumed) gap++;
        assert(!b.contact);
      }
      assert(resumed && gap >= 36);
      assert.equal(w.player.x, b.gap - 90 * dir);
    }
});

test("Sweeper • independent rings and a multi-strip beam damage only at the contact cadence", () => {
  const w = drill(),
    p = w.player;
  for (w.tick = 1; w.tick <= 18; w.tick++) {
    w.beam = [0, 1, 2, 3].map((i) => ({ x: p.x + i, age: 29 + i }));
    hazards(w);
  }
  assert.equal(p.shield, 6);
  w.tick++;
  w.beam = [];
  hazards(w);
  assert(!w.boss.contact);
  w.tick++;
  w.beam = [{ x: p.x, age: 29 }];
  hazards(w);
  assert.deepEqual([p.shield, p.hp], [0, 197]);
  const z = drill();
  rings(z, CENTER, 2);
  const a = z.arcs[0];
  z.arcs = [a];
  z.player.x = CENTER - Math.sign(a.gap) * 290;
  let hits = 0,
    last = -3;
  for (z.tick = a.start; z.tick < a.end; z.tick++) {
    const shield = z.player.shield;
    const touch = ringContact(a, z.tick, z.player.x);
    hazards(z);
    if (shield !== z.player.shield) {
      assert(touch);
      if (hits) assert.equal(z.tick - last, 3);
      assert.equal(shield - z.player.shield, 8);
      last = z.tick;
      hits++;
    }
  }
  assert(hits >= 3);
});

test("Sweeper • seeded openings stay traversable with empty boost, traps and a live link", () => {
  const positions = new Set(),
    spins = new Set();
  for (const seed of [5, 302, 1001])
    for (const phase of [1, 2])
      for (const slowed of [false, true]) {
        const w = start({ ...config("Classic", seed), practice: 3 }),
          p = w.player;
        p.x = CENTER;
        p.fuel = 0;
        if (slowed) {
          w.traps = [-1, 1]
            .slice(0, phase)
            .map((dir) => ({
              x: CENTER + dir * 302,
              r: 142,
              start: 0,
              end: 660,
            }));
          spawn(w, { family: "drainer", x: CENTER, y: 168, tier: 0 });
        }
        rings(w, CENTER, phase);
        const seq = [...w.arcs];
        assert.equal(seq.length, phase + 1);
        for (let i = 0; i < seq.length; i++) {
          const a = seq[i],
            x = arcCenter(a, a.land);
          if (i)
            assert(
              Math.abs(x - arcCenter(seq[i - 1], seq[i - 1].land)) <= 300.01,
            );
          assert(w.traps.every((t) => Math.abs(t.x - x) > t.r));
          positions.add(Math.round(x - CENTER));
          spins.add(Math.sign(a.drift));
        }
        for (w.tick = 1; w.tick <= seq.at(-1).end; w.tick++) {
          status(w);
          const a = seq.find((a) => w.tick <= a.land + 15) ?? seq.at(-1),
            delta = arcCenter(a, a.land) - p.x;
          playerStep(w, {
            move:
              w.tick > a.start + 12 && Math.abs(delta) > 3
                ? Math.sign(delta)
                : 0,
          });
          hazards(w);
        }
        assert.equal(p.shield, 60);
      }
  assert(spins.size === 2 && positions.size > 6);
  assert(Math.max(...positions) > 200 && Math.min(...positions) < -200);
});

test("Sweeper • thresholds, escorts, spacing and return from a barrage", () => {
  const w = drill(),
    b = w.boss;
  for (const [phase, hp] of [
    [0, 100],
    [1, 70],
    [2, 30],
  ]) {
    b.hp = hp;
    enrage(w, b);
    enrage(w, b);
    assert.equal(b.phase, phase);
    w.nextEnemy = w.time;
    bossStep(w, b);
    const units = w.plans[0].units;
    assert(units.length >= 1 && units.length <= (phase === 2 ? 2 : 1));
    assert(
      units.every(
        (u) => u.family === "drainer" && u.drainerEscort && u.tier === 0,
      ),
    );
    const escort = spawn(w, units[0]);
    assert.equal(escort.hp, 3);
    w.enemies = [];
    w.plans = [];
    if (phase) trap(w, 40, phase);
    trap(w, CENTER + 302, phase);
    assert.equal(w.traps.length, phase);
  }
  w.traps = [];
  w.nextEnemy = Infinity;
  b.arcAt = b.age + 1;
  b.x = CENTER;
  projectile(w, "pulse", 150, 135, 14, 94, 12, 2);
  step(w);
  assert.equal(b.action, "align");
  step(w);
  assert.equal(w.shots.length, 1);
  assert.equal(w.arcs.length, 0);
  for (let i = 0; i < 70 && b.action === "align"; i++) step(w);
  assert.equal(b.action, "barrage");
  w.nextEnemy = w.time;
  for (let i = 0; i < 500 && w.arcs.length; i++) {
    step(w);
    assert.equal(
      w.shots.length + w.beam.length + w.plans.length + w.traps.length,
      0,
    );
  }
  assert(!w.arcs.length);
  step(w);
  assert.equal(b.action, "patrol");
  assert(b.fireAt > b.age);
});

test("Sweeper • clear repairs only once and a skipped handoff charges only the new cells", () => {
  const w = drill(),
    p = w.player;
  p.hp = 70;
  p.shield = 8;
  rings(w, CENTER, 2);
  trap(w, 1100, 1);
  w.boss.hp = 1;
  shoot(w, w.boss);
  step(w);
  assert.equal(w.phase, "reward");
  assert.equal(w.arcs.length + w.traps.length + w.beam.length, 0);
  assert(p.hp > 130 && p.hp < 131);
  const { hp, shield } = p;
  step(w, { ...idle, skip: true });
  assert.deepEqual(
    [w.level, p.hp, p.shield, w.checkpoint.player.shield],
    [4, hp, shield + 60, shield + 60],
  );
  step(w, { ...idle, heavy: true });
  assert.equal(w.shots.filter((s) => s.type === "heavy").length, 1);
  assert.equal(p.ammo, 10);
});
