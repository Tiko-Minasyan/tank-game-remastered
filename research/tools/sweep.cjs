// Direct boss entries only. A proposed laser collision layer runs after each
// original step. The game assets, script and pre-production pilot stay untouched.
const assert = require("node:assert/strict");
const { make } = require("./legacy.cjs");
const HZ = 60,
  limit = HZ * 210,
  seeds = 40;

// The third boss draws 100 x 180 segments at y=155 and removes them once
// y reaches 500. Use the intended uniform +15 per tick, independent of splice
// skips in the legacy draw function. First overlap with y=520 is at age 13.
function beamHits(trail, left) {
  return trail.some(
    (x, age) =>
      age >= 13 && age <= 22 && x !== null && left < x + 100 && left + 80 > x,
  );
}
// Check the proposed geometry at the first and last damaging ticks and
// exact horizontal edges. The renderer never decides whether a hit lands.
for (const age of [12, 13, 22, 23]) {
  const sample = Array(age + 1).fill(null);
  sample[age] = 200;
  assert.equal(beamHits(sample, 120), false);
  assert.equal(beamHits(sample, 300), false);
  assert.equal(beamHits(sample, 121), age === 13 || age === 22);
  assert.equal(beamHits(sample, 299), age === 13 || age === 22);
}
function run(
  seed,
  {
    level = 3,
    period = 1,
    laser = 50,
    aware = true,
    armor = true,
    solo = false,
    speed = 1,
    skip = 100,
    cue = 0,
  },
) {
  const g = make(HZ, Math.imul(seed, 0x9e3779b1) >>> 0);
  g.key(13);
  // Remove immediate opening runner, world timers and pending spawn delay.
  g.enemies.length = 0;
  g.timers.clear();
  g.spawnEnemyCD = solo;
  g.level = level;
  g.bossComing = true;
  g.bossAlarmCount = 3;
  g.bossAlarm();
  g.reloadSpeed = 450;
  let lastDirection = 1,
    escape = 1,
    crossed = false,
    inContact = false,
    contacts = 0,
    firstTouch = false,
    scans = 0,
    hits = 0,
    scanHits = 0,
    scanTicks = 0,
    firstHits = 0,
    firstComplete = false;
  const trail = [],
    escorts = new Set();
  let t = 0;
  while (t < limit && !g.gameLost && g.life > 0 && g.bossLife > 0) {
    const sweep = level === 3 && g.bossPowerActive;
    if (!armor) g.armor = 0;
    if (t % period === 0) {
      const p = g.player.x + 40,
        b = g.boss.x + 75,
        sign = g.boss.left ? -1 : 1;
      const lead = b + sign * (sweep ? 20 * speed : 70);
      let target = null;
      for (const e of g.enemies) {
        const x = e.x + 35 + (e.y < 140 ? 0 : e.left ? -28 : 28);
        const pending = g.bullets.filter(
          (a) => a.moving && a.y + 32 > e.y && Math.abs(a.x + 7.5 - x) < 32,
        ).length;
        if (
          pending < e.life &&
          (target === null || Math.abs(p - x) < Math.abs(p - target))
        )
          target = x;
      }
      let goal = target ?? lead;
      const fire =
        (target !== null && Math.abs(target - p) < 34) ||
        Math.abs(lead - p) < 74;
      const danger = [...g.bossBullets, ...g.enemyBullets].find(
        (a) =>
          a.y + a.h > 373 &&
          a.y < 569 &&
          Math.abs(p - a.x - a.w / 2) < (level === 2 ? 100 : 86),
      );
      if (danger) goal = p + (p >= danger.x + danger.w / 2 ? 140 : -140);
      if (level === 2) {
        if (!g.bossPowerActive && g.bossPower < 120) escape = b < 675 ? 1 : -1;
        if (g.bossPowerActive || g.bossPower >= 120)
          goal = escape > 0 ? 1320 : 30;
      }
      if (level === 3 && aware && !sweep) {
        // Make room for the beam at wind-up and let its tail leave before pursuit.
        if (g.bossPower >= 150) goal = Math.max(265, Math.min(1085, goal));
        if (trail.some((x) => x !== null))
          goal =
            lastDirection === 1 ? Math.min(1030, goal) : Math.max(320, goal);
      }
      if (sweep && aware) {
        lastDirection = sign;
        // Perfect knowledge of the break location, as if marked on the floor.
        // Keep the gun just ahead of the beam. Cross in the break, then trail.
        // cue is measured from when the emitter reaches the midpoint.
        const center = g.bossSuperSkip + 50 + 75;
        if (sign * (b - center) >= cue * speed) crossed = true;
        const ahead = crossed ? -1 : 1;
        const buffer = crossed ? 155 + 22 * (speed - 1) : 89 + period * 5;
        if ((target === null && !danger) || sign * ahead * (goal - b) < buffer)
          goal = b + sign * ahead * buffer;
      }
      const dx = goal - p,
        move = Math.abs(dx) > Math.max(3, 3 * period);
      g.key(37, move && dx < 0);
      g.key(39, move && dx > 0);
      g.key(16, Math.abs(dx) > 105 && g.fuel > 12);
      g.key(32, fire && g.bulletCount >= 0);
    }
    const hp = g.bossLife;

    // Change the extra horizontal travel in this fixture only. Keep the
    // historical exit test, power buildup, bullet flight and HUD untouched.
    if (sweep) g.boss.x += (g.boss.left ? -1 : 1) * (speed - 1);
    g.step();
    t++;
    for (const e of g.enemies) escorts.add(e);
    const active = level === 3 && g.bossPowerActive;
    if (!sweep && active) {
      scans++;
      crossed = false;
    }
    if (sweep && !active && scans === 1) firstComplete = true;
    const landed = Math.round((hp - g.bossLife) / 1.5);
    hits += landed;
    if (active) {
      scanTicks++;
      scanHits += landed;
      if (scans === 1) firstHits += landed;
    }
    if (level === 3) {
      const x = g.boss.x;
      trail.unshift(
        active && Math.abs(x - g.bossSuperSkip - 50) > skip / 2 ? x + 30 : null,
      );
      trail.length = Math.min(23, trail.length);
      const touch = beamHits(trail, g.player.x);
      if (touch && !inContact && g.bossLife > 0) {
        contacts++;
        if (scans === 1) firstTouch = true;
        const absorbed = armor ? Math.min(g.armor, laser) : 0;
        g.armor -= absorbed;
        g.life -= laser - absorbed;
      }
      inContact = touch;
    }
  }
  return {
    won: g.bossLife <= 0 && g.life > 0 && !g.gameLost,
    t,
    contacts,
    scans,
    firstTouch,
    firstComplete,
    firstHits,
    scanHits,
    hits,
    scanTicks,
    hostiles: escorts.size,
  };
}
const cases = {
  electric: { level: 2 },
  inert: { laser: 0, aware: false },
  ignore: { aware: false },
  cross: {},
  crossNoArmor: { armor: false },
  crossHeavy: { laser: 100 },
  solo: { solo: true },
  medium: { speed: 1.5 },
  fast: { speed: 2 },
  fastWide: { speed: 2, skip: 150 },
  fastEarly: { speed: 2, cue: -12 },
  fastLate: { speed: 2, cue: 12 },
  fastSolo: { speed: 2, solo: true },
};
const result = { seeds, limitSeconds: limit / HZ, byDecisionTicks: {} };
for (const period of [1, 6]) {
  const group = (result.byDecisionTicks[period] = {});
  for (const [name, opts] of Object.entries(cases)) {
    const rows = Array.from({ length: seeds }, (_, i) =>
      run(i + 1, { period, ...opts }),
    );
    const sum = (k) => rows.reduce((a, b) => a + Number(b[k]), 0);
    const wins = rows.filter((r) => r.won);
    const median = (values) => {
      const a = values.sort((x, y) => x - y),
        n = a.length;
      return n ? (a[Math.floor((n - 1) / 2)] + a[Math.floor(n / 2)]) / 2 : null;
    };
    group[name] = {
      wins: wins.length,
      cutoffs: rows.filter((r) => r.t === limit).length,
      medianWinSeconds: wins.length
        ? Number((median(wins.map((r) => r.t)) / HZ).toFixed(2))
        : null,
      completedFirstSweep: sum("firstComplete"),
      firstSweepContactRuns: sum("firstTouch"),
      contacts: sum("contacts"),
      sweepsStarted: sum("scans"),
      medianHitsFirstSweep: median(
        rows.filter((r) => r.firstComplete).map((r) => r.firstHits),
      ),
      sweepHits: sum("scanHits"),
      totalHits: sum("hits"),
      sweepTicks: sum("scanTicks"),
      totalTicks: sum("t"),
      minEscorts: Math.min(...rows.map((r) => r.hostiles)),
    };
    if (opts.solo) assert.equal(sum("hostiles"), 0);
    else if (opts.level !== 2) assert(rows.every((r) => r.hostiles >= 8));
    assert(wins.every((r) => r.hits === 100));
  }
}
console.log(JSON.stringify(result, null, 2));
