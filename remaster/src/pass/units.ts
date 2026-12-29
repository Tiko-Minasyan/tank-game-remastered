import type { C } from "../art.ts";
import { line, rect, polygon, disk, glow, plate, tracks } from "../art.ts";
import { aim, armedMuzzle } from "../enemies.ts";
import { gunnerTurn, skirtAngle } from "./effects.ts";
import { RAIL, clamp } from "../model.ts";
import type { Enemy, World } from "../model.ts";
import { lamp, raider, sprite, slats } from "./machines.ts";
import type { Assets } from "./machines.ts";

// Each surviving hit point above the chassis fits a pair of steel
// cassettes. Start at the prow, then fill the flanks and finally the rear.
export function plating(c: C, layers: number) {
  if (layers <= 0) return;
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    for (let i = 0; i < layers; i++) {
      c.save();
      if (i === 0) {
        c.translate(15, 22);
        c.rotate(-0.36);
      } else if (i === 1 || i === 2) {
        c.translate(24, i === 1 ? 5 : -12);
        c.rotate(-0.06);
      } else {
        c.translate(14, -25);
        c.rotate(0.18);
      }
      const width = i === 0 ? 29 : i === 3 ? 24 : 19,
        h = i === 0 ? 18 : 14;
      const left = -width / 2;
      plate(c, left, -h / 2, width, h, "#343c43", 3, "#160f0d");
      const face = c.createLinearGradient(0, -h / 2, 2, h / 2);
      face.addColorStop(0, "#b2ada0");
      face.addColorStop(0.36, "#848376");
      face.addColorStop(0.43, "#696756");
      face.addColorStop(1, "#4a443b");
      c.fillStyle = face;
      c.fillRect(left + 2, 1 - h / 2, width - 4, h - 5);
      polygon(
        c,
        [
          left + 2,
          1 - h / 2,
          left + 8,
          1 - h / 2,
          left + 5,
          h / 2 - 4,
          left + 2,
          h / 2 - 4,
        ],
        "#b76729",
      );
      for (const X of [left + 5, -left - 5]) {
        disk(c, X, 0, 1.9, "#241d17");
        disk(c, X - 0.3, -0.5, 1, "#c7bdab");
      }
      c.restore();
    }
    c.restore();
  }
}

// Twin exposed tread belts. The chassis descends, pivots onto the
// firing line and reverses in gear. Its turret has its own world bearing.
function gunner(c: C, x: number, y: number, layers: number) {
  c.save();
  c.rotate(gunnerTurn(y));
  // The contact run travels back one pixel per pixel of forward motion.
  const distance = -(y >= 204 ? x : y);
  plate(c, -29, -30, 58, 60, "#2d3030", 8);
  for (const d of [-1, 1]) {
    const X = 26 * d;
    plate(c, X - 8, -34, 16, 68, "#17191b", 4);
    rect(c, X - 6, -30, 12, 60, "#4e5354");
    slats(c, X, -30, 13, 60, distance);
    for (let j = -32 + (((distance % 10) + 10) % 10); j < 31; j += 10) {
      rect(c, X - 5, j, 10, 4, "#202428");
      rect(c, X - 5, j, 3, 3, "#85867b");
      rect(c, X + 2, j, 3, 3, "#85867b");
    }
    for (const Y of [-30, 30]) {
      disk(c, X, Y, 5, "#343c3f", "#141918", 1.5);
      const phase = distance / 5;
      line(
        c,
        X - 3 * Math.sin(phase),
        Y - 3 * Math.cos(phase),
        X + 3 * Math.sin(phase),
        Y + 3 * Math.cos(phase),
        "#c0a578",
        2,
      );
    }
  }
  plate(c, -20, -31, 40, 62, "#7f2920", 6);
  for (const d of [-1, 1]) {
    const X = 16 * d;
    plate(c, X - 5, -26, 10, 44, "#b84429", 3);
    for (let i = 0; i < 4; i++)
      line(c, X - 4, -21 + i * 4, X + 4, -21 + i * 4, "#461d1a", 2);
    rect(c, X - 3, 13, 6, 9, "#d57539");
    lamp(c, X, 25, 2.4, "#ffa435");
  }
  plate(c, -11, -31, 22, 12, "#362727", 3);
  for (let j = -7; j <= 7; j += 4) rect(c, j, -29, 2, 7, "#897464");
  disk(c, 0, 0, 21, "#5d5148", "#131719", 2);
  // A strafe turns the tracked chassis right. Its local left skirt
  // (-X) now faces the rail. Bolt the first layer there rather than
  // on the nose. Additional tiers protect the ends and opposite skirt.
  for (let i = 0; i < layers; i++) {
    c.save();
    c.rotate(skirtAngle(i + 1));
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      plate(c, 2, 18, 25, 13, "#4c463e", 3, "#17191c");
      polygon(c, [3, 20, 24, 20, 26, 24, 24, 28, 3, 28], "#a2987f");
      line(c, 4, 20, 23, 20, "#dacbb2", 1.6);
      line(c, 6, 27, 10, 21, "#b15823", 3);
      disk(c, 20, 24, 2.4, "#312a20");
      disk(c, 19.5, 23.5, 1, "#f7dca4");
      c.restore();
    }
    c.restore();
  }
  c.restore();
}

