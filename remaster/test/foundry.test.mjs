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
  specialCooldown,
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
  drainerMount,
  armedMuzzle,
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
  capsuleAt,
  advanceTrapShot,
  muzzleY,
  breakRadius,
  beamWidth,
  ringAngle,
  tubePort,
  flight,
} from "../src/hazards.ts";
import { sweeperCharge, cannonCharge } from "../src/pass/transfer.ts";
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

test("III • armed rusher fires straight from the mounted cannon without sprinting", () => {
  const w = drill(true);
  const e = spawn(w, { family: "armed", x: 240, y: 0, tier: 0 });
  assert.equal(armedMuzzle, 69);
  for (let t = 1; t <= 91; t++) {
    step(w);
    assert.deepEqual([e.x, e.y, e.hp], [240, 2 * t, 1]);
    const fired = t === 1 || t === 91;
    assert.equal(
      w.events.some((event) => event.kind === "gun"),
      fired,
    );
    if (fired) {
      const shot = w.shots.at(-1);
      assert.equal(e.recoil, 10);
      assert.deepEqual(
        [shot.type, shot.x, shot.y, shot.vx, shot.vy, shot.damage],
        ["ball", e.x, e.y + armedMuzzle, 0, 6, 10],
      );
    }
  }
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
  const plate = w.events.find((e) => e.kind === "plate");
  assert(plate.y > a.y + 54);
  for (const dx of [-200, 200]) {
    const mount = drainerMount(a.x, 168, a.x + dx, 2);
    assert.equal(Math.sign(-mount.angle), Math.sign(dx));
    assert.equal(mount.radius, 29);
  }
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
  assert.deepEqual([p.drain, p.speed, p.fuel], [0, 1, 70.5]);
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

test("Sweeper • the full body can cross the real traveling interruption both ways", () => {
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
      assert.equal(breakRadius * 2 - beamWidth, 116);
      w.player.x = b.gap + 90 * dir;
      let gap = 0,
        live = false,
        resumed = false;
      for (let i = 0; i < 160; i++) {
        step(w, { move: gap && gap <= 15 ? -dir : 0, boost: true });
        if (w.beam.some((s) => liveStrip(s.age))) {
          if (gap) resumed = true;
          live = true;
        } else if (live && !resumed) gap++;
        assert(!b.contact);
      }
      assert(resumed);
      assert.equal(gap, [26, 21, 17][phase]);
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
  assert.deepEqual([p.shield, p.hp], [0, 179]);
  w.tick++;
  w.beam = [];
  hazards(w);
  assert(!w.boss.contact);
  w.tick++;
  w.beam = [{ x: p.x, age: 29 }];
  hazards(w);
  assert.deepEqual([p.shield, p.hp], [0, 165.5]);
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

test("Sweeper • prepared crossings with rapid spin, live traps and a Drainer link", () => {
  const positions = new Set(),
    spins = new Set();
  for (const seed of [5, 302, 1001])
    for (const phase of [1, 2])
      for (const layout of [[], [0], [-320, 320].slice(0, phase)]) {
        const w = start({ ...config("Classic", seed), practice: 3 }),
          p = w.player;
        p.x = CENTER;
        p.fuel = 200;
        if (layout.length) {
          w.traps = layout.map((offset) => ({
            x: CENTER + offset,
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
          assert.equal(a.speed, phase === 1 ? 11 : 12.5);
          assert(Math.abs(a.drift) >= 0.68 && Math.abs(a.drift) <= 1.02);
          assert.equal(ringAngle(a, a.land), a.gap);
          if (i)
            assert.equal(a.start - seq[i - 1].start, phase === 1 ? 90 : 80);
          if (i)
            assert(
              Math.abs(x - arcCenter(seq[i - 1], seq[i - 1].land)) <= 460.01,
            );
          assert(w.traps.every((t) => Math.abs(t.x - x) > t.r));
          positions.add(Math.round(x - CENTER));
          spins.add(Math.sign(a.drift));
        }
        for (w.tick = 1; w.tick <= seq.at(-1).end; w.tick++) {
          if (w.enemies[0]) w.enemies[0].x = p.x;
          status(w);
          const a = seq.find((a) => w.tick <= a.land + 8) ?? seq.at(-1),
            delta = arcCenter(a, a.land) - p.x;
          playerStep(w, {
            boost: Math.abs(delta) > 12,
            move:
              w.tick >= a.start - 22 && Math.abs(delta) > 3
                ? Math.sign(delta)
                : 0,
          });
          hazards(w);
        }
        assert.equal(p.shield, 60);
        assert(p.fuel > 0);
      }
  assert(spins.size === 2 && positions.size > 6);
  assert(Math.max(...positions) > 200 && Math.min(...positions) < -200);
});

test("Sweeper • the muzzle reserves a slot, locks only on release and lands before alignment", () => {
  const w = drill(),
    b = w.boss,
    p = w.player;
  b.hp = 84;
  enrage(w, b);
  b.fireAt = Infinity;
  b.trapAt = 1;
  p.x = 190;
  step(w);
  assert.deepEqual(w.trapShot, { release: 37 });
  assert(w.events.some((e) => e.kind === "trapCharge" && e.x === b.x));
  b.trapAt = 2;
  for (let i = 0; i < 35; i++) {
    step(w);
    assert.deepEqual(w.trapShot, { release: 37 });
    assert.equal(w.traps.length, 0);
  }
  p.x = WIDTH - 200;
  step(w);
  const s = w.trapShot;
  const target = s.target;
  assert.notEqual(target, p.x);
  assert.deepEqual(capsuleAt(s, w.tick), { x: b.x, y: muzzleY });
  assert.equal(
    s.impact - s.launch,
    Math.ceil(Math.hypot(target - b.x, RAIL + 40 - muzzleY) / 36),
  );
  b.arcAt = b.age + 1;
  p.x = CENTER;
  while (w.tick < s.impact) {
    assert.equal(w.traps.length, 0);
    assert.equal(s.target, target);
    assert.equal(b.action, "patrol");
    step(w);
  }
  assert.equal(w.trapShot, undefined);
  assert.deepEqual(w.traps, [
    { x: s.target, r: 142, start: w.tick, end: w.tick + 660 },
  ]);
  assert.deepEqual(
    [p.hp, p.shield, p.speed],
    [200, 60, Math.abs(p.x - target) < 142 ? 0.35 : 1],
  );
  p.x = s.target;
  step(w);
  assert.equal(b.action, "align");
  assert.equal(p.speed, 0.35);
  p.x += 142;
  status(w);
  assert.equal(p.speed, 1);
});
test("Sweeper • a gap above the horizon never wraps to the opposite rail", () => {
  const w = drill();
  rings(w, CENTER, 2);
  const a = w.arcs[0];
  for (const sign of [-1, 1]) {
    a.gap = sign * 1.95;
    assert(
      ringContact(a, a.start + Math.round((RAIL + 40 - a.y) / a.speed), CENTER),
    );
  }
});
test("Sweeper • thresholds, escorts, spacing and return from a barrage", () => {
  const w = drill(),
    b = w.boss;
  assert.deepEqual([b.hp, b.max], [120, 120]);
  for (const [phase, hp] of [
    [0, 120],
    [1, 84],
    [2, 36],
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
    assert.equal(w.nextEnemy - w.time, [270, 235, 200][phase]);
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
  w.trapShot = { release: w.tick + 18 };
  w.traps.push({ x: 1100, r: 142, start: w.tick, end: w.tick + 660 });
  w.boss.hp = 1;
  shoot(w, w.boss);
  step(w);
  assert.equal(w.phase, "reward");
  assert.equal(w.trapShot, undefined);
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

test("Sweeper • deterministic traps ignore player position and separate new and expired fields", () => {
  function landings(playerX) {
    const w = drill(),
      b = w.boss,
      targets = [];
    w.player.x = playerX;
    for (let i = 0; i < 8; i++) {
      // Alternate a full rail reset with a second reserved shot.
      if (i % 2 === 0) {
        w.tick += 660;
        hazards(w);
      }
      advanceTrapShot(w, b, { release: w.tick });
      const s = w.trapShot;
      assert(s.target >= 142 && s.target <= WIDTH - 142);
      if (i) assert(Math.abs(s.target - targets.at(-1)) >= 304);
      for (const t of w.traps) assert(Math.abs(t.x - s.target) > t.r + 142);
      targets.push(s.target);
      w.tick = s.impact;
      advanceTrapShot(w, b, s);
    }
    return targets;
  }
  const xs = landings(40);
  assert.deepEqual(xs, landings(WIDTH - 40));
  assert(xs.some((x) => Math.abs(x - CENTER) < 142));
  assert(xs.some((x) => x < CENTER - 300) && xs.some((x) => x > CENTER + 300));
});

test("Sweeper • both specials can repeat and the selected capacitor follows the real clock", () => {
  const sequences = [];
  for (const seed of [5, 6]) {
    const w = start({ ...config("Classic", seed), practice: 3 }),
      b = w.boss;
    w.nextEnemy = Infinity;
    w.player.grace = 3000;
    b.hp = 36;
    enrage(w, b);
    const attacks = [];
    for (let t = 0; t < 1800; t++) {
      const old = b.action;
      if (old === "patrol") {
        const side = b.specialAt < b.arcAt ? -1 : 1;
        assert.equal(sweeperCharge(b, -side), 0);
        const due = Math.min(b.specialAt, b.arcAt);
        assert.equal(
          sweeperCharge(b, side),
          Math.min(1, (b.age - b.chargeStart) / (due - b.chargeStart)),
        );
      }
      step(w);
      if (old === "patrol" && b.action !== "patrol") {
        const side = b.action === "seek" ? -1 : 1;
        assert.equal(sweeperCharge(b, side), 1);
        assert.equal(sweeperCharge(b, -side), 0);
        attacks.push(b.action);
      }
    }
    sequences.push(attacks);
  }
  assert.deepEqual(sequences[0].slice(0, 3), ["align", "align", "seek"]);
  assert.deepEqual(sequences[1].slice(0, 3), ["seek", "seek", "align"]);
});

test("Salvaged capacitors follow the actual heavy shot and recharge", () => {
  const w = start({ ...config("Classic", 5), practice: 4 });
  assert.equal(cannonCharge(w.player.heavy), 1);
  playerStep(w, { ...idle, heavy: true });
  assert.equal(cannonCharge(w.player.heavy), 0);
  w.player.heavy = specialCooldown / 2;
  assert.equal(cannonCharge(w.player.heavy), 0.5);
  w.player.heavy = 1;
  playerStep(w, idle);
  assert.equal(cannonCharge(w.player.heavy), 1);
});
