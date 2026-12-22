import test from "node:test";
import assert from "node:assert/strict";
import { Clock } from "../src/clock.ts";
import { idle } from "../src/model.ts";
import { projectile } from "../src/player.ts";
import { play } from "../src/whiteout/demo.ts";
import {
  Mission,
  duration,
  getPart,
  arrival,
} from "../src/whiteout/mission.ts";
import { sounds } from "../src/whiteout/sound.ts";
import { flightTicks } from "../src/hazards.ts";

function run(route, until = (m) => m.finished) {
  const m = new Mission();
  while (!until(m)) {
    assert.ok(!m.finished, "fixture never reached");
    m.advance(play(m, route));
  }
  return m;
}
test("Whiteout: the same input sequence clears on five frame schedules", () => {
  const reference = run("flank");
  assert.equal(reference.won, true);
  assert.equal(reference.w.tick, 2429);
  assert.equal(reference.w.stats.breaches, 0);
  assert.deepEqual(reference.stats, {
    jammed: 2,
    launched: 5,
    cut: 1,
    deployed: 1,
    heavy: 2,
    stand: 0,
    engines: 1,
  });
  for (const hz of [30, 60, 120, 144, 240]) {
    const clock = new Clock(),
      m = new Mission();
    for (let f = 0; f <= 45 * hz; f++)
      clock.frame((f * 1000) / hz, () => {
        if (!m.finished) m.advance(play(m));
      });
    assert.equal(clock.dropped, 0);
    assert.deepEqual(m.w, reference.w);
    assert.deepEqual(m.stats, reference.stats);
  }
});
test("Whiteout: final-tick bay damage stops deployment without having to break the door", () => {
  const m = run("flank", (m) => m.door && m.w.tick === m.doorEnd - 1);
  const d = m.door;
  projectile(m.w, "shell", d.x, d.y + d.h + 2, 15, 32, -15, 1);
  m.advance(idle);
  assert.equal(d.hp, 3);
  assert.equal(m.stats.jammed, 1);
  assert.equal(m.stats.deployed, 0);
  assert.ok(m.marks.some((e) => e.kind === "jam"));
  assert.equal(m.door, null);
});
test("Whiteout: an unopposed vehicle emerges from the moving door and survives its loss", () => {
  const m = run("flank", (m) => m.door && m.w.tick === m.doorEnd - 1);
  const d = m.door;
  m.advance(idle);
  const runner = m.w.enemies.at(-1);
  assert.equal(m.stats.deployed, 1);
  assert.equal(runner.x, d.x);
  assert.equal(runner.y, d.y + 90);
  assert.equal(runner.family, "runner");
  assert.equal(m.door, null);
  d.hp = 0;
  m.advance(idle);
  assert.ok(m.w.enemies.includes(runner));
  assert.equal(m.stats.jammed, 0);
});
test("Whiteout: destroying the rack cancels a countdown, but cannot recall an airborne rocket", () => {
  for (const after of [false, true]) {
    const m = run(
      "flank",
      (m) =>
        m.hull &&
        m.w.rockets.some(
          (r) =>
            r.source === getPart(m.hull, "rocket").id &&
            m.w.tick === r.due - flightTicks - (after ? 0 : 1),
        ),
    );
    const rack = getPart(m.hull, "rocket");
    const r = m.w.rockets.find((r) => r.source === rack.id);
    assert.equal(r.launched, after);
    const cut = m.stats.cut;
    rack.hp = 1;
    projectile(m.w, "shell", rack.x, rack.y + rack.h + 1, 15, 32, -15, 1);
    m.advance(idle);
    assert.equal(rack.hp, 0);
    assert.equal(m.w.rockets.includes(r), after);
    assert.equal(m.stats.cut - cut, after ? 0 : 1);
    assert.equal(
      m.marks.some((e) => e.kind === "unlock"),
      !after,
    );
  }
});
test("Whiteout: shutting down the drives prevents the last stand at the cost of time", () => {
  const fast = run("late"),
    disabled = run("drive");
  assert.ok(fast.won && disabled.won);
  assert.equal(disabled.stats.engines, 2);
  assert.equal(disabled.stats.stand, 0);
  assert.ok(fast.stats.stand > 0);
  assert.ok(disabled.w.tick > fast.w.tick);
  const resources = (m) => m.w.player.hp + m.w.player.shield;
  assert.ok(resources(disabled) > resources(fast));
  const early = run("rush");
  assert.equal(early.won, false);
  assert.equal(early.hull.hp, 1);
});
test("Whiteout: a power pair shuts down at the global deadline", () => {
  const m = run(
    "flank",
    (m) =>
      m.hull?.fort.routing.length > 0 && m.w.tick === m.hull.fort.powerEnd - 1,
  );
  m.advance(idle);
  assert.deepEqual(m.hull.fort.routing, []);
});
test("Whiteout: death and the clock both end control, a last-tick kill still wins", () => {
  const m = new Mission();
  while (!m.finished) m.advance(idle);
  assert.equal(m.won, false);
  assert.equal(m.w.player.hp, 0);
  const tick = m.w.tick;
  m.advance(play(m));
  assert.equal(m.w.tick, tick);
  for (const kill of [true, false]) {
    const end = run("flank", (m) => m.w.tick === arrival + 165);
    end.w.tick = duration - 1;
    const core = getPart(end.hull, "core");
    if (kill)
      projectile(
        end.w,
        "shell",
        core.x,
        core.y + core.h + 2,
        15,
        32,
        -15,
        core.hp,
      );
    end.advance(idle);
    assert.ok(end.finished);
    assert.equal(end.won, kill);
  }
});
test("Whiteout: the ending has one score cue and no repeat gunfire after the kill", () => {
  const m = run("flank");
  const hits = Array.from({ length: 205 }, (_, i) =>
    sounds(m, m.w.tick + i + 1),
  )
    .flat()
    .map((h) => h[0]);
  assert.equal(hits.filter((id) => id === "win").length, 1);
  assert.equal(hits.includes("shell"), false);
});

test("Whiteout: the watch pilot does not oscillate on a danger boundary", () => {
  const m = new Mission();
  let last = 0,
    at = -100,
    short = 0;
  while (!m.finished) {
    const input = play(m);
    if (input.move && input.move !== last) {
      if (m.w.tick - at < 5) short++;
      last = input.move;
      at = m.w.tick;
    }
    m.advance(input);
  }
  assert.ok(short < 5, "repeated reversals within four ticks");
});