// Draw over the fitted plates so every armor tier leaves the bore clear.
function forwardGun(c: C, recoil: number) {
  const tip = armedMuzzle - 35 - 8 * Math.sin((Math.PI * recoil) / 10);
  plate(c, -11, -18, 22, 27, "#292b30", 5);
  for (const side of [-1, 1]) {
    line(c, side * 8, -9, side * 8, 8, "#e6a359", 3);
    disk(c, side * 8, -12, 1.7, "#e5debd");
  }
  plate(c, -6, tip - 40, 12, 36, "#566474", 2);
  rect(c, -3, tip - 38, 3, 32, "#e1e8df");
  for (const y of [tip - 31, tip - 25]) rect(c, -7, y, 14, 3, "#242329");
  plate(c, -9, tip - 11, 18, 11, "#833c26", 2);
  rect(c, -7, tip - 9, 14, 3, "#ffb750");
  rect(c, -6, tip - 4, 12, 4, "#100f14");
  if (recoil >= 8) lamp(c, 0, tip, 4, "#ff7a18");
}
export function reviewedUnit(
  c: C,
  a: Assets,
  w: World,
  e: Enemy,
  x: number,
  y: number,
) {
  const rifle = e.family === "sniper";
  if (
    e.family === "runner" ||
    e.family === "sprinter" ||
    e.family === "armed"
  ) {
    raider(c, a, e, w.tick, x, y);
    c.save();
    c.translate(x, y + e.h / 2);
    c.scale(e.w / 70, e.h / 70);
    plating(c, e.hp - 1);
    if (e.family === "armed") {
      forwardGun(c, e.recoil);
      if (e.flash) disk(c, 0, 0, 30, "#ffeacd99");
    }
    if (e.ward) disk(c, 0, 0, 40, "#6bdeff24", "#7ffaff", 3);
    c.restore();
    return true;
  }
  if (!rifle && e.family !== "gunner") return false;
  const shot = aim(e, e.wind || e.recoil ? e.mark : w.player.x, x, y);
  const heat = e.wind
    ? clamp(1 - e.wind / (rifle ? 85 * w.rules.lead : 24), 0, 1)
    : 0;
  if (rifle && e.wind) {
    line(c, shot.x, shot.y, e.mark, RAIL + 36, "#ff3b291b", 6);
    line(
      c,
      shot.x,
      shot.y,
      e.mark,
      RAIL + 36,
      e.wind <= 10 ? "#ffd1a6" : "#ff593fba",
      1 + heat,
    );
  }
  c.save();
  c.translate(x, y + 35);
  glow(c, 6, 9, 57, "#04090eed");
  if (rifle) {
    // The carriage stops at the firing band. Only the gun keeps tracking.
    c.save();
    c.beginPath();
    c.rect(-35, -34, 70, 60);
    c.clip();
    sprite(c, a.units, 5, 0, 4, 70, 78);
    c.restore();
    for (const side of [-1, 1]) {
      tracks(c, side * 27 - 7, -30, 14, 57, y);
      plate(c, side * 20 - 3, -19, 6, 32, "#664347", 2);
    }
    rect(c, -6, 5, 12, 21, "#17222b");
    plating(c, e.hp - 1);
  } else {
    // Twin Coils deploys physically plated gunners. Later drone and bay
    // wards are force fields outside the vehicle's normal armor.
    gunner(c, x, y, e.hp - 1 + (w.level === 2 ? e.ward : 0));
  }
  if (e.ward && w.level !== 2) disk(c, 0, 0, 40, "#6bdeff24", "#7ffaff", 3);
  c.rotate(-Math.atan2(shot.ux, shot.uy));
  // At release the barrel tip coincides with the projectile center. The
  // barrel kicks back inside the fixed trunnion, then rides forward.
  const kick = e.recoil ? Math.sin(Math.PI * (1 - e.recoil / 10) ** 0.45) : 0;
  const length = (rifle ? 62 : 42) - kick * (rifle ? 13 : 9);
  plate(c, -6, 8, 12, length - 10, "#282428", 2, "#080f14");
  rect(c, -3, 12, 2, length - 16, "#b2aca0");
  if (rifle) {
    rect(c, 2, 18, 2, 37, "#f17343");
    for (const s of [-1, 1]) plate(c, s * 9 - 3, 12, 6, 24, "#7b4439", 2);
  }
  plate(c, -8, length - 12, 16, 12, "#474042", 2);
  rect(c, -6, length - 4, 12, 4, "#161113");
  disk(c, 0, 0, 18, "#292b33", "#10131a", 2);
  plate(c, -14, -16, 28, 30, rifle ? "#514547" : "#a33625", 6);
  for (let i = -10; i < 0; i += 4) line(c, -9, i, 9, i, "#231f22", 2);
  lamp(c, 0, 7, 2.3 + heat * 3, rifle ? "#ff2921" : "#ff9619");
  if (e.wind) {
    const hot = rifle ? "#ff1515" : "#ff6f22";
    glow(c, 0, length, 9 + heat * 25, hot + "bb");
    lamp(c, 0, length, 2 + heat ** 3 * 6, hot);
  }
  if (e.recoil >= 8) {
    const reach = (e.recoil - 7) * 7;
    polygon(c, [-6, length, 0, length + reach, 6, length], "#ffc05ebf");
    lamp(c, 0, length, 5, "#ff7325");
  }
  c.restore();
  return true;
}
