const { make } = require("./legacy.cjs");
const assert = require("node:assert/strict");
const results = {};
const run = (name, test) => {
  const g = make();
  results[name] = test(g);
};
const state = (g) => [
  g.level,
  g.bossAlive,
  g.bossComing,
  g.bossLife,
  g.bossAlarmCount,
  g.bossExplosionCount,
  g.bossTime,
];
function duel(g, level) {
  g.level = level;
  g.bossAlarmCount = 3;
  g.bossComing = true;
  g.bossAlarm();
}
function survive(g, seconds) {
  for (let i = 0; i < seconds * g.fps; i++) {
    g.life = 200;
    g.step();
  }
}
run("progression", (g) => {
  g.key(13);
  survive(g, 64);
  const log = [state(g)];
  assert(g.bossAlive);
  g.bossLife = 0;
  survive(g, 5);
  log.push(state(g));
  assert.equal(g.level, 2);
  survive(g, 94);
  log.push(state(g));
  assert(g.bossAlive);
  g.bossLife = 0;
  survive(g, 5);
  log.push(state(g));
  assert.equal(g.level, 3);
  survive(g, 100);
  log.push(state(g));
  assert(g.bossTime > 90 && g.bossComing && !g.bossAlive && g.bossLife === 0);
  g.bossAlarm();
  survive(g, 6);
  log.push(state(g));
  assert(g.bossDying && g.bossExplosionCount > 100);
  return {
    override:
      "Restore player HP every step and force first two boss deaths. Last row forces alarm callback.",
    keys: "level alive coming hp alarmCount explosionCount bossTime",
    log,
  };
});
run("singleBreach", (g) => {
  g.key(13);
  g.enemies[0].y = 530;
  g.player.x = g.enemies[0].x;
  g.move();
  return { hp: g.life };
});
run("skip", (g) => {
  g.key(13);
  let unit = g.enemies[0];
  g.enemies.push({ ...unit });
  g.enemies.forEach((e) => (e.y = 530));
  g.move();
  assert.equal(g.enemies.length, 1);
  return { survivorY: g.enemies[0].y, hp: g.life };
});
run("doubleRemoval", (g) => {
  const b = { x: 650, y: 575, w: 25, h: 20, damage: 15, speed: 6 };
  g.enemyBullets.push(b, { ...b, x: 50, y: 100 });
  g.move();
  assert.equal(g.enemyBullets.length, 0);
  return { removed: 2, hits: 1 };
});
run("fuel", (g) => {
  g.level = 2;
  g.key(39);
  g.move();
  const right = g.fuel;
  g.key(39, false);
  g.key(37);
  g.fuel = 155;
  g.move();
  assert.equal(right, 153);
  return { unboostedRight: right, unboostedLeft: g.fuel };
});
run("fourBreaches", (g) => {
  g.key(13);
  const unit = g.enemies.pop();
  for (let i = 0; i < 4; i++) {
    g.enemies.push({ ...unit, y: 530 });
    g.move();
  }
  assert(!g.gameLost);
  return { hp: g.life, lost: g.gameLost };
});
run("deathReload", (g) => {
  g.key(13);
  g.key(32);
  g.step();
  g.die();
  const start = g.bulletCount;
  g.frames(90);
  assert(g.bulletCount > start);
  return { ammo: [start + 1, g.bulletCount + 1], gameLost: g.gameLost };
});
run("clock", (g) => {
  g.key(13);
  g.frames(59 * 60);
  return { noInputLoss: g.gameLost, seconds: g.time };
});
run("skippedAlarm", (g) => {
  g.key(13);
  g.frames(61 * 60, false);
  g.step();
  assert(!g.bossComing);
  return {
    time: g.time,
    coming: g.bossComing,
    assumption: "timers run while RAF suspended",
  };
});
run("b3Wall", (g) => {
  duel(g, 3);
  g.boss.x = 100;
  g.bossPowerActive = true;
  g.boss.left = false;
  g.bossSuperSkip = 900;
  g.player.x = 160;
  let overlap = 0;
  for (let i = 0; i < 45; i++) {
    g.move();
    g.bossFight3();
    g.draw();
    if (g.special.some((b) => b.y + b.h > 520 && b.x < 240 && b.x + b.w > 160))
      overlap++;
  }
  assert(overlap > 0 && g.life === 200);
  return { framesOfOverlap: overlap, hp: g.life };
});
run("b3Pulse", (g) => {
  duel(g, 3);
  g.bossShoot3();
  for (let i = 0; i < 35; i++) g.move();
  return { hpAfterOnePulse: g.life };
});
run("b4Exit", (g) => {
  g.key(13);
  duel(g, 4);
  g.bossLife = 0;
  survive(g, 7);
  assert.equal(g.level, 5);
  return { level: g.level, lost: g.gameLost, stillSpawning: g.enemies.length };
});
run("b2Field", (g) => {
  duel(g, 2);
  g.bossPower = 120;
  let charge = 0,
    active = 0,
    minFuel = 155,
    maxFuel = 0;
  while (!g.bossPowerActive) {
    g.move();
    g.bossFight2();
    charge++;
    minFuel = Math.min(minFuel, g.fuel);
  }
  while (g.bossPowerActive) {
    active++;
    maxFuel = Math.max(maxFuel, g.fuel);
    g.move();
    g.bossFight2();
  }
  return {
    chargeToTrigger: charge,
    active,
    minFuel,
    maxFuel,
    hp: g.life,
    finalFuel: g.fuel,
  };
});
results.fps = [30, 60, 120, 144, 240].map((fps) => {
  let g = make(fps);
  g.key(13);
  g.key(39);
  let frames = 0;
  while (g.player.x < 1280) {
    g.step();
    frames++;
  }
  const toEdge = frames / fps;
  g = make(fps);
  g.key(13);
  let time = 0;
  while (g.life === 200 && time < fps * 10) {
    time++;
    g.step();
  }
  const breach = time / fps;
  g = make(fps);
  duel(g, 1);
  g.bossShoot1();
  let hit = 0;
  while (g.life === 200 && hit < 500) {
    g.move();
    hit++;
  }
  const v = make(fps);
  duel(v, 2);
  let t = 0;
  while (!v.bossPowerActive) {
    v.move();
    v.bossFight2();
    t++;
  }
  return { fps, toEdge, breach, b1Hit: hit / fps, b2Trigger: t / fps };
});
console.log(JSON.stringify(results, null, 2));
