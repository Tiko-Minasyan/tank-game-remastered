// Direct-entry experiments. No result here proves natural campaign reachability.
const { make } = require("./legacy.cjs");
const assert = require("node:assert/strict");
const report = {};
for (const level of [1, 2, 3]) {
  const g = make(60, 324),
    counts = {};
  g.level = level;
  let sum = 0,
    hits = 0,
    maxGap = 0,
    prev = null;
  for (let i = 0; i < 10000; i++) {
    g.spawnEnemy();
    const unit = g.enemies.pop(),
      key = unit.image.src;
    counts[key] = (counts[key] || 0) + 1;
    hits += unit.life;
    sum += g.spawnEnemyRate;
    if (prev !== null) maxGap = Math.max(maxGap, Math.abs(unit.x - prev));
    prev = unit.x;
    g.spawnEnemyCD = false;
    g.timers.clear();
  }
  report["spawn" + level] = {
    counts,
    gapMs: sum / 10000,
    hitDemandPerSecond: (hits * 1000) / sum,
    maxGap,
  };
}
assert(report.spawn1.maxGap <= 800);
for (const scenario of ["3", "4", "4Solo"]) {
  const level = Number(scenario[0]);
  // Clean fields as at page load, 200 HP, zero armor. A single pre-spawned
  // runner supplies the otherwise undefined enemyNum on the fourth map.
  const trials = [];
  for (let seed = 1; seed <= 12; seed++) {
    const g = make(60, seed);
    g.key(13);
    g.level = level;
    g.bossComing = true;
    g.bossAlarmCount = 3;
    g.bossAlarm();
    g.reloadSpeed = level === 3 ? 450 : 300;
    g.waveSize = 3;
    let lowest = 200,
      trigger = null,
      kill = null;
    while (!g.gameLost && g.level === level && g.elapsed() < 230) {
      if (scenario === "4Solo") {
        g.enemies.length = 0;
        g.waveEnemies.length = 0;
        g.spawnEnemyCD = true;
      }
      const p = g.player.x + 40,
        b = g.boss.x + 75;
      let dest = b + (g.boss.left ? -1 : 1) * (g.bossPowerActive ? 19 : 66);
      const unit = [...g.waveEnemies, ...g.enemies].sort(
        (a, b) => b.y - a.y,
      )[0];
      if (unit && (!g.bossDying || unit.y > 220))
        dest = unit.x + 35 + (unit.type === 2 ? (unit.left ? -1 : 1) * 28 : 0);
      let fire =
        Math.abs(p - dest) < 32 ||
        Math.abs(p - b - (g.boss.left ? -1 : 1) * 66) < 57;
      const danger = [...g.bossBullets, ...g.enemyBullets].find(
        (a) => a.y + a.h > 377 && a.y < 569 && Math.abs(p - a.x - a.w / 2) < 86,
      );
      if (danger) dest = p + (p > danger.x + danger.w / 2 ? 1 : -1) * 120;
      g.key(37, p > dest + 4);
      g.key(39, p < dest - 4);
      g.key(16, g.fuel > 8 && Math.abs(dest - p) > 105);
      g.key(32, fire);
      g.step();
      if (g.bossPowerActive && trigger === null) trigger = g.elapsed();
      if (g.bossLife <= 0 && kill === null) kill = g.elapsed();
      lowest = Math.min(g.life, lowest);
    }
    trials.push({
      seed,
      trigger,
      kill,
      lowest,
      seconds: g.elapsed(),
      lost: g.gameLost,
      bossHP: g.bossLife,
      next: g.level,
    });
  }
  report["fixture" + scenario] = trials;
}
console.log(JSON.stringify(report, null, 2));
