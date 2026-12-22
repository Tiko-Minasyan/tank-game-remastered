import type { C } from "../art.ts";
import { line, disk, rect, glow, polygon } from "../art.ts";
import type { Enemy, Part } from "../model.ts";
import { clamp } from "../model.ts";
import { pulse, defense } from "../field.ts";
import { smooth } from "./mission.ts";
import type { Mission } from "./mission.ts";
import { tau, noise } from "./effects.ts";

export type Assets = {
  pass: HTMLImageElement;
  siege: HTMLImageElement;
  units: HTMLImageElement;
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
function slats(c: C, x: number, y: number, w: number, h: number, t: number) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.rect(-w / 2, 0, w, h);
  c.clip();
  for (let i = -9 + (t % 9); i < h; i += 9) {
    line(c, -w / 2, i, w / 2, i, "#090c0dd1", 2);
    line(c, -w / 2, i + 2, w / 2, i + 2, "#eff6ff62", 1);
  }
  c.restore();
}
export function vehicle(
  c: C,
  a: Assets,
  e: Enemy,
  t: number,
  x: number,
  y: number,
) {
  const hover = e.family === "drone",
    i = hover
      ? 3
      : e.family === "launcher"
        ? 2
        : e.family === "sniper"
          ? 5
          : e.family === "runner"
            ? 1
            : 4;
  shadow(c, x, y + (hover ? 13 : 0), e.w * 0.94, e.h * 0.8);
  c.save();
  c.translate(x, y - (hover ? 9 + 3 * Math.cos(t / 10) : 0));
  const width = hover ? 76 : e.w + 6,
    h = hover ? 74 : i === 5 ? 95 : i === 1 ? 85 : 80;
  sprite(c, a.units, i, 0, 0, width, h);
  if (hover) {
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        const X = dx * 23,
          Y = dy * 22;
        c.save();
        c.translate(X, Y);
        c.rotate(t * 0.44 * dx * dy);
        for (let n = 0; n < 4; n++) {
          c.rotate(tau / 4);
          line(c, 1, 0, 10, 2, "#d4eaff83", 2.7);
        }
        c.restore();
      }
    lamp(c, 0, 0, 5, "#348bff");
  } else {
    if (i === 1 || i === 4)
      for (const dir of [-1, 1]) slats(c, dir * width * 0.38, -19, 11, 37, e.y);
    if (i === 1) lamp(c, 0, 0, 3, "#f43c14");
    if (e.family === "armed") {
      line(c, 0, 3, 0, 37, "#191c20", 12);
      line(c, -2, 3, -2, 38, "#827f79", 4);
      line(c, -5, 35, 5, 35, "#212027", 7);
    }
    if (e.family === "guard" && e.guarded)
      line(c, -30, 29, 30, 29, "#ffd25f", 4);
    if (i === 5 && e.wind)
      lamp(c, 0, 1, 4 + 1.5 * Math.cos(t * 0.3), "#ff270a");
  }
  // The convoy uses at most one extra layer. Shoulder plates fall off on
  // health damage. A broken drone ward leaves the plates in place.
  if (e.tier && e.hp > 1)
    for (const side of [-1, 1]) {
      const x = side * width * 0.32;
      const plate = [x - 8, -20, x + 8, -20, x + 8, -7, x + 3, -2, x - 8, -2];
      polygon(c, plate, "#544b44", "#161519", 1.7);
      line(c, x - 7, -18, x + 7, -18, "#c6b7a8", 2);
      line(c, x - 6, -10, x + 6, -10, "#ffb543", 3);
      disk(c, x - 4, -5, 1.3, "#171619");
    }
  if (e.tier) {
    for (let j = 0; j < e.hp; j++) {
      const dx = (j - (e.hp - 1) / 2) * 12;
      rect(c, dx - 6, -h / 2 - 7, 12, 7, "#141b22");
      rect(c, dx - 5, -h / 2 - 6, 10, 4, j ? "#ffc359" : "#ff6e39");
    }
  }
  if (e.flash) glow(c, 0, 0, 46, "#ffdb8190");
  c.restore();
  if (e.transfer) {
    pulse(c, e, t, x, y);
    const q = (t - e.transfer.at) / 30;
    if (q >= 0 && q < 1 && e.ward) {
      c.save();
      c.globalAlpha = 1 - q;
      disk(c, x, y, (e.w * 0.5 + 12) * q, "#60dfff22", "#91eaff", 4);
      c.restore();
    }
  }
  if (e.ward) {
    c.save();
    c.translate(x, y);
    const r = e.w * 0.5 + 12;
    glow(c, 0, 0, r * 1.5, "#1687ff66");
    for (let j = 0; j < 6; j++) {
      c.rotate(tau / 6);
      c.beginPath();
      c.arc(0, 0, r, -0.45, 0.45);
      c.strokeStyle = "#1251af";
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = "#70edff";
      c.lineWidth = 3;
      c.stroke();
    }
    c.restore();
  } else if (e.guarded) defense(c, e, x, y);
}
export function railgun(c: C, a: Assets, m: Mission, t: number, x: number) {
  const p = m.w.player,
    l = t - m.lastFire,
    recoil = l >= 0 ? Math.max(0, 1 - l / 11) ** 2 : 0;
  shadow(c, x, 553, 93, 60);
  c.save();
  c.translate(x, 558);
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
        X + Math.sin(x * 0.18) * 5,
        Y + Math.cos(x * 0.18) * 5,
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
  if (p.shield > 0) {
    c.beginPath();
    c.arc(0, 0, 52, -2.67, -0.47);
    c.lineWidth = 2;
    c.strokeStyle = "#a3fbffcc";
    c.stroke();
    if (p.hurt > 0) disk(c, 0, 0, 52, "#9dfbff41", "#8efcff", 3);
  }
  c.restore();
}
function module(
  c: C,
  a: Assets,
  p: Part,
  t: number,
  on: boolean,
  primed: boolean,
  powerAt: number,
) {
  const X = p.x,
    Y = p.y + 58;
  const active = on || primed,
    col = primed
      ? "#ffb045"
      : p.name === "escort"
        ? "#3cbcff"
        : p.name === "trap"
          ? "#ca80ff"
          : "#ff5125";
  c.save();
  c.translate(X, Y);
  shadow(c, -5, -5, 48, 48);
  if (!p.hp) {
    glow(c, 0, 0, 56, "#100704");
    disk(c, 0, 0, 24, "#110d0ae0", "#2c2723", 3);
    for (let j = 0; j < 19; j++) {
      const u = noise(j) * tau,
        v = 14 + noise(j + 6) * 11;
      disk(c, Math.cos(u) * v, Math.sin(u) * v, 1.7, "#ff6c1f");
    }
    c.restore();
    return;
  }
  c.save();
  c.rotate(Math.PI * 0.25);
  rect(c, -25, -25, 50, 50, "#282e36");
  c.strokeStyle = "#050a12";
  c.lineWidth = 2;
  c.strokeRect(-25, -25, 50, 50);
  c.restore();
  disk(c, 0, 0, 29, "#101519", "#818488", 3);
  if (p.name === "rocket") {
    for (const d of [-1, 1])
      for (const y of [-13, 9]) {
        const x = d * 11;
        rect(c, x - 8, y - 10, 16, 23, "#444148");
        rect(c, x - 6, y - 9, 12, 20, "#0b151b");
        polygon(
          c,
          [x - 5, y - 8, x + 5, y - 8, x + 5, y + 4, x, y + 11, x - 5, y + 4],
          active ? "#ff772d" : "#763b2b",
          "#130c0a",
        );
        line(c, x - 2, y - 7, x - 2, y + 4, "#ffca90", 2);
      }
    // Retract both leaves under the housing as power reaches the rack.
    const opening = active ? smooth((t - powerAt + 50) / 46) : 0;
    if (opening < 1) {
      c.save();
      c.beginPath();
      c.arc(0, 0, 28, 0, tau);
      c.clip();
      for (const s of [-1, 1]) {
        const dx = s * (12 + 26 * opening);
        rect(c, dx - 11, -23, 22, 46, "#303036");
        slats(c, dx, -22, 21, 43, 1);
        line(c, dx - s * 9, -21, dx - s * 9, 21, "#a07748", 2);
      }
      c.restore();
    }
  } else if (p.name === "escort") {
    for (const d of [-1, 1])
      for (const y of [-13, 13]) disk(c, d * 14, y, 9, "#0f1d2a", "#787e87", 3);
    sprite(c, a.units, 3, 0, 0, 57, 57);
    if (!active) disk(c, 0, 0, 29, "#2b262d80");
  } else if (p.name === "auxiliary") {
    for (let i = -1; i <= 1; i++) {
      const x = i * 12;
      line(c, x, -5, x, 42, "#0d1117", 11);
      line(c, x - 2, -5, x - 2, 42, "#b5aa99", 3);
      rect(c, x - 6, 31, 12, 9, "#343337");
    }
    rect(c, -21, -16, 42, 28, "#3c4248");
    slats(c, 0, -14, 39, 22, 0);
  } else {
    for (const d of [-1, 1]) {
      line(c, d * 13, -19, d * 13, 19, "#635b56", 13);
      for (let y = -14; y <= 14; y += 7)
        line(
          c,
          d * 13 - 7,
          y,
          d * 13 + 7,
          y,
          active ? "#da92ff" : "#21242e",
          4,
        );
    }
  }
  if (active) {
    c.rotate(t * 0.035);
    for (let j = 0; j < 3; j++) {
      c.rotate(tau / 3);
      c.beginPath();
      c.arc(0, 0, 33, 0.05, 1.76);
      c.strokeStyle = col;
      c.lineWidth = 3;
      c.stroke();
    }
    c.rotate(-t * 0.035);
    lamp(c, 0, 0, 4, col);
  }
  c.restore();
}
export function fortress(
  c: C,
  a: Assets,
  m: Mission,
  t: number,
  alpha: number,
) {
  const b = m.hull!,
    f = b.fort!,
    x = b.x,
    y = b.y,
    dead = m.won,
    age = t - m.w.tick;
  const wobble = dead ? Math.sin(age * 0.4) * Math.min(6, age * 0.15) : 0;
  c.save();
  c.translate(wobble + (b.px - x) * (1 - alpha), (b.py - y) * (1 - alpha));
  shadow(c, x, y + 95, 573, 157);
  const recoil = Math.max(0, 1 - (t - m.shotAt) / 9) ** 2;
  const section = (sx: number, sy: number, sw: number, sh: number, dy = 0) => {
    const s = a.siege.width / 2172;
    c.drawImage(
      a.siege,
      sx * s,
      sy * s,
      sw * s,
      sh * s,
      x + (sx - 1086) * 0.38,
      y + sy * 0.3 + dy,
      sw * 0.38,
      sh * 0.3,
    );
  };
  section(0, 0, 2172, 408);
  section(0, 408, 1020, 316);
  section(1152, 408, 1020, 316);
  section(1020, 408, 132, 316, -14 * recoil);
  for (const p of f.fixed) {
    const d = Math.sign(p.offset);
    if (p.name === "engine") {
      for (const s of [-1, 1]) {
        slats(
          c,
          p.x + s * 21,
          y + 36,
          26,
          116,
          p.hp ? b.y * 2 + Math.abs(b.x - 675) * 0.44 : 1,
        );
      }
      if (!p.hp) {
        glow(c, p.x, y + 88, 78, "#0d0c0bf0");
        for (let j = 0; j < 6; j++)
          lamp(
            c,
            p.x - 17 + noise(j) * 33,
            y + 53 + noise(j + 21) * 63,
            1.5 + noise(t + j),
            "#ff4b19",
          );
      } else {
        for (let j = 0; j < 4; j++)
          line(
            c,
            p.x - 8,
            y + 29 + j * 6,
            p.x + 8,
            y + 29 + j * 6,
            "#ff9e4c",
            2,
          );
        const q = t - m.chargeAt;
        if (q >= 0 && q < 115)
          for (let j = 0; j < 3; j++) {
            const sy = y + 161 + ((t * 0.8 + j * 14) % 42);
            line(c, p.x - 15, sy, p.x, sy + 8, "#2b130bed", 7);
            line(c, p.x + 15, sy, p.x, sy + 8, "#2b130bed", 7);
            line(c, p.x - 15, sy, p.x, sy + 8, "#ffb941", 3);
            line(c, p.x + 15, sy, p.x, sy + 8, "#ffb941", 3);
          }
      }
    } else if (p.name === "door") {
      const active = m.door === p;
      const open = active ? smooth((t - m.doorStart) / 65) : 0;
      if (active || !p.hp) {
        rect(c, p.x - 24, y + 90, 48, 68, "#090d10");
        if (!p.hp) {
          glow(c, p.x, y + 126, 54, "#1a0d06f2");
          for (let j = 0; j < 8; j++) {
            const x = p.x - 21 + 6 * j,
              edge = y + 95 + noise(j) * 19;
            line(c, x, y + 90, x, edge, "#373337", 5);
            line(c, x - 2, y + 90, x - 2, edge, "#74625a", 1);
            if (j % 3 === 0) lamp(c, x, edge, 1.1 + noise(j + t), "#ff590a");
          }
          for (const side of [-1, 1])
            line(
              c,
              p.x + side * 21,
              y + 148,
              p.x + side * 21,
              y + 93,
              "#67514e",
              3,
            );
        }
        if (active) {
          c.save();
          c.beginPath();
          c.rect(p.x - 25, y + 90, 50, 66);
          c.clip();
          sprite(c, a.units, b.phase ? 4 : 1, p.x, y + 80 + open * 43, 44, 58);
          section(d < 0 ? 300 : 1748, 310, 124, 222, -65 * open);
          c.restore();
          for (const side of [-1, 1]) {
            lamp(
              c,
              p.x + side * 27,
              y + 124,
              3 + Math.sin(t * 0.24),
              "#ff9c1e",
            );
            line(
              c,
              p.x + side * 26,
              y + 160,
              p.x + side * 26,
              y +
                160 -
                65 * clamp((m.doorEnd - t) / (m.doorEnd - m.doorStart), 0, 1),
              "#ffba53",
              4,
            );
          }
          for (let n = 0; n < 2; n++) {
            const Y = y + 170 + ((t * 0.65 + n * 17) % 34);
            polygon(
              c,
              [
                p.x - 12,
                Y,
                p.x,
                Y + 6,
                p.x + 12,
                Y,
                p.x + 12,
                Y + 6,
                p.x,
                Y + 13,
                p.x - 12,
                Y + 6,
              ],
              "#ffb451",
              "#171519",
              2,
            );
          }
        }
      }
    }
  }
  for (const p of f.bays) {
    const active =
      !dead && p.hp > 0 && f.routing.includes(p.id) && m.w.tick < f.powerEnd;
    if (active) {
      const k = clamp(1 - (f.powerAt - t) / 72, 0, 1);
      const end = x + (p.x - x) * k;
      line(c, x, y + 75, p.x, y + 75, "#2d1d12", 8);
      line(c, x, y + 75, end, y + 75, "#ffbb55", 3);
      for (let i = 0; i < 4; i++)
        lamp(
          c,
          x + (end - x) * ((t * 0.014 + i * 0.25) % 1),
          y + 75,
          2,
          "#ff9f30",
        );
    }
    module(
      c,
      a,
      p,
      t,
      active && t >= f.powerAt,
      active && t < f.powerAt,
      f.powerAt,
    );
  }
  const wind = clamp(1 - (b.fireAt - b.age) / 36, 0, 1);
  if (!dead) {
    c.save();
    c.globalCompositeOperation = "lighter";
    glow(c, x, y + 85, 50 + wind * 29, "#ff550a8f");
    for (let i = 0; i < 3; i++) {
      const u = t * (0.017 + 0.04 * wind) + (tau * i) / 3;
      lamp(
        c,
        x + Math.cos(u) * 34,
        y + 87 + Math.sin(u) * 27,
        2.2 + wind,
        "#ff9c18",
      );
    }
    if (wind > 0) glow(c, x, y + 206, wind * 53, "#ff640c");
    c.restore();
    for (const p of [...f.fixed, ...f.bays]) {
      if (!p.hp) continue;
      if (p.flash) glow(c, p.x, p.y + 55, 54, "#ffdf88aa");
      if (
        p.name !== "core" &&
        (p.hp < p.max ||
          p.name === "engine" ||
          p === m.door ||
          f.routing.includes(p.id))
      ) {
        const Y = y + (p.name === "door" || p.name === "engine" ? 151 : 119);
        for (let j = 0; j < p.max; j++) {
          const X = p.x + (j - p.max / 2) * 9;
          rect(c, X - 1, Y - 2, 10, 8, "#12191e");
          rect(c, X, Y, 7, 4, j < p.hp ? "#ffbb61" : "#544332");
        }
      }
    }
  } else {
    c.save();
    c.globalCompositeOperation = "source-atop";
    glow(c, x, y + 83, 415, "#0a0d11ac");
    c.restore();
  }
  c.restore();
}
