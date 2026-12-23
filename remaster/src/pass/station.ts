import type { C } from "../art.ts";
import { line, rect, polygon, disk, glow, plate } from "../art.ts";
import { aim } from "../enemies.ts";
import { fieldLeft, fieldRight } from "../hazards.ts";
import { arrivalTicks, departureTime, ease } from "../game.ts";
import { clamp } from "../model.ts";
import type { Enemy, Shot, World } from "../model.ts";
import { noise, tau } from "./effects.ts";
import { lamp, raider, sprite } from "./machines.ts";
import type { Assets } from "./machines.ts";

// Recessed power channels are flush with the deck, including the edge lanes.
export function deck(c: C) {
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side === 1 ? 0 : 1350, 0);
    c.scale(side, 1);
    for (const x of [4, 31, 84]) {
      rect(c, x, 0, 4, 516, "#090f12aa");
      rect(c, x + 4, 0, 1, 516, "#b5ccca66");
    }
    for (let y = -45; y < 510; y += 106) {
      plate(c, 7, y, 24, 102, "#343c41", 4);
      rect(c, 11, y + 4, 15, 94, "#0e171d");
      for (let n = 0; n < 16; n++)
        line(c, 12, y + 8 + n * 5.7, 25, y + 6 + n * 5.7, "#424d52", 2);
      rect(c, 40, y + 19, 31, 67, "#141a1db8");
      for (let j = 0; j < 7; j++) {
        const Y = y + 24 + j * 8;
        line(c, 42, Y + 6, 69, Y + 1, "#8e5437", 5);
        line(c, 42, Y + 5, 69, Y, "#ce8960", 1);
      }
      for (const X of [40, 69]) {
        disk(c, X, y + 8, 3, "#101b21", "#74858b");
        disk(c, X, y + 97, 3, "#101b21", "#74858b");
      }
      rect(c, 72, y + 26, 5, 50, "#131b21");
      rect(c, 73, y + 28, 3, 46, "#ffad42");
      glow(c, 74, y + 49, 35, "#fa780b65");
    }
    for (const y of [44, 441]) {
      line(c, 106, y, 310, y, "#ffba5944", 3);
      for (let j = 0; j < 5; j++)
        line(c, 113 + j * 14, y + 6, 106 + j * 14, y + 18, "#ffba5966", 7);
    }
    c.restore();
  }
  c.save();
  c.fillStyle = "#b4c0b52b";
  c.font = "800 62px Barlow, sans-serif";
  c.textAlign = "center";
  c.fillText("02", 675, 316);
  for (const x of [589, 761]) line(c, x, 270, x, 319, "#ccd4bf29", 4);
  c.restore();
}

function plating(c: C, x: number, y: number) {
  for (const dir of [-1, 1]) {
    c.save();
    c.translate(x, y);
    c.scale(dir, 1);
    polygon(
      c,
      [5, 16, 21, 5, 35, 11, 34, 24, 9, 34, 3, 30],
      "#c9c9b9",
      "#231e1c",
      3,
    );
    line(c, 7, 28, 31, 18, "#69594a", 5);
    line(c, 7, 23, 31, 13, "#faf4d8", 2);
    for (const X of [10, 28]) disk(c, X, 30 - X * 0.45, 2.1, "#221e1b");
    c.restore();
  }
}
export function stationUnit(
  c: C,
  a: Assets,
  w: World,
  e: Enemy,
  x: number,
  y: number,
) {
  const rifle = e.family === "sniper";
  if (!rifle && e.family !== "gunner") {
    raider(c, a, e, w.tick, x, y);
    if (e.hp > 1) plating(c, x, y + 35);
    return;
  }
  const shot = aim(e, e.wind ? e.mark : w.player.x, x, y);
  const heat = e.wind
    ? clamp(1 - e.wind / (rifle ? 85 * w.rules.lead : 24), 0, 1)
    : 0;
  if (rifle && e.wind) {
    line(c, shot.x, shot.y, e.mark, 556, "#ff3b291b", 6);
    line(
      c,
      shot.x,
      shot.y,
      e.mark,
      556,
      e.wind <= 10 ? "#ffd1a6" : "#ff593fba",
      1 + heat,
    );
  }
  c.save();
  c.translate(x, y + 35);
  glow(c, 6, 9, 57, "#04090eed");
  if (rifle) {
    // Bipod stays fixed while the upper receiver and muzzle track the rail.
    c.save();
    c.beginPath();
    c.rect(-35, -34, 70, 60);
    c.clip();
    sprite(c, a.units, 5, 0, 4, 70, 78);
    c.restore();
    rect(c, -6, 5, 12, 21, "#17222b");
  } else {
    c.save();
    c.rotate(-Math.PI * 0.5 * e.dir);
    sprite(c, a.units, 4, 0, 0, 67, 73);
    c.restore();
  }
  if (e.ward) plating(c, 0, 0);
  c.rotate(-Math.atan2(shot.ux, shot.uy));
  const length = rifle ? 62 : 42;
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
  c.restore();
}

