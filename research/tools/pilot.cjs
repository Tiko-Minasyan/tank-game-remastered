// A benchmark controller. Reads world state, sends only keyboard input.
// cadence is the decision period, not a model of a human player.
const { make } = require("./legacy.cjs");
function play(seed, fps = 60, period = 1, maxSeconds = 400, record = false) {
  const g = make(fps, seed);
  let dir = 0,
    boost = false,
    events = [],
    stats = {},
    first = null,
    second = null;
  g.key(13);
  const change = (code, pressed) => {
    g.key(code, pressed);
    if (record)
      events.push([Math.round(g.elapsed() * fps), code, Number(pressed)]);
  };
  let dodge = 1,
    escape = 1;
  for (
    let frame = 0;
    frame < maxSeconds * fps && !g.gameLost && g.level < 3;
    frame++
  ) {
    if (g.bossAlive && g.level === 1 && first === null) first = g.elapsed();
    if (g.bossAlive && g.level === 2 && second === null) second = g.elapsed();
    const phase = (g.bossAlive ? "boss" : "level") + g.level;
    if (!stats[phase])
      stats[phase] = {
        start: g.elapsed(),
        hp: g.life,
        ammo: g.bulletCount + 1,
        minHP: g.life,
      };
    const current = stats[phase];
    current.minHP = Math.min(current.minHP, g.life);
    current.end = g.elapsed();
    current.boss = g.bossLife;
    if (frame % period === 0) {
      const p = g.player.x + 40,
        b = g.boss.x + 75;
      const targets = [...g.waveEnemies, ...g.enemies]
        .map((e) => {
          let eta = (530 - e.y) / (e.speed || 2),
            x = e.x + e.w / 2;
          if (e.type === 2) {
            const drift = Math.max(
              0,
              Math.ceil((490 - e.y - 70) / 15) - Math.max(0, (200 - e.y) / 4),
            );
            x += (e.left ? -2 : 2) * drift;
            eta = g.bossAlive ? 100 : 110;
          }
          // Don't spend another round on a unit already covered by a shot.
          const pending = g.bullets.filter(
            (a) => a.moving && a.y + 32 > e.y && Math.abs(a.x + 7.5 - x) < 32,
          ).length;
          return {
            x,
            e,
            eta: eta + Math.abs(x - p) * 0.025,
            need: (e.life || 1) - pending,
          };
        })
        .filter((t) => t.need > 0 && t.e.y < 520)
        .sort((a, b) => a.eta - b.eta);
      const target = targets[0];
      let goal = target?.x ?? 675,
        fire = target && Math.abs(p - goal) < 34;
      if (g.bossAlive && !g.bossDying && g.level === 1) {
        const phase = Math.round((g.elapsed() - first) * fps) % fps;
        if (phase === 0) dodge = p > 675 ? -1 : 1;
        if (!target) {
          goal = b;
          fire = Math.abs(p - b) < 60;
          if (phase >= fps - 5 || phase < 14) goal = p + dodge * 150;
        }
        const incoming = g.bossBullets.find(
          (a) => a.y < 555 && Math.abs(p - a.x - 17) < 64,
        );
        if (incoming) goal = p + (p >= incoming.x + 17 ? 1 : -1) * 100;
      }
      if (g.bossAlive && !g.bossDying && g.level === 2) {
        let lead = b + (g.boss.left ? -64 : 64);
        goal = target?.x ?? lead;
        fire = fire || Math.abs(lead - p) < 67;
        if (!g.bossPowerActive && g.bossPower < 120) escape = b < 675 ? 1 : -1;
        if (g.bossPower >= 120 || g.bossPowerActive) {
          goal = escape === 1 ? 1320 : 30;
          if (g.bossPowerActive) {
            if (b < 335) escape = 1;
            if (b > 980) escape = -1;
            goal = b + escape * 345;
          }
        }
        const danger = g.bossBullets.find(
          (a) => a.y > 340 && a.y < 560 && Math.abs(a.x + 20 - p) < 100,
        );
        if (danger && g.bossPower < 120 && !g.bossPowerActive)
          goal = p + (p > danger.x + 20 ? 1 : -1) * 140;
      }
      const next =
        Math.abs(goal - p) < Math.max(4, period * 3) ? 0 : Math.sign(goal - p);
      const fast = g.level > 1 && Math.abs(goal - p) > 95 && g.fuel > 12;
      if (next !== dir) {
        if (dir) change(dir < 0 ? 37 : 39, false);
        if (next) change(next < 0 ? 37 : 39, true);
        dir = next;
      }
      if (fast !== boost) {
        change(16, fast);
        boost = fast;
      }
      if (fire && !g.recoil && g.bulletCount >= 0) {
        change(32, true);
      } else if (g.player.firing) change(32, false);
    }
    g.step();
  }
  return {
    seed,
    fps,
    period,
    level: g.level,
    seconds: g.elapsed(),
    score: g.score,
    lost: g.gameLost,
    stats,
    events,
  };
}
if (require.main === module) {
  const runs = [];
  for (const fps of [30, 60, 120, 144, 240])
    for (const interval of [0, 100, 200]) {
      const period = Math.max(1, Math.round((fps * interval) / 1000)),
        sample = [];
      for (let seed = 1; seed <= 40; seed++)
        sample.push(play(seed, fps, period));
      let reached = sample.filter((r) => r.stats.boss1),
        passed = sample.filter((r) => r.level >= 2),
        best = sample.filter((r) => r.stats.boss2);
      runs.push({
        fps,
        interval,
        period,
        attempts: sample.length,
        boss1: reached.length,
        level2: passed.length,
        boss2: best.length,
        level3: sample.filter((r) => r.level === 3).length,
        medianSurvivalOrCutoff: sample
          .map((r) => r.seconds)
          .sort((a, b) => a - b)[20],
        bestBoss2HP: best.length
          ? Math.min(...best.map((r) => r.stats.boss2.boss))
          : null,
      });
    }
  console.log(JSON.stringify({ runs, sample: play(1) }, null, 2));
}
module.exports = { play };
