import { test } from "node:test";
import assert from "node:assert/strict";
import { start, step } from "../src/game.ts";
import { config } from "../src/model.ts";
import { spawn } from "../src/enemies.ts";
import { projectile } from "../src/player.ts";

function field() {
  const w = start(config("Classic"));
  w.level = 3;
  w.rules = { ...w.rules, recovery: 0 }; // Isolate the hit from shield gain.
  w.nextEnemy = 1000;
  const e = spawn(w, { family: "launcher", x: 320, y: 168, tier: 0 });
  step(w);
  assert.equal(w.rockets.length, 1);
  return { w, e };
}
function hit(w, e) {
  projectile(w, "shell", e.x, e.y + e.h + 2, 15, 32, -15, 20);
  step(w);
  assert(e.hp <= 0);
}
function tickTo(w, end) {
  while (w.tick < end) step(w);
}
test("pre-launch kills cancel the mark, even on the release tick", () => {
  for (const wait of [0, 65]) {
    const { w, e } = field();
    const { due } = w.rockets[0];
    tickTo(w, w.tick + wait);
    hit(w, e);
    assert.equal(w.rockets.length, 0);
    assert(!w.events.some((v) => v.kind === "charge"));
    tickTo(w, due);
    assert.equal(w.player.hp, 200);
    assert(!w.events.some((v) => v.kind === "blast"));
  }
});
test("a missile leaves the moving rack, then completes its locked flight independently", () => {
  const { w, e } = field();
  const r = w.rockets[0];
  tickTo(w, r.due - 12);
  assert.equal(r.originX, e.x);
  assert.equal(r.y, e.y + e.h / 2);
  assert.equal(r.x, w.player.x);
  const origin = r.originX;
  hit(w, e);
  assert.equal(w.rockets[0].originX, origin);
  tickTo(w, r.due);
  assert.equal(w.player.hp, 200 - r.power);
  assert.equal(w.rockets.length, 0);
  assert.equal(w.events.filter((v) => v.kind === "blast").length, 1);
});
test("a second launcher cannot inherit a dead shooter's mark", () => {
  const { w, e } = field();
  const other = spawn(w, { family: "launcher", x: 780, y: 168, tier: 0 });
  hit(w, e);
  assert.deepEqual(
    w.rockets.map((r) => r.source),
    [other.id],
  );
});
function fort() {
  const w = start({ ...config("Classic"), practice: 4 });
  const f = w.boss.fort;
  const m = f.bays.find((v) => v.name === "rocket");
  Object.assign(f, {
    routing: [m.id],
    powerAt: 1,
    powerEnd: 301,
    nextPower: 600,
  });
  step(w);
  assert.equal(w.rockets.length, 1);
  return { w, f, m };
}
test("a destroyed, withdrawn or de-powered fortress rack loses its pending launch", () => {
  for (const action of ["kill", "withdraw", "power"]) {
    const { w, f, m } = fort();
    if (action === "kill") hit(w, m);
    else {
      if (action === "withdraw") {
        f.swapAt = w.tick + 1;
        f.swapSlot = m.slot;
      } else f.powerEnd = w.tick + 1;
      step(w);
    }
    assert.equal(w.rockets.length, 0, action);
  }
});
test("a late power cycle does not show an impossible lock", () => {
  const { w, f } = fort();
  w.rockets = [];
  f.powerEnd = 179;
  tickTo(w, 113); // 112 ticks after power-up. Release would be at power-off.
  assert.equal(w.rockets.length, 0);
  assert(!w.events.some((e) => e.kind === "lock"));
});
test("cutting power after release leaves exactly one live missile", () => {
  const { w, f } = fort();
  const r = w.rockets[0];
  tickTo(w, r.due - 12);
  f.powerEnd = w.tick + 1;
  tickTo(w, r.due);
  assert.equal(w.events.filter((e) => e.kind === "blast").length, 1);
  assert.equal(w.rockets.length, 0);
});
