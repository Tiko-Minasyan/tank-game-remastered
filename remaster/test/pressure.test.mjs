import { test } from "node:test";
import assert from "node:assert/strict";
import {
  config,
  createWorld,
  idle,
  presets,
  reload,
  stageDuration,
  WIDTH,
} from "../src/model.ts";
import {
  aim,
  enemyStep,
  formation,
  queue,
  spawn,
  dueWaves,
  schedule,
  waveLead,
} from "../src/enemies.ts";
import { contacts } from "../src/contacts.ts";
import { playerStep, projectile } from "../src/player.ts";

// Exercise the real director without killing anything or running a pilot.
export function census(mode, level) {
  const w = createWorld(config(mode, 5));
  w.level = level;
  const times = [],
    waves = [],
    roster = {},
    sizes = [];
  let cost = 0,
    previous = -1;
  for (w.time = 1; w.time <= stageDuration[level] + 210; w.time++) {
    if (w.time === stageDuration[level]) w.phase = "alarm";
    for (const p of w.plans)
      if (p.due === w.time) {
        waves.push(w.time);
        sizes.push(p.units.length);
      }
    const before = w.enemies.length;
    dueWaves(w);
    schedule(w);
    for (const e of w.enemies.slice(before)) {
      cost += e.hp;
      if (e.formation) continue;
      if (previous >= 0)
        assert(Math.abs(e.x - previous) <= (level === 1 ? 480 : 675));
      previous = e.x;
      times.push(w.time);
      roster[e.family] = (roster[e.family] ?? 0) + 1;
    }
  }
  assert.equal(w.plans.length, 0);
  assert.equal(
    w.enemies.filter((e) => e.formation).length,
    sizes.reduce((a, b) => a + b, 0),
  );
  return { times, waves, roster, sizes, cost };
}
test("Both approaches deliver every scheduled spawn and formation at all presets despite crowding", () => {
  for (const [mode, preset] of Object.entries(presets))
    for (const level of [1, 2]) {
      const { times, waves, roster, sizes, cost } = census(mode, level);
      const interval = Math.round(65 * preset.density),
        waveInterval = Math.round(900 * preset.density);
      const due = (start, delta, limit) =>
        Array.from(
          { length: Math.floor((limit - start) / delta) + 1 },
          (_, i) => start + i * delta,
        );
      assert.deepEqual(times, due(75, interval, stageDuration[level] - 1));
      assert.deepEqual(
        waves,
        due(
          900,
          waveInterval,
          stageDuration[level] - 1 + waveLead(createWorld(config(mode))),
        ),
      );
      assert(sizes.every((n) => n >= level + 2 && n <= level + 4));
      if (level === 2) assert(roster.sniper > 3);
      // A full starting magazine and an active loader from tick one.
      const supply =
        10 + Math.floor((stageDuration[level] - 1) / reload(level));
      const waveUnits = sizes.reduce((sum, n) => sum + n, 0);
      const plates = cost - waveUnits - times.length;
      assert(
        cost < supply,
        "seed 5 should leave a reserve after waves and plates",
      );
      if (process.env.CENSUS)
        console.log(mode, level, interval, times.length, roster, sizes, {
          waveUnits,
          plates,
          cost,
          supply,
          spare: supply - cost,
        });
    }
});
test("No formation stacks vehicles or truncates a wing at an edge", () => {
  for (let level = 1; level <= 5; level++) {
    const w = createWorld(config());
    w.level = level;
    for (const shape of level === 1
      ? ["Triangle", "Wall", "Mixed"]
      : level === 2
        ? ["Triangle", "Wall", "Mixed", "Pincer"]
        : [
            "Triangle",
            "Wall",
            "Column",
            "Pincer",
            "Guard",
            "Assault",
            "Swarm",
          ]) {
      const group = formation(w, shape);
      assert(group.length >= 3);
      for (const [index, e] of group.entries()) {
        assert(e.y <= -70 && e.x >= 40 && e.x <= WIDTH - 40);
        for (const other of group.slice(index + 1))
          assert(
            Math.abs(e.x - other.x) >= 70 || Math.abs(e.y - other.y) >= 70,
          );
      }
    }
  }
});
test("A lone escort arrives without a formation alarm", () => {
  const w = createWorld(config());
  w.level = 3;
  assert(
    queue(w, "Escort", [{ family: "gunner", x: 250, y: -70, tier: 0 }], 52),
  );
  assert(!w.events.some((e) => e.kind === "alarm"));
  w.time = w.plans[0].due;
  dueWaves(w);
  assert.equal(w.enemies[0].y, -70);
});
test("All reviewed families keep their timing and shot geometry after the station", () => {
  for (const level of [2, 3, 4, 5]) {
    const w = createWorld(config());
    w.level = level;
    const add = (family, x) => spawn(w, { family, x, y: 0, tier: 0 });
    const runner = add("sprinter", 900),
      g = add("gunner", 200),
      s = add("sniper", 450);
    for (let i = 0; i < 72; i++) enemyStep(w);
    assert.equal(s.y, 44);
    assert.equal(g.y, 204);
    assert.equal(s.wind, 46);
    assert(Math.abs(runner.y - runner.py) < 0.5);
    enemyStep(w);
    assert(runner.y - runner.py > 4);
    while (!w.shots.length && g.age < 100) enemyStep(w);
    const round = w.shots[0],
      a = aim(g, g.mark);
    assert.equal(round.type, "ball");
    assert.equal(round.x, a.x);
    assert.equal(round.y + round.h / 2, a.y);
    assert(Math.abs(Math.hypot(round.vx, round.vy) - 7.4 * 0.9) < 1e-8);
    assert(g.recoil > 0 && g.x > 200);
    const vx = round.vx;
    w.player.x = 40;
    contacts(w);
    assert.equal(round.vx, vx);
  }
});
test("Gunner hits release the fitted skirt on both patrol headings", () => {
  for (const x of [300, 1100]) {
    const w = createWorld(config());
    w.level = 2;
    const g = spawn(w, { family: "gunner", x, y: 204, tier: 0 });
    g.ward = 1;
    projectile(w, "shell", x, 279, 15, 32, -15, 1);
    contacts(w);
    assert.equal(g.ward, 0);
    assert.equal(g.hp, 1);
    assert.equal(w.events.find((e) => e.kind === "plate").gunnerLayer, 1);
  }
});
test("Every armor hit strips one layer through the final tier", () => {
  const w = createWorld(config());
  w.level = 5;
  const e = spawn(w, { family: "runner", x: 440, y: 150, tier: 4 });
  for (let n = 4; n >= 0; n--) {
    w.events = [];
    projectile(w, "shell", 440, 225, 15, 32, -15, 1);
    contacts(w);
    assert.equal(e.hp, n);
    assert.equal(
      w.events.some((e) => e.kind === "plate"),
      n > 0,
    );
  }
});
test("Rapid fire drains a real 10-round magazine and keeps the feed running", () => {
  for (const [level, empty, period] of [
    [1, 91, 48],
    [2, 100, 36],
  ]) {
    const w = createWorld(config());
    w.level = level;
    for (let t = 1; t <= empty; t++) playerStep(w, { ...idle, fire: true });
    assert.equal(w.player.ammo, 0);
    assert.equal(w.stats.fired, 10 + Math.floor((empty - 1) / period));
    for (let t = 0; t < period; t++) playerStep(w, idle);
    assert.equal(w.player.ammo, 1);
  }
});

