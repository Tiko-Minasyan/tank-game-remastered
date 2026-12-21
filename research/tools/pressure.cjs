// Derived checks and observations. All dimensions in 2022 logical pixels.
const assert = require("node:assert/strict");
const { make } = require("./legacy.cjs");
const record = require("../results/replay.json");
const result = {};
const round = (x) => Math.round(1000 * x) / 1000;
function lastShot(y, speed) {
  let last = -1;
  for (let frame = 0; frame < 300; frame++) {
    const g = make();
    g.key(13);
    Object.assign(g.enemies[0], {
      x: g.player.x,
      y: y + (frame + 1) * speed,
      speed,
    });
    if (g.enemies[0].y > 530) break;
    g.key(32);
    g.shoot();
    for (let j = 0; j < 34 && g.enemies.length; j++) g.move();
    if (g.score > 0 && g.life === 200) last = frame;
  }
  return last;
}
result.latestShotTickAfterSpawn = {
  runner: lastShot(0, 3),
  slow: lastShot(0, 2),
  waveFront2: lastShot(35, 2),
  waveFront3: lastShot(70, 2),
};
result.centeredB1 = [];
for (const dir of [37, 39])
  for (let delay = 0; delay <= 3; delay++) {
    const g = make();
    g.bossAlarmCount = 3;
    g.bossAlarm();
    g.bossShoot1();
    for (let t = 0; t < 16; t++) {
      if (t === delay) g.key(dir);
      g.move();
    }
    result.centeredB1.push({ dir, delay, hit: g.life < 200 });
  }
result.ammo = [];
for (const fps of [30, 60, 120, 144, 240])
  for (const reloadSpeed of [600, 450, 300]) {
    const g = make(fps);
    g.reloadSpeed = reloadSpeed;
    let overwrite = 0,
      shots = 0;
    for (let frame = 0; frame < fps * 60; frame++) {
      g.key(32);
      g.move();
      if (!g.recoil && g.bulletCount >= 0) {
        if (g.bullets[g.bulletCount].moving) overwrite++;
        shots++;
      }
      g.shoot();
      g.step(false);
    }
    result.ammo.push({ fps, reloadSpeed, shots, overwrite });
  }
const g = make(60, record.seed);
g.key(13);
let k = 0,
  phase = null,
  stats,
  seen = new WeakSet();
result.phases = [];
for (let frame = 0; frame < Math.round(record.seconds * 60); frame++) {
  const name =
    (g.bossDying ? "death" : g.bossAlive ? "boss" : "stage") + g.level;
  if (name !== phase) {
    phase = name;
    stats = {
      name,
      start: round(g.elapsed()),
      hp: round(g.life),
      ammo: g.bulletCount + 1,
      fuel: round(g.fuel),
      shots: 0,
      empty: 0,
      enemies: 0,
      wave: 0,
      peak: 0,
      foeTicks: 0,
      fuelLow: g.fuel,
      fuelHigh: g.fuel,
      frames: 0,
      damageTicks: 0,
      insideField: 0,
    };
    result.phases.push(stats);
  }
  for (const [arr, key] of [
    [g.enemies, "enemies"],
    [g.waveEnemies, "wave"],
  ])
    for (const e of arr)
      if (!seen.has(e)) {
        seen.add(e);
        stats[key]++;
      }
  let count = g.enemies.length + g.waveEnemies.length;
  stats.peak = Math.max(count, stats.peak);
  stats.foeTicks += count;
  stats.frames++;
  stats.empty += Number(g.bulletCount === -1);
  stats.fuelLow = round(Math.min(stats.fuelLow, g.fuel));
  stats.fuelHigh = round(Math.max(stats.fuelHigh, g.fuel));
  while (k < record.events.length && record.events[k][0] === frame) {
    const [, code, value] = record.events[k++];
    g.key(code, value);
  }
  const old = g.life,
    shots = g.sounds["sounds/shoot.mp3"] || 0;
  g.step();
  stats.shots += (g.sounds["sounds/shoot.mp3"] || 0) - shots;
  stats.damageTicks += Number(g.life < old);
  if (
    g.level === 2 &&
    g.bossPowerActive &&
    g.bossAlive &&
    !g.bossDying &&
    g.player.x + 80 >= g.boss.x - 175 &&
    g.player.x <= g.boss.x + 360
  )
    stats.insideField++;
}
for (const s of result.phases) {
  s.avgFoes = round(s.foeTicks / s.frames);
  s.emptyFraction = round(s.empty / s.frames);
}
assert.equal(g.score, 871);
assert.equal(g.level, 3);
assert.equal(g.gameLost, false);
result.final = {
  score: g.score,
  level: g.level,
  life: round(g.life),
  coming: g.bossComing,
};
// Necessary condition on a legal level-two spawn sequence. Give the defender
// a generous timing allowance, no ammo constraint and free initial positioning.
const last = result.latestShotTickAfterSpawn.runner;
const width = 1279 - 70 - 15,
  count = 5,
  delta = 90;
const frames = delta * (count - 1) + last + 1;
const boost = Math.floor((158 + frames * 0.7) / 2.7);
result.alternating = {
  last,
  width,
  frames,
  boost,
  available: 6 * (frames + boost),
  required: width * (count - 1),
  maxReversedDistance: (last - delta + 1) * 12,
};
assert(
  result.alternating.maxReversedDistance < width &&
    result.alternating.required > result.alternating.available,
);
console.log(JSON.stringify(result, null, 2));
