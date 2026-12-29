// Node runs each test file in its own process. Select the trial before
// importing the actual game, just as the browser does on initial load.
import assert from "node:assert/strict";
import { test } from "node:test";
const wide = process.env.FIELD_TEST !== "compact";
globalThis.location = { search: wide ? "?seed=5" : "?seed=5&field=compact" };
const { CENTER, WIDTH, HEIGHT, RAIL, RULES, createWorld, config, idle } =
  await import("../src/model.ts");
const { playerStep } = await import("../src/player.ts");
const { contacts } = await import("../src/contacts.ts");
const { enemyStep, spawn, schedule, dueWaves } =
  await import("../src/enemies.ts");
const { bossStep, enterBoss } = await import("../src/boss.ts");
const { beamArrival, hazards, arcCenter, ringContact, status } =
  await import("../src/hazards.ts");
const fresh = () => createWorld(config("Normal", 5));
function until(step, done, limit = 500) {
  for (let i = 1; i <= limit; i++) {
    step();
    if (done()) return i;
  }
  assert.fail("did not reach endpoint");
}
test(
  RULES + " preserves hitboxes, walking speed, reload and offscreen retirement",
  () => {
    assert.deepEqual(
      [WIDTH, HEIGHT, RAIL, RULES],
      wide
        ? [1512, 672, 592, "pre-iv-5"]
        : [1350, 600, 520, "pre-iv-5-compact"],
    );
    const w = fresh(),
      p = w.player;
    assert.deepEqual([p.w, p.h, p.y, p.x], [80, 80, RAIL, CENTER - 5]);
    p.x = 40;
    assert.equal(
      until(
        () => playerStep(w, { ...idle, move: 1 }),
        () => p.x === WIDTH - 40,
      ),
      wide ? 239 : 212,
    );
    playerStep(w, { ...idle, fire: true });
    assert.deepEqual([w.shots[0].y, p.load], [RAIL - 30, 48]);
    assert.equal(
      until(
        () => contacts(w),
        () => w.shots.length === 0,
      ),
      wide ? 38 : 33,
    );
    const e = spawn(w, { family: "runner", x: WIDTH - 40, y: 0, tier: 0 });
    assert.equal(e.w, 70);
    assert.equal(
      until(
        () => enemyStep(w),
        () => w.stats.breaches > 0,
      ),
      wide ? 223 : 197,
    );
    assert.equal(p.hp, 150);
  },
);
test(RULES + " maintains approach bounds and can use both edges", () => {
  // Use a deterministic route visiting both edges on both fields.
  const w = createWorld(config("Normal", 1));
  w.level = 2;
  let count = 0,
    min = Infinity,
    max = 0;
  for (w.time = 1; w.time < 5400; w.time++) {
    const prev = w.lastX;
    dueWaves(w);
    schedule(w);
    for (const e of w.enemies) {
      assert(e.x >= 40 && e.x <= WIDTH - 40);
      min = Math.min(min, e.x);
      max = Math.max(max, e.x);
      if (!e.formation) {
        count++;
        if (prev >= 0) assert(Math.abs(e.x - prev) <= 675);
      }
    }
    w.enemies = [];
  }
  assert.equal(count, 64);
  assert(min < 100 && max > WIDTH - 100);
});
test(
  RULES + " aligns Pursuer impact and rail contact with the physical field",
  () => {
    const w = fresh();
    enterBoss(w);
    w.boss.fireAt = 1;
    bossStep(w, w.boss);
    assert.equal(
      until(
        () => contacts(w),
        () => w.player.hp < 200,
      ),
      wide ? 13 : 11,
    );
    const s = fresh();
    s.level = 3;
    enterBoss(s);
    const b = s.boss;
    b.x = WIDTH - 90;
    b.action = "return";
    b.end = 1;
    bossStep(s, b);
    assert(b.gap >= 290 && b.gap <= WIDTH - 290);
    assert.equal(b.dir, -1);
    assert.equal(beamArrival, wide ? 29 : 24);
    s.beam.push({ x: s.player.x, age: 0 });
    for (let i = 0; i < beamArrival; i++) hazards(s);
    assert.equal(s.player.hp, 200);
    hazards(s);
    assert.equal(s.player.hp, 186.5);
    for (let i = 0; i < 10; i++) hazards(s);
    assert.equal(s.beam.length, 0);
    assert.equal(s.player.hp, 186.5);
    b.x = 90.5;
    bossStep(s, b);
    assert.equal(b.x, 90);
    assert.equal(b.action, "patrol");
  },
);

test(
  RULES +
    " keeps the emitter centered while both first and later openings reach all thirds",
  () => {
    const first = new Set(),
      later = new Set(),
      strides = new Set();
    for (const seed of [5, 6, 302, 1001, 2026, 7121]) {
      const w = createWorld({ ...config("Classic", seed), practice: 3 });
      enterBoss(w);
      const b = w.boss;
      b.x = CENTER + 22;
      b.action = "align";
      b.phase = 2;
      bossStep(w, b);
      assert.equal(w.arcs.length, 0);
      bossStep(w, b);
      assert.equal(b.x, CENTER);
      assert.equal(w.arcs.length, 3);
      const seq = [...w.arcs];
      let previous = CENTER;
      for (const [i, a] of seq.entries()) {
        const target = arcCenter(a, a.land);
        assert.equal(a.x, CENTER);
        assert(target >= 40 && target <= WIDTH - 40);
        const distance = Math.abs(target - previous);
        assert(distance <= (i ? 460 : wide ? 560 : 480) + 0.01);
        if (i) {
          assert(distance >= 139.99);
          strides.add(Math.round(distance));
          let hit = false;
          for (let t = a.start; t < a.end; t++) {
            if (ringContact(a, t, previous)) hit = true;
          }
          assert(hit, "parking at the preceding gap should take damage");
        }
        const dx = target - CENTER;
        (i ? later : first).add(
          Math.abs(dx) < (CENTER - 40) / 3 ? 0 : Math.sign(dx),
        );
        previous = target;
      }
      // One continuous link, no refills and 16 ticks to read the charge.
      // Exact destinations stand in for a player who read the spin correctly.
      w.player.x = CENTER;
      const drainer = spawn(w, {
        family: "drainer",
        x: CENTER,
        y: 168,
        tier: 0,
      });
      for (w.tick = 1; w.tick <= seq.at(-1).end; w.tick++) {
        drainer.x = w.player.x;
        status(w);
        const a = seq.find((a) => w.tick <= a.land + 8) ?? seq.at(-1);
        const delta = arcCenter(a, a.land) - w.player.x;
        playerStep(w, {
          move:
            w.tick >= a.start - 22 && Math.abs(delta) > 3
              ? Math.sign(delta)
              : 0,
          boost: Math.abs(delta) > 12,
        });
        hazards(w);
      }
      assert.equal(w.player.shield, 60);
      assert(w.player.fuel > 0);
    }
    assert(strides.size >= 4);
    assert(Math.max(...strides) >= 360);
    for (const bands of [first, later])
      assert.deepEqual(bands, new Set([-1, 0, 1]));
  },
);