test("Broad waves stagger real entries, wind-ups and line crossings with one warning", () => {
  for (const shape of ["Wall", "Mixed", "Pincer"]) {
    const w = createWorld(config("Classic", 5));
    w.level = shape === "Pincer" ? 3 : 2;
    const units = formation(w, shape);
    queue(w, shape, units);
    const arrivals = new Map(),
      lost = new Map(),
      windups = [];
    for (w.time = 1; w.time <= 560; w.time++) {
      dueWaves(w);
      const before = [...w.enemies];
      for (const e of before) if (!e.age) arrivals.set(e.x, w.time);
      enemyStep(w);
      for (const e of before) {
        if (!e.hp) lost.set(e.x, w.time);
        if (e.family === "sprinter" && e.age === 49) windups.push(e.y);
      }
    }
    assert.equal(w.events.filter((e) => e.kind === "alarm").length, 1);
    assert.equal(lost.size, units.length);
    assert(windups.every((y) => y > 0));
    if (shape === "Pincer") {
      const tips = units.filter((s) => s.family === "sprinter");
      assert.equal(tips.length, 2);
      for (const map of [arrivals, lost])
        assert.equal(Math.abs(map.get(tips[0].x) - map.get(tips[1].x)), 66);
    } else {
      const times = [...arrivals.values()];
      for (let i = 1; i < times.length; i++)
        assert.equal(times[i] - times[i - 1], 21);
      if (shape === "Wall")
        assert.deepEqual(
          [...lost.values()],
          times.map((t) => t + 336),
        );
    }
  }
});
