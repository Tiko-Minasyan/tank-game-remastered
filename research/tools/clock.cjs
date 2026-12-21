// Experiment only. Wrap the baseline with a single simulation timeline.
// Use monotonically increasing integer microsecond timestamps. Keep rational
// tick fractions, avoiding cumulative error when 1/60 s is not representable.
const { make } = require("./legacy.cjs");
const record = require("../results/replay.json");
const assert = require("node:assert/strict");
function clock(tick) {
  let last = null,
    units = 0,
    dropped = 0;
  return {
    suspend() {
      last = null;
    },
    draw(us) {
      if (last === null) last = us;
      if (us < last) throw RangeError("non-monotone time");
      let dt = us - last;
      last = us;
      dropped += Math.max(0, dt - 100000);
      units += 60 * Math.min(dt, 100000);
      while (units >= 1e6) {
        tick();
        units -= 1e6;
      }
      return { alpha: units / 1e6, dropped };
    },
  };
}
function replay(hz) {
  const g = make(60, record.seed);
  g.key(13);
  let i = 0,
    n = 0,
    frames = 0;
  const states = [];
  const finalTick = Math.round(record.seconds * 60);
  const driver = clock(() => {
    if (n === finalTick) return;
    while (i < record.events.length && record.events[i][0] === n) {
      const [, code, pressed] = record.events[i++];
      g.key(code, pressed);
    }
    n++;
    g.step();
    if (n % 60 === 0 || n === finalTick)
      states.push([
        n,
        g.level,
        g.score,
        g.life,
        g.armor,
        g.fuel,
        g.player.x,
        g.bossLife,
        g.boss.x,
        g.bossPower,
        g.bulletCount,
        g.enemies.length,
        g.waveEnemies.length,
        g.bossBullets.length,
      ]);
  });
  while (n < finalTick) {
    const { alpha } = driver.draw(Math.round((1e6 * frames++) / hz));
    assert(alpha >= 0 && alpha < 1);
  }
  assert.equal(g.level, 3);
  assert.equal(g.score, 871);
  return { states, frames, n, hz, score: g.score, life: g.life };
}
const reference = replay(60);
const runs = [30, 60, 120, 144, 240].map((hz) => {
  const { states, ...run } = replay(hz);
  assert.deepEqual(states, reference.states);
  return { ...run, matchedSnapshots: states.length };
});
let ticks = 0;
const d = clock(() => ticks++);
d.draw(0);
d.draw(50000);
assert.equal(ticks, 3);
d.suspend();
d.draw(5050000);
assert.equal(ticks, 3);
const after = d.draw(5550000);
assert.equal(ticks, 9);
assert.equal(after.dropped, 400000);
console.log(
  JSON.stringify(
    {
      runs,
      pauseSeconds: 5,
      postResumeStallMs: 500,
      stallTicks: 6,
      droppedMs: after.dropped / 1000,
    },
    null,
    2,
  ),
);
