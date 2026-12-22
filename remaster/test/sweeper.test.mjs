import { test } from "node:test";
import assert from "node:assert/strict";
import { start, step } from "../src/game.ts";
import { config } from "../src/model.ts";
import { arcCenter, hazards } from "../src/hazards.ts";
import { playerStep } from "../src/player.ts";

const practice = (mode = "Normal") => start({ ...config(mode), practice: 3 });
test("each arc requires movement and both directions can be followed without boost", () => {
  const w = practice();
  const b = w.boss;
  b.hp = 30;
  b.phase = 2;
  b.trapAt = 1000;
  b.arcAt = 1;
  step(w);
  const [first, second] = w.arcs;
  assert.equal(second.start, first.end);
  assert.equal(arcCenter(first, first.end - 1), second.gap);
  assert.equal(first.drift, -second.drift);
  for (const arc of w.arcs) {
    assert(Math.abs(arc.drift) > 2 * (arc.half - 40));
    for (const follow of [false, true]) {
      const z = practice();
      z.arcs = [{ ...arc }];
      z.player.x = arc.gap;
      z.player.shield = 0;
      z.rules = { ...z.rules, recovery: 0 };
      for (z.tick = arc.land; z.tick <= arc.end; z.tick++) {
        const delta = arcCenter(arc, z.tick) - z.player.x;
        playerStep(z, {
          move: follow && Math.abs(delta) > 3 ? Math.sign(delta) : 0,
        });
        hazards(z);
      }
      assert.equal(z.player.hp, follow ? 200 : 168);
      assert.equal(z.arcs.length, 0);
    }
  }
});
test("a flicker at the trailing edge cannot take another 50 HP", () => {
  const w = practice();
  w.player.shield = 0;
  function sample(active) {
    w.beam = active ? [{ x: w.player.x, age: 13 }] : [];
    hazards(w);
  }
  sample(true);
  for (let i = 0; i < 40; i++) sample(i % 2 === 1);
  assert.equal(w.player.hp, 150);
  for (let i = 0; i < 15; i++) sample(false);
  sample(true);
  assert.equal(w.player.hp, 100);
});
test("sweep speeds escalate, with an open rail interval in either direction on every preset", () => {
  for (const mode of ["Easy", "Normal", "Hard", "Classic"])
    for (const dir of [1, -1]) {
      let last = Infinity;
      for (const phase of [0, 1, 2]) {
        const w = practice(mode);
        const b = w.boss;
        Object.assign(b, {
          phase,
          action: "return",
          end: 1,
          x: dir > 0 ? 90 : 1260,
          trapAt: 5000,
        });
        w.nextEnemy = 5000;
        step(w);
        const entry = b.gap + dir * 100;
        w.player.x = entry;
        let open = 0;
        let begun = false;
        let passed = false;
        let ticks = 0;
        while (b.action === "sweep" && ticks++ < 1000) {
          const live = w.beam.some((s) => s.age >= 14 && s.age <= 23);
          if (live && open) passed = true;
          if (live) begun = true;
          if (begun && !passed && !live) open++;
          step(w, { move: open > 0 && open <= 34 ? -dir : 0 });
          assert(!b.contact);
        }
        assert(
          passed && open >= 43 && open <= 47,
          mode + " " + dir + " " + phase + " " + open,
        );
        assert(ticks < last);
        assert(ticks < 550);
        last = ticks;
      }
    }
});