// Same jagged path for the halo and core. Noise changes at 20 Hz.
function arc(
  c: C,
  x: number,
  y: number,
  X: number,
  Y: number,
  seed: number,
  spread: number,
  width: number,
) {
  const steps = Math.max(5, Math.round(Math.hypot(X - x, Y - y) / 15));
  const join = c.lineJoin;
  c.lineJoin = "round";
  const angle = Math.atan2(Y - y, X - x);
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 1; i < steps; i++) {
    const u = i / steps,
      d = spread * Math.sin(u * Math.PI);
    // Let the path bend across its direction without doubling back.
    const offset = (noise(seed + i) - 0.5) * d;
    c.lineTo(
      x + (X - x) * u - Math.sin(angle) * offset,
      y + (Y - y) * u + Math.cos(angle) * offset,
    );
  }
  c.lineTo(X, Y);
  for (const [color, mul] of [
    ["#386cff74", 6],
    ["#5cefffcc", 2.4],
    ["#f1ffff", 1],
  ] as const) {
    c.strokeStyle = color;
    c.lineWidth = width * mul;
    c.stroke();
  }
  c.lineJoin = join;
}
export function spark(c: C, s: Shot, t: number, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.rotate(-Math.atan2(s.vx, s.vy));
  const k = s.id * 504 + Math.floor(t / 3);
  glow(c, 0, 0, 38, "#12caffca");
  for (const d of [-1, 1]) {
    arc(c, 0, 4, d * 7, -40 - noise(k) * 27, k + d, 16, 1.5);
    arc(c, 0, -11, 0, 11, k - d, 32, 1.6);
  }
  disk(c, 0, 0, 12, "#0c5298", "#b0ffff", 2);
  lamp(c, 0, 0, 8, "#5dffff");
  c.restore();
}
function magnetic(c: C, w: World, x: number, active: boolean) {
  const b = w.boss!,
    left = fieldLeft(x),
    right = fieldRight(x),
    t = w.tick,
    seed = Math.floor(t / 3) * 137;
  const player = w.player.x;
  if (!active) {
    // Particles on the rail move in the direction the player is being pulled.
    for (let j = 0; j < 92; j++) {
      const u = (noise(j + 2) + t / (46 + noise(j + 8) * 40)) % 1;
      const dx = (j % 2 ? 1 : -1) * (90 + noise(j) * 1090);
      const z = x + dx * (1 - u * u),
        y = 560 + 30 * (noise(j - 99) - 0.5) - (j % 3 ? 395 * u ** 4 : 0);
      line(
        c,
        z,
        y,
        z - dx * (0.008 + 0.024 * u),
        y + (j % 3 ? 26 * u ** 3 : 0),
        "#99f6ffb0",
        1 + u,
      );
    }
    glow(c, player, 552, 80, "#37dfffa6");
    const f = ease(1 - (b.end - b.age) / 200);
    for (const edge of [left, right]) {
      line(c, edge, 513, edge, 596, "#021525", 8);
      line(c, edge, 513, edge, 596, "#7fe5ff", 3);
      line(c, edge, 516, edge + (x - edge) * f, 516, "#6cffffbf", 4);
    }
    if (b.end - b.age < 40) arc(c, x - 35, 168, x + 35, 168, seed, 55, 1.8);
    return;
  }
  // The live endpoints stay on the asymmetric collision edges.
  c.save();
  c.beginPath();
  c.rect(left, 0, right - left, 600);
  c.clip();
  const corona = c.createLinearGradient(0, 423, 0, 596);
  corona.addColorStop(0, "#068afe00");
  corona.addColorStop(0.62, "#3071fb49");
  corona.addColorStop(1, "#87ecffc9");
  c.fillStyle = corona;
  c.fillRect(left, 423, right - left, 175);
  for (const d of [-1, 1]) {
    const edge = d < 0 ? left : right;
    arc(c, x + d * 35, 165, edge, 522, seed + d, 62, 2.1);
    arc(
      c,
      x + d * 35,
      165,
      x + (edge - x) * noise(seed + d),
      541,
      seed + d * 13,
      105,
      1.2,
    );
    line(c, edge - d * 3, 514, edge - d * 3, 600, "#e2ffff", 6);
    lamp(c, edge, 523, 9, "#7ffdff");
  }
  for (let i = 0; i < 10; i++) {
    const X = left + i * 53.5;
    arc(c, X, 527, X + 53.5, 527, seed + i, 47, 1.5);
    glow(c, X, 535, 66, "#01bcff87");
  }
  arc(c, left, 578, right, 578, seed + 84, 25, 2);
  c.restore();
  if (player + 40 >= left && player - 40 <= right) {
    glow(c, player, 550, 90, "#b0fbffdb");
    arc(c, player - 39, 557, player + 39, 557, seed + 821, 110, 2);
  }
}
export function coils(
  c: C,
  a: Assets,
  w: World,
  alpha: number,
  scroll: number,
) {
  const b = w.boss,
    d = w.departure,
    t = w.tick,
    age = departureTime(w);
  const x = b ? b.px + (b.x - b.px) * alpha : d ? d.wreck - scroll : 675;
  const y = d
    ? ease(age / 64) * 11
    : b
      ? 0
      : -210 * ease((w.timer - alpha) / arrivalTicks);
  const field = b?.action === "field",
    pull = b?.action === "pull";
  if (field || pull) magnetic(c, w, x, field);
  const heat = b
    ? field || pull
      ? 1
      : clamp(1 - (b.specialAt - b.age) / 75, 0, 1)
    : 0;
  c.save();
  c.translate(x, y);
  glow(c, 8, 126, 146, "#050911e3");
  if (!d) {
    for (const s of [-1, 1]) {
      const trail = b ? s * (b.x - b.px) : 0;
      glow(c, s * 60, 112, 51, "#2ec7ff8a");
      for (let k = 0; k < 3; k++) {
        const Y = 78 + k * 20;
        line(c, s * 61, Y, s * (82 - trail * 3), Y + 6, "#33caff65", 7);
        line(c, s * 61, Y, s * (78 - trail * 2), Y + 3, "#bcf7ff", 2);
      }
    }
  }
  c.translate(0, d ? 0 : 2 * Math.sin(t * 0.12));
  c.drawImage(a.coils, -75, 0, 150, 195);
  if (d) {
    c.globalAlpha = ease(age / 60);
    for (let j = 0; j < 10; j++)
      glow(c, noise(j) * 117 - 58, 35 + noise(j + 9) * 95, 59, "#0c0a0ae2");
    for (const X of [-35, 35]) lamp(c, X, 86, 2 + noise(t + X) * 3, "#ff5012");
  } else {
    for (const s of [-1, 1]) {
      const X = s * 35,
        y = 86;
      c.save();
      c.translate(X, y);
      c.rotate(s * t * (0.04 + heat * 0.11));
      for (let j = 0; j < 6; j++) {
        c.rotate(tau / 6);
        line(c, 19, -6, 19, 5, b?.phase ? "#ff4d17" : "#ffbc65", 2.5);
      }
      c.restore();
      lamp(c, X, y, 4 + heat * 8, "#33ebff");
      if (heat) glow(c, X, y, heat * 58, "#70dfffdb");
      if (b?.phase) {
        for (let i = 0; i < 3; i++)
          line(c, s * 27, 37 + i * 6, s * 49, 31 + i * 6, "#ff401a", 3);
        lamp(c, s * 51, 37, 4 + Math.sin(t * 0.23), "#ff3212");
      }
      const firing = b?.burst && s === (b.shotIndex % 2 ? 1 : -1);
      lamp(c, X, 168, firing || field ? 8 : 3, "#38dbff");
    }
    if (b?.flash) glow(c, 0, 110, 101, "#ffdda694");
  }
  c.restore();
  if (d && age >= 76 && age < 161) {
    for (const dir of [-1, 1]) {
      const u = ease((age - 76) / (dir < 0 ? 75 : 85)),
        X = x + (w.player.x - x) * u + dir * (35 + 54 * Math.sin(u * Math.PI)),
        Y = 86 + 478 * u;
      glow(c, X, Y, 40, "#23ddffc2");
      const r = 17 - u * 9;
      disk(c, X, Y, r, "#1c3039", "#ed9550", 3);
      disk(c, X, Y, r * 0.63, "#165371", "#9ae9ff", 2);
      lamp(c, X, Y, r * 0.32, "#59eaff");
    }
  }
}
