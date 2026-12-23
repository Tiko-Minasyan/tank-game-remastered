import {
  box,
  clamp,
  emit,
  reload,
  shieldCap,
  specialCooldown,
  savePosition,
  WIDTH,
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
export function hurt(w: World, amount: number, bypass = false) {
  const p = w.player;
  if (p.grace > 0 || amount <= 0) return;
  const taken = bypass ? 0 : Math.min(p.shield, amount);
  p.shield -= taken;
  p.hp = Math.max(0, p.hp - amount + taken);
  if (!p.hurt) emit(w, "hurt");
  p.hurt = 9;
}
export function shock(w: World) {
  const p = w.player;
  if (p.grace > 0) return;
  hurt(w, 1, true);
  p.fuel = Math.min(155, p.fuel + 3);
  if (w.tick % 10 === 0) emit(w, "shock");
}
export function rewardHit(w: World, boss: boolean) {
  const p = w.player;
  const times = boss && (w.level === 2 || w.level === 3) ? 2 : 1;
  w.stats.score += boss ? 1 : 3;
  if (p.hp <= 0) return; // Only an actual boss kill can win a lethal trade.
  const amount = w.rules.recovery * (w.level >= 4 ? 1.35 : 1);
  for (let i = 0; i < times; i++) {
    const wounded = p.hp < 200;
    p.hp = Math.min(200, p.hp + (w.level <= 2 ? 0.5 : 0.3) * amount);
    p.shield = Math.min(
      shieldCap(w.level),
      p.shield + (wounded ? 0.2 : 0.6) * amount * (w.level === 5 ? 1.1 : 1),
    );
  }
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
  const recovery = w.rules.recovery * (w.level >= 4 ? 1.5 : 1);
  p.hp = Math.min(200, p.hp + (w.level === 1 ? 0.15 / 60 : 0.01) * recovery);
  p.shield = Math.min(
    shieldCap(w.level),
    p.shield +
      (p.hp < 200 ? 0.005 : 0.01) * recovery * (w.level === 5 ? 1.15 : 1),
  );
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
    p.fuel + (p.boosting ? -2 : p.drain ? 0 : 0.7) - Math.max(0, p.drain - 1),
    0,
    155,
  );
  p.x = clamp(
    p.x + clamp(input.move, -1, 1) * (p.boosting ? 12 : 6) * p.speed,
    40,
    WIDTH - 40,
  );
  if (input.fire && p.recoil === 0 && p.ammo > 0) {
    projectile(w, "shell", p.x, 490, 15, 32, -15, 1);
    p.recoil = 9;
    p.ammo--;
    // The loader only starts on an empty feed cycle. Preserve partial progress.
    if (!p.load) p.load = reload(w.level);
    w.stats.fired++;
    emit(w, "shot");
  }
  if (input.heavy && w.level >= 4 && !p.heavy) {
    projectile(w, "heavy", p.x, 480, 28, 42, -9, 7);
    w.stats.fired++;
    p.heavy = specialCooldown;
    emit(w, "boom");
  }
}
