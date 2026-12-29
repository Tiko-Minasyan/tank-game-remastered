import {
  RAIL,
  box,
  clamp,
  emit,
  reload,
  shieldCap,
  specialCooldown,
  savePosition,
  WIDTH,
  maxHull,
  fuelCapacity,
  fuelRecharge,
} from "./model.ts";
import type { Input, World, Round, Shot } from "./model.ts";

export function projectile(
  w: World,
  type: Round,
  x: number,
  y: number,
  width: number,
  height: number,
  vy: number,
  damage: number,
  vx = 0,
): Shot {
  const s = {
    ...box(x, y, width, height),
    id: ++w.uid,
    type,
    vx,
    vy,
    damage,
    friendly: type === "shell" || type === "heavy",
  };
  w.shots.push(s);
  return s;
}
export function hurt(
  w: World,
  amount: number,
  bypass = false,
  breachX?: number,
) {
  const p = w.player;
  if (p.grace > 0 || amount <= 0) return;
  const taken = bypass ? 0 : Math.min(p.shield, amount);
  p.shield -= taken;
  if (taken > 0) {
    emit(
      w,
      "absorb",
      breachX ?? p.x,
      breachX === undefined ? RAIL + 20 : RAIL + 63,
    );
    p.shieldPulse = 10;
  }
  const overflow = amount - taken;
  if (overflow <= 0) return;
  p.hp = Math.max(0, p.hp - overflow);
  if (breachX !== undefined) {
    p.hurt = 16;
    emit(w, "breach", breachX, RAIL + 62);
  } else {
    if (!p.hurt) emit(w, "hurt");
    p.hurt = 9;
  }
}
export function shock(w: World) {
  const p = w.player;
  if (p.grace > 0) return;
  hurt(w, 1, true);
  p.fuel = Math.min(fuelCapacity, p.fuel + 3);
  if (w.tick % 10 === 0) emit(w, "shock");
}
export function rewardHit(w: World, boss: boolean) {
  const p = w.player;
  w.stats.score += boss ? 1 : 3;
  if (p.hp > 0) p.hp = Math.min(maxHull, p.hp + 0.22 * w.rules.recovery);
}
export function playerStep(w: World, input: Input) {
  const p = w.player;
  savePosition(p);
  if (p.grace > 0) p.grace--;
  if (p.hurt > 0) p.hurt--;
  if (p.recoil > 0) p.recoil--;
  if (p.heavy > 0 && !--p.heavy) emit(w, "ready");
  if (p.load > 0 && !--p.load) {
    p.ammo++;
    if (p.ammo < 10) p.load = reload(w.level);
    emit(w, "load");
  }
  if (p.shieldPulse > 0) p.shieldPulse--;
  p.hp = Math.min(maxHull, p.hp + (0.06 / 60) * w.rules.recovery);
  const cap = shieldCap(w.level);
  if (cap > 0) p.shield = Math.min(cap, p.shield + 1.5 / 60);
  if (!input.boost || p.fuel >= 12) p.exhausted = false;
  if (p.fuel < 2) p.exhausted = true;
  p.boosting = !!(
    w.level >= 2 &&
    input.boost &&
    input.move &&
    !p.exhausted &&
    p.fuel >= 2
  );
  p.fuel = clamp(
    p.fuel +
      (p.boosting ? -2 : p.drain ? 0 : fuelRecharge) -
      Math.max(0, p.drain - 1),
    0,
    fuelCapacity,
  );
  p.x = clamp(
    p.x + clamp(input.move, -1, 1) * (p.boosting ? 12 : 6) * p.speed,
    40,
    WIDTH - 40,
  );
  if (input.fire && p.recoil === 0 && p.ammo > 0) {
    projectile(w, "shell", p.x, RAIL - 30, 15, 32, -15, 1);
    p.recoil = 9;
    p.ammo--;
    // The loader only starts on an empty feed cycle. Preserve partial progress.
    if (!p.load) p.load = reload(w.level);
    w.stats.fired++;
    emit(w, "shot");
  }
  if (input.heavy && w.level >= 4 && !p.heavy) {
    projectile(w, "heavy", p.x, RAIL - 40, 28, 42, -9, 7);
    w.stats.fired++;
    p.heavy = specialCooldown;
    emit(w, "boom");
  }
}
