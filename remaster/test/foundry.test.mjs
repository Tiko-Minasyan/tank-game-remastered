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
  breakOpen,
  hazards,
  liveStrip,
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
        w.time = 1;
        schedule(w);
        if (!boss) check(w.lastX);
        w.time = w.plans[0].due;
        dueWaves(w);
        assert.deepEqual(
          w.enemies.filter((e) => e.formation).map((e) => e.x),
          units.map((u) => u.x),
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
    for (w.time = 1; w.time <= 5400; w.time++) {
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
    ["Easy", 46, 16, 89],
    ["Normal", 60, 22, 118],
    ["Hard", 70, 29, 135],
    ["Classic", 78, 33, 157],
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
  const ports = [];
  for (let i = 0; i < 700; i++) {
    step(w);
    const r = w.rockets[0];
    if (r?.launch === w.tick)
      ports.push({ x: r.origin.x - e.x, y: r.origin.y - e.y });
  }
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
  projectile(w, "pulse", w.player.x, RAIL - 88, 14, 94, 12, 2);
  const hits = [];
  for (w.tick = 1; w.tick <= 24; w.tick++) {
    const before = w.player.shield;
    contacts(w);
    if (w.player.shield !== before)
      hits.push([w.tick, before - w.player.shield]);
  }
  assert.deepEqual(hits, [
    [1, 2],
    [7, 2],
    [13, 2],
  ]);
  assert.equal(w.shots.length, 0);
});

test("Sweeper • crossing indication and audio follow trailing energy, including edge breaks", () => {
  for (const phase of [0, 1, 2])
    for (const dir of [-1, 1]) {
      const w = drill(),
        b = w.boss;
      b.x = dir > 0 ? 90 : WIDTH - 90;
      b.action = "return";
      b.phase = phase;
      bossStep(w, b);
      b.gap = dir > 0 ? 310 : WIDTH - 310;
      w.player.x = b.gap + 120 * dir;
      let opened = 0,
        frames = 0,
        live = false;
      for (let i = 0; i < 185; i++) {
        step(w, { ...idle, move: opened && frames <= 40 ? -dir : 0 });
        const green = breakOpen(w, b);
        if (w.beam.some((s) => liveStrip(s.age))) live = true;
        if (green) {
          assert(live);
          frames++;
        }
        if (w.events.some((e) => e.kind === "break")) {
          assert(green);
          assert.equal(frames, 1);
          opened++;
        }
        assert(!b.contact);
      }
      assert.equal(opened, 1);
      assert(frames >= 48);
      assert.equal(w.player.x, b.gap - 120 * dir);
    }
});

test("Sweeper • rotating openings admit walking from center and an early boosted escape from a trapped edge", () => {
  for (const phase of [1, 2])
    for (const dir of [-1, 1])
      for (const route of ["walk", "escape", "stationary"]) {
        const w = drill(),
          p = w.player;
        w.boss.dir = dir;
        const boost = route === "escape";
        p.x = boost ? (dir > 0 ? 40 : WIDTH - 40) : CENTER;
        if (boost)
          w.traps = [
            { x: dir > 0 ? 142 : WIDTH - 142, r: 142, start: 0, end: 660 },
          ];
        rings(w, CENTER, phase);
        const seq = [...w.arcs];
        assert.equal(seq.length, phase + 1);
        assert(
          Math.abs(
            arcCenter(seq[0], seq[0].start) - arcCenter(seq[0], seq[0].land),
          ) > 200,
        );
        for (w.tick = 1; w.tick <= seq.at(-1).end; w.tick++) {
          status(w);
          if (boost && w.tick === 1) assert.equal(p.speed, 0.35);
          const a = seq.find((a) => w.tick <= a.land + 14) ?? seq.at(-1),
            delta = arcCenter(a, a.land) - p.x;
          playerStep(w, {
            ...idle,
            move:
              route === "stationary" || Math.abs(delta) <= 3
                ? 0
                : Math.sign(delta),
            boost: boost && Math.abs(delta) > 12,
          });
          hazards(w);
        }
        assert(
          seq.every((a) => a.hit === (route === "stationary")),
          route,
        );
      }
});

test("Sweeper • thresholds, escorts, spacing and return from a barrage", () => {
  const w = drill(),
    b = w.boss;
  for (const [phase, hp, tiers] of [
    [0, 100, [0]],
    [1, 70, [1]],
    [2, 30, [1, 0]],
  ]) {
    b.hp = hp;
    enrage(w, b);
    enrage(w, b);
    assert.equal(b.phase, phase);
    w.nextEnemy = w.time;
    bossStep(w, b);
    assert.deepEqual(
      w.plans[0].units.map((e) => e.tier),
      tiers,
    );
    assert(w.plans[0].units.every((e) => e.family === "gunner"));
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
