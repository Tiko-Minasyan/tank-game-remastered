import { attached, incomingCells } from "./transfer.ts";
import type { C } from "../art.ts";
import { line, rect, polygon, disk, glow, plate } from "../art.ts";
import type { World, Enemy, Shot } from "../model.ts";
import { WIDTH, RAIL, CENTER, clamp, shieldCap } from "../model.ts";
import { arrivalTicks, departureTime, ease } from "../game.ts";
import { windup, rush } from "../enemies.ts";
import { noise } from "./effects.ts";
export type Assets = {
  units: HTMLImageElement;
  pursuer: HTMLImageElement;
  bridge: HTMLImageElement;
  station: HTMLImageElement;
  coils: HTMLImageElement;
};
const regions = [
  [42, 5, 449, 460],
  [575, 4, 392, 493],
  [1084, 1, 410, 473],
  [26, 510, 478, 493],
  [529, 505, 483, 510],
  [1090, 484, 395, 534],
];
export function sprite(
  c: C,
  atlas: HTMLImageElement,
  i: number,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const [a, b, w, h] = regions[i],
    s = atlas.width / 1536;
  c.drawImage(
    atlas,
    a * s,
    b * s,
    w * s,
    h * s,
    x - width * 0.5,
    y - height * 0.5,
    width,
    height,
  );
}
function shadow(c: C, x: number, y: number, w: number, h: number) {
  c.save();
  c.translate(x + 7, y + 9);
  c.scale(w, h);
  glow(c, 0, 0, 1, "#0b1828ed");
  glow(c, 0, 0, 0.84, "#0b1725c2");
  c.restore();
}
export function lamp(c: C, x: number, y: number, r: number, color: string) {
  glow(c, x, y, r * 5, color + "c2");
  disk(c, x, y, r, color);
  disk(c, x, y, r * 0.58, "#fff9de");
}
export function slats(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.rect(-w / 2, 0, w, h);
  c.clip();
  for (let i = -10 + (((t % 10) + 10) % 10); i < h; i += 10) {
    line(c, -w / 2, i, w / 2, i, "#090c0dd1", 2);
    line(c, -w / 2, i + 2, w / 2, i + 2, "#eff6ff62", 1);
  }
  c.restore();
}
export function railgun(c: C, a: Assets, w: World, x: number, alpha: number) {
  const p = w.player,
    t = w.tick,
    l = 9 - p.recoil + alpha,
    recoil = l >= 0 ? Math.max(0, 1 - l / 11) ** 2 : 0;
  shadow(c, x, RAIL + 33, 93, 60);
  c.save();
  c.translate(x, RAIL + 33);
  for (const s of [-1, 1]) {
    rect(c, -51, s * 22 - 6, 102, 12, "#0d151f");
    for (const d of [-1, 1]) {
      const X = d * 45,
        Y = s * 22;
      disk(c, X, Y, 9, "#25303e", "#000b", 2);
      disk(c, X, Y, 6, "#899099", "#3f4348", 2);
      line(
        c,
        X,
        Y,
        X + Math.sin(-x / 9) * 5,
        Y + Math.cos(-x / 9) * 5,
        "#15191f",
        3,
      );
    }
  }
  if (p.boosting) {
    const side = Math.sign(p.px - p.x);
    for (const dy of [-15, 15]) {
      glow(c, side * 40, dy, 37, "#0efaff");
      polygon(
        c,
        [
          side * 38,
          dy - 5,
          side * (85 + 16 * Math.sin(t * 2)),
          dy,
          side * 38,
          dy + 5,
        ],
        "#92ffffb2",
      );
    }
  }
  // Keep carriage still on the rails. Recoil the inner cannon independently.
  const tile = (a1: number, b1: number, w: number, h: number, off: number) => {
    const z = a.units.width / 1536,
      d = 0.226;
    c.drawImage(
      a.units,
      a1 * z,
      b1 * z,
      w * z,
      h * z,
      (a1 - 267) * d,
      (b1 - 285) * d + off,
      w * d,
      h * d,
    );
  };
  tile(43, 115, 186, 346, 0);
  tile(307, 115, 185, 346, 0);
  tile(229, 6, 78, 455, 10 * recoil);
  lamp(c, 0.5, 4 + 10 * recoil, 3.8, "#27f3ff");
  const age = departureTime(w);
  attached(c, w.level, age, w.player.heavy);
  if (w.level > 1 || age >= 120) {
    const k = w.level > 1 ? 1 : ease((age - 120) / 40);
    if (k > 0) {
      c.save();
      c.globalAlpha = k;
      const y = 13 + (1 - k) * 22;
      plate(c, -15, y, 30, 16, "#19343e", 3);
      for (let j = 0; j < 5; j++) rect(c, j * 5 - 11, y + 3, 3, 10, "#ffc767");
      c.restore();
    }
  }
  if (p.grace > 0) disk(c, 0, 0, 50, "#ffffff20", "#fff", 2);
  const installing = age >= 161;
  const cap = shieldCap(installing ? w.level + 1 : w.level);
  if (cap) {
    const charge =
      (p.shield + (cap - shieldCap(w.level)) * ease((age - 161) / 22)) / cap;
    const pulse = p.shieldPulse / 10;
    if (charge > 0)
      for (const d of [-1, 1]) lamp(c, 35 * d, 11, 2 + charge * 4, "#48f4ff");
    if (charge > 0 || pulse) {
      c.save();
      c.globalAlpha = Math.min(1, 0.13 + charge * 0.7 + pulse);
      c.beginPath();
      c.ellipse(0, 1, 47, 41, 0, -Math.PI / 2 - 1.86, -Math.PI / 2 + 1.86);
      c.strokeStyle = "#1f9ee299";
      c.lineWidth = 6 + pulse * 5;
      c.stroke();
      c.strokeStyle = "#a3fbff";
      c.lineWidth = 1 + charge + pulse * 2;
      c.stroke();
      if (pulse) glow(c, 0, -12, 64 * pulse, "#8bedffe0");
      c.restore();
    }
  }
  c.restore();
}
export function rail(c: C, snow = true) {
  rect(c, 0, RAIL - 7, WIDTH, 87, "#111e28");
  for (let x = 0; x < WIDTH; x += 32) {
    rect(c, x + 2, RAIL - 2, 26, 82, "#25303a");
    rect(c, x + 5, RAIL + 1, 4, 59, "#18202b");
    line(c, x + 29, RAIL - 2, x + 29, RAIL + 78, "#46505a", 2);
  }
  for (const y of [RAIL - 6, RAIL + 11, RAIL + 55, RAIL + 76]) {
    rect(c, 0, y - 4, WIDTH, 10, "#0d131c");
    rect(c, 0, y - 4, WIDTH, 5, "#727c80");
    rect(c, 0, y - 5, WIDTH, 2, "#b2bdc4");
    for (let x = 0; x < WIDTH; x += 62) {
      rect(c, x, y - 5, 9, 8, "#2d363a");
      rect(c, x + 2, y - 5, 6, 3, "#7e888e");
    }
  }
  for (let x = 0; x < WIDTH; x += 106) {
    rect(c, x, RAIL + 21, 104, 27, "#36434c");
    rect(c, x, RAIL + 22, 104, 2, "#64717a");
    rect(c, x + 3, RAIL + 27, 98, 18, "#1e2d36");
    rect(c, x + 9, RAIL + 32, 85, 6, "#2e3b43");
    rect(c, x + 47, RAIL + 33, 10, 3, "#efaf55");
    for (let j = 0; j < 6; j++) {
      const X = x + 13 + j * 15;
      polygon(
        c,
        [X, RAIL - 1, X + 9, RAIL - 1, X + 4, RAIL + 6, X - 5, RAIL + 6],
        "#d8a54d",
      );
    }
  }
  // Embrasures and lit bunker windows just behind the moving carriage.
  for (let x = 0; x < WIDTH; x += 90) {
    plate(c, x + 1, RAIL + 60, 87, 18, "#424e54", 3);
    rect(c, x + 8, RAIL + 64, 67, 9, "#0a151d");
    for (let j = 0; j < 7; j++)
      rect(c, x + 11 + j * 9, RAIL + 66, 6, 4, j === 3 ? "#ffcd7c" : "#54798c");
    rect(c, x + 79, RAIL + 64, 4, 9, "#162634");
  }
  if (snow)
    for (let n = 0; n < 960; n++) {
      const x = noise(n) * WIDTH,
        j = noise(n + 1245);
      disk(c, x, RAIL - 11 - j * 3, noise(n + 13) * 3.8, "#d2deeda3");
    }
}
export function round(c: C, s: Shot, x: number, y: number) {
  if (s.type === "pulse") {
    const start = Math.max(155, y - s.h / 2),
      end = y + s.h / 2;
    if (end > start) {
      line(c, x, start, x, end, "#ff356263", 27);
      line(c, x, start, x, end, "#fd144d", s.w);
      line(c, x, start, x, end, "#ffebf3", 5);
      glow(c, x, end, 23, "#ff517cba");
    }
    return;
  }
  const player = s.friendly,
    heavy = s.type === "heavy",
    r = s.w * 0.5;
  const col = heavy ? "#30ecff" : player ? "#ffce70" : "#ff4c19";
  c.save();
  c.translate(x, y);
  c.rotate(-Math.atan2(s.vx, s.vy));
  const len = s.type === "sniper" ? 158 : player ? 67 : 44;
  const g = c.createLinearGradient(0, -len, 0, 5);
  g.addColorStop(0, col + "00");
  g.addColorStop(1, col + "ee");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -len);
  c.lineTo(-r * 0.5, 0);
  c.lineTo(r * 0.5, 0);
  c.fill();
  glow(c, 0, 0, r * 2.8, col + "c2");
  const h = s.h * 0.42;
  // A dark sabot, hot nose and contrasting tracer show direction even in snow.
  c.scale(r, h);
  polygon(
    c,
    [
      -0.64, -0.81, -0.62, 0.34, -0.26, 0.91, 0, 1.04, 0.26, 0.91, 0.62, 0.34,
      0.64, -0.81,
    ],
    "#140f10",
  );
  polygon(c, [-0.46, -0.72, -0.44, 0.3, 0, 0.95, 0.44, 0.3, 0.46, -0.72], col);
  polygon(
    c,
    [-0.28, -0.8, -0.26, 0.31, 0, 0.8, 0.24, 0.31, 0.24, -0.8],
    "#fff6cf",
  );
  rect(c, -0.6, -0.65, 1.2, 0.18, "#311f19");
  rect(c, -0.54, -0.63, 1.08, 0.065, "#ffd28a");
  glow(c, 0, -0.84, 0.64, col + "b2");
  c.restore();
}
export function raider(
  c: C,
  a: Assets,
  e: Enemy,
  t: number,
  x: number,
  y: number,
) {
  const armed = e.family === "armed",
    quick = e.family === "sprinter",
    charging = quick && e.age >= windup && e.age < rush,
    fast = quick && e.age >= rush;
  c.save();
  c.translate(x, y + e.h / 2);
  c.scale(e.w / 70, e.h / 70);
  shadow(c, 0, -3, 54, 63);
  if (quick || armed) {
    // Narrow swept stabilizers and twin exposed thrusters distinguish rushers
    // before they brake and spool up.
    for (const d of [-1, 1]) {
      const k = charging ? ease((e.age - windup) / 24) : fast ? 1 : 0;
      const x = d * 21;
      polygon(
        c,
        [d * 16, -7, d * (28 + k * 6), -35, d * (31 + k * 3), 14, d * 15, 25],
        "#9f4a16",
        "#201711",
        2,
      );
      plate(c, x - 8, -34 - k * 6, 16, 42, "#433d3b", 3);
      rect(c, x - 6, -30 - k * 6, 12, 26, "#e9861d");
      for (let j = 0; j < 4; j++)
        line(c, x - 6, -28 + j * 6, x + 6, -28 + j * 6, "#582f12", 2);
      if (armed) {
        // Short steady jets at cruising speed. Only sprinters spool up.
        const length = 12 + 7 * noise(t * 0.5 + e.id + d);
        plate(c, x - 7, -36, 14, 7, "#4a3631", 2);
        polygon(c, [x - 6, -35, x, -35 - length, x + 6, -35], "#ff6015");
        polygon(c, [x - 4, -35, x, -30 - length, x + 4, -35], "#fff198");
        lamp(c, x, -35, 3.5, "#ff9222");
      } else if (k > 0) {
        const r = fast ? 8 : k * 10;
        lamp(c, x, -33 - k * 6, r, "#ff6a0a");
        if (fast) {
          const top = -76 - 13 * noise(t);
          polygon(c, [x - 6, -38, x, top, x + 6, -38], "#ff7822e3");
          polygon(c, [x - 4, -39, x, top + 10, x + 4, -39], "#fff2ae");
        }
      }
    }
    sprite(c, a.units, 1, 0, charging ? 2 * Math.sin(t) : 0, 47, 73);
    for (const s of [-1, 1]) slats(c, s * 18, -21, 8, 30, -y);
    if (charging) glow(c, 0, 2, 47, "#ff6d16" + (t % 8 < 4 ? "e8" : "80"));
  } else {
    sprite(c, a.units, 1, 0, 0, 68, 75);
    for (const d of [-1, 1]) slats(c, d * 26, -22, 11, 33, -y);
  }
  if (armed) {
    // The center cradle accepts the recoil mount instead of a nose charge.
    plate(c, -13, -28, 26, 44, "#5b211b", 6);
    for (const d of [-1, 1]) {
      plate(c, d * 10 - 4, -22, 8, 26, "#cb5626", 2);
      rect(c, d * 10 - 2, -18, 4, 12, "#ffd170");
    }
    c.restore();
    return;
  }
  // Exposed breach charge in a dark cradle. A fuse, twin retaining
  // collars and a shaped copper nose stay visible between the tracks.
  plate(c, -12, -27, 24, 47, "#362727", 6);
  const shell = c.createLinearGradient(-9, 0, 9, 0);
  for (const [p, col] of [
    [0, "#491612"],
    [0.28, "#ee6537"],
    [0.44, "#ff9d57"],
    [0.62, "#ba341d"],
    [1, "#511f1a"],
  ] as const)
    shell.addColorStop(p, col);
  if (e.formation && e.family === "runner") {
    const gold = c.createLinearGradient(-9, 0, 9, 0);
    ["#553811", "#e2a323", "#ffe882", "#b17b14", "#553512"].forEach((v, i) =>
      gold.addColorStop(i / 4, v),
    );
    c.fillStyle = gold;
  } else c.fillStyle = shell;
  c.beginPath();
  c.roundRect(-9, -20, 18, 35, 6);
  c.fill();
  polygon(c, [-9, 10, 9, 10, 5, 20, 0, 25, -5, 20], "#be613a", "#351613", 2);
  line(c, -5, 12, 0, 22, "#ffb869", 2);
  for (const j of [-16, 6]) {
    rect(c, -11, j, 22, 6, "#1d1918");
    rect(c, -10, j + 1, 20, 3, "#d39a47");
    rect(c, -6, j + 1, 6, 2, "#fff0ac");
  }
  rect(c, -4, -27, 8, 7, "#9a9993");
  lamp(c, 0, -3, 3.1, quick ? "#ffac2d" : "#ff3814");
  c.restore();
}

