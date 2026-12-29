import type { Config, World, Input } from "./model.ts";
import {
  CENTER,
  RAIL,
  createWorld,
  checkpoint,
  emit,
  idle,
  stageDuration,
  firstSpawn,
  maxHull,
  fuelCapacity,
  shieldCap,
} from "./model.ts";
import { playerStep } from "./player.ts";
import { enterBoss, enrage, bossStep } from "./boss.ts";
import { dueWaves, schedule, enemyStep } from "./enemies.ts";
import { status, hazards } from "./hazards.ts";
import { contacts } from "./contacts.ts";

export function start(c: Config) {
  const w = createWorld(c);
  if (c.practice && !c.practiceApproach && c.practice < 5) enterBoss(w);
  return w;
}
function disarm(w: World) {
  w.boss = null;
  w.shots = [];
  w.traps = [];
  w.trapShot = undefined;
  w.arcs = [];
  w.rockets = [];
  w.plans = [];
  w.enemies = [];
  w.beam = [];
  w.player.drain = 0;
  w.player.speed = 1;
  w.player.boosting = false;
}
export const arrivalTicks = 108,
  lateArrivalTicks = 234,
  departureTicks = 300;
export function departureTime(w: World) {
  return w.departure ? departureTicks - w.timer : 0;
}
export const ease = (n: number) => {
  const u = Math.min(1, Math.max(0, n));
  return u * u * (3 - 2 * u);
};
function win(w: World) {
  const b = w.boss!;
  emit(w, "blast", b.x, b.y + 80);
  disarm(w);
  w.player.hp = Math.min(maxHull, w.player.hp + maxHull * 0.3);
  w.stats.score += 50;
  w.phase = "reward";
  w.timer = departureTicks;
  // The inert wreck is available to the renderer only. No live boss remains.
  w.departure = { wreck: b.x, height: b.y, start: w.player.x, boss: b };
  if (w.level === 4) {
    if (!w.deaths && !w.config.practice) w.stats.score += 500;
    w.cleared = true;
    w.clearScore = w.stats.score;
    w.clearTick = w.tick;
  }
  emit(w, "reward");
}
function next(w: World) {
  w.departure = undefined;
  w.level++;
  w.phase = w.level === 5 ? "survival" : "approach";
  w.time = 0;
  w.timer = 0;
  w.nextEnemy = firstSpawn(w.level);
  w.nextWave = 900;
  w.waves = 0;
  w.lastX = -1;
  w.waveBounds = undefined;
  w.attempts = 0;
  Object.assign(w.player, {
    x: CENTER,
    px: CENTER,
    ammo: 10,
    load: 0,
    recoil: 0,
    hurt: 0,
    shieldPulse: 0,
    fuel: fuelCapacity,
    exhausted: false,
    heavy: 0,
    grace: 0,
  });
  // Grant only the newly fitted cells. Retain damage to existing cells.
  const cap = shieldCap(w.level);
  w.player.shield = Math.min(
    cap,
    w.player.shield + (cap - shieldCap(w.level - 1)),
  );
  w.checkpoint = checkpoint(w);
}
function finishTransfer(w: World) {
  if (w.level === 4) {
    w.phase = "clear";
    w.timer = 0;
    w.player.x = w.player.px = CENTER;
  } else next(w);
}
export function continueRun(w: World) {
  if (w.phase === "clear") {
    next(w);
    return;
  }
  if (w.phase !== "lost") return;
  w.attempts++;
  if (w.config.retry === "respawn") {
    w.phase = w.beforeLoss;
    w.stats.score = Math.floor(w.stats.score * 0.8);
    Object.assign(w.player, {
      hp: maxHull,
      shieldPulse: 0,
      hurt: 0,
      shield: 0,
      grace: 165,
      fuel: fuelCapacity,
      ammo: 10,
      recoil: 0,
      load: 0,
      exhausted: false,
    });
    w.shots = [];
    w.rockets = [];
    if (w.trapShot && "launch" in w.trapShot) w.trapShot = undefined;
  } else {
    if (w.config.retry === "limited") w.retries--;
    const cp = w.checkpoint;
    disarm(w);
    w.stats = {
      ...cp.stats,
      score: Math.max(0, cp.stats.score - w.attempts * 50),
    };
    w.spawn = cp.spawn;
    w.combat = cp.combat;
    w.player = { ...cp.player };
    w.time = 0;
    w.nextEnemy = firstSpawn(w.level);
    w.nextWave = 900;
    w.waves = 0;
    w.lastX = -1;
    w.waveBounds = undefined;
    w.timer = 0;
    w.phase = "approach";
    if (!w.config.practiceApproach && w.config.practice === w.level)
      enterBoss(w);
  }
  w.events = [];
}
export function step(w: World, input: Input = idle) {
  w.events.length = 0;
  if (w.phase === "over" || w.phase === "lost" || w.phase === "clear") return;
  w.tick++;
  if (w.phase === "reward") {
    if (w.departure) {
      if (input.skip) {
        finishTransfer(w);
        return;
      }
      const p = w.player;
      p.px = p.x;
      p.x =
        w.departure.start +
        (CENTER - w.departure.start) * ease((departureTime(w) + 1 - 95) / 90);
    }
    if (--w.timer === 0) finishTransfer(w);
    return;
  }
  w.time++;
  if (w.phase === "survival") w.endlessTicks++;
  if (w.phase === "approach" && w.time >= stageDuration[w.level]) {
    w.phase = "alarm";
    w.timer = w.level <= 2 ? arrivalTicks : lateArrivalTicks;
    emit(w, "alarm");
  } else if (w.phase === "alarm" && !--w.timer) enterBoss(w);
  dueWaves(w);
  schedule(w);
  status(w);
  // A newly fired shell must spend a tick at its muzzle before travelling.
  const lastShot = w.uid;
  playerStep(w, input);
  enemyStep(w);
  if (w.boss) bossStep(w, w.boss);
  contacts(w, lastShot);
  // A lethal hull/core hit resolves first, even on the player's last HP.
  if (w.boss && w.boss.hp <= 0) {
    win(w);
    return;
  }
  hazards(w);
  status(w);
  if (w.boss) enrage(w, w.boss);
  if (w.player.hp <= 0) {
    if (w.level !== 5) w.deaths++;
    w.beforeLoss = w.phase;
    w.phase =
      w.level === 5 ||
      w.config.retry === "global" ||
      (w.config.retry === "limited" && !w.retries)
        ? "over"
        : "lost";
    emit(w, "failure", w.player.x, RAIL + 35);
  }
}