export function pursuer(
  c: C,
  a: Assets,
  w: World,
  alpha: number,
  scroll: number,
) {
  const b = w.boss,
    d = w.departure,
    age = departureTime(w),
    t = w.tick;
  const enter = 1 - (w.timer - alpha) / arrivalTicks;
  const x = b
    ? b.px + (b.x - b.px) * alpha
    : d
      ? d.wreck - scroll
      : -105 + (CENTER + 105) * ease(enter);
  const motion = b ? b.x - b.px : d ? 0 : 5;
  const surge = b?.action === "surge",
    rage = b?.phase === 1;
  const wind = b ? clamp(1 - (b.fireAt - b.age) / 12, 0, 1) : 0;
  const throttle = surge
    ? 1
    : b
      ? clamp(1 - (b.specialAt - b.age) / 35, 0, 1)
      : 0;
  const kick = d
    ? ease(age / 65) * 18
    : b
      ? b.previousKick + (b.kick - b.previousKick) * alpha
      : 0;
  const img = a.pursuer;
  c.save();
  c.translate(x, 0);
  shadow(c, 0, 65, 130, 94);
  if (d) c.translate(Math.sin(t * 1.2) * 3 * (1 - ease(age / 60)), 0);
  // The long axis of each chain runs left-right. The gun always faces the rail.
  const piece = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    offset = 0,
  ) => {
    c.drawImage(
      img,
      sx * img.width,
      sy * img.height,
      sw * img.width,
      sh * img.height,
      -76 + sx * 152,
      sy * 194 - offset,
      sw * 152,
      sh * 194,
    );
  };
  piece(0, 0, 1, 0.418);
  piece(0, 0.418, 0.449, 0.582);
  piece(0.551, 0.418, 0.449, 0.582);
  for (const y of [12, 108]) {
    c.save();
    c.translate(0, y);
    c.beginPath();
    c.rect(-66, -8, 132, 16);
    c.clip();
    for (let xx = -78 + (((-x % 10) + 10) % 10); xx <= 70; xx += 10) {
      line(c, xx, -8, xx, 8, "#0b0c11bb", 2.8);
      line(c, xx + 2, -7, xx + 2, 7, "#b4b8bc95", 1.5);
    }
    c.restore();
  }
  if (!d) {
    for (const dy of [37, 60, 84]) {
      const heat = throttle * 0.6 + (rage ? 0.4 : 0.08),
        X = motion > 0 ? -64 : 64;
      lamp(c, X, dy, 2.1 + heat * 2, rage ? "#ff3210" : "#ff8312");
      if (throttle) {
        const L = X * (1 + throttle * (0.4 + 0.3 * noise(t + dy)));
        polygon(c, [X, dy - 3, L, dy, X, dy + 3], "#ffc575c4");
      }
    }
    if (rage) {
      for (const s of [-1, 1]) {
        line(c, s * 33, 32, s * 42, 57, "#ff4814", 4);
        lamp(c, s * 36, 48, 4 + Math.sin(t * 0.24), "#ff230a");
      }
      glow(c, 0, 48, 69, "#ff2d005c");
    }
  }
  c.save();
  c.translate(0, 72);
  if (d) c.rotate(-0.52 * ease((age - 24) / 55));
  c.translate(0, -72);
  piece(0.449, 0.417, 0.102, 0.583, kick);
  if (wind) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = wind;
    glow(c, 0, 165, 52, "#ff3100");
    line(c, 0, 103, 0, 184, "#ff3503", 9);
    lamp(c, 0, 187, 3 + wind * 6, "#ff2a00");
    c.restore();
  }
  c.restore();
  if (!b && !d) incomingCells(c, 1);
  if (b?.flash) glow(c, 0, 65, 80, "#ffdda694");
  if (d) {
    c.globalAlpha = ease(age / 60);
    for (let j = 0; j < 9; j++)
      glow(c, noise(j) * 98 - 49, 30 + noise(j + 7) * 65, 46, "#100c0be2");
    for (let j = 0; j < 6; j++)
      lamp(
        c,
        noise(j) * 81 - 40,
        noise(j + 17) * 85 + 21,
        1 + noise(t + j) * 2,
        "#f7551b",
      );
  }
  c.restore();
}
