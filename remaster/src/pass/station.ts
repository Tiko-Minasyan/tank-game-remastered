import type { C } from "../art.ts";
import { line, rect, disk, glow, plate } from "../art.ts";
import { fieldLeft, fieldRight } from "../hazards.ts";
import { arrivalTicks, departureTime, ease } from "../game.ts";
import { WIDTH, HEIGHT, RAIL, CENTER, clamp, coilCapacity } from "../model.ts";
import type { Shot, World } from "../model.ts";
import { noise, tau, layer } from "./effects.ts";
import { lamp } from "./machines.ts";
import type { Assets } from "./machines.ts";

// Recessed power channels are flush with the deck, including the edge lanes.
export function deck(c: C) {
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side === 1 ? 0 : WIDTH, 0);
    c.scale(side, 1);
    for (const x of [4, 31, 84]) {
      rect(c, x, 0, 4, RAIL - 4, "#090f12aa");
      rect(c, x + 4, 0, 1, RAIL - 4, "#b5ccca66");
    }
    for (let y = -45; y < RAIL - 10; y += 106) {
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
    for (const y of [44, RAIL - 79]) {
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
  c.fillText("02", CENTER, HEIGHT / 2 + 16);
  for (const x of [CENTER - 86, CENTER + 86])
    line(c, x, HEIGHT / 2 - 30, x, HEIGHT / 2 + 19, "#ccd4bf29", 4);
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
  // The entire pulse, including its flicker, fits the 40 px collision body.
  const k = s.id * 504 + Math.floor(t / 3);
  glow(c, 0, 0, 26, "#0089f999");
  disk(c, 0, 0, 18, "#08244ad9", "#04213b", 2);
  disk(c, 0, 0, 15, "#1673b7", "#7eefff", 2);
  for (let i = 0; i < 3; i++) {
    c.rotate(tau / 3);
    arc(c, -11, -9, 11, -9, k + i, 6, 1.1);
  }
  disk(c, 0, 0, 8, "#d5ffff", "#31dbff", 3);
  disk(c, 0, 0, 5, "#ffffff");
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
      const dx = (j % 2 ? 1 : -1) * (90 + noise(j) * (WIDTH - 260));
      const z = x + dx * (1 - u * u),
        y =
          RAIL +
          40 +
          30 * (noise(j - 99) - 0.5) -
          (j % 3 ? (RAIL + 40 - 165) * u ** 4 : 0);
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
    glow(c, player, RAIL + 32, 80, "#37dfffa6");
    const f = ease(1 - (b.end - b.age) / 200);
    for (const edge of [left, right]) {
      line(c, edge, RAIL - 7, edge, RAIL + 76, "#021525", 8);
      line(c, edge, RAIL - 7, edge, RAIL + 76, "#7fe5ff", 3);
      line(c, edge, RAIL - 4, edge + (x - edge) * f, RAIL - 4, "#6cffffbf", 4);
    }
    if (b.end - b.age < 40) arc(c, x - 35, 168, x + 35, 168, seed, 55, 1.8);
    return;
  }
  // The live endpoints stay on the asymmetric collision edges.
  c.save();
  c.beginPath();
  c.rect(left, 0, right - left, HEIGHT);
  c.clip();
  const corona = c.createLinearGradient(0, RAIL - 97, 0, RAIL + 76);
  corona.addColorStop(0, "#068afe00");
  corona.addColorStop(0.62, "#3071fb49");
  corona.addColorStop(1, "#87ecffc9");
  c.fillStyle = corona;
  c.fillRect(left, RAIL - 97, right - left, 175);
  for (const d of [-1, 1]) {
    const edge = d < 0 ? left : right;
    arc(c, x + d * 35, 165, edge, RAIL + 2, seed + d, 62, 2.1);
    arc(
      c,
      x + d * 35,
      165,
      x + (edge - x) * noise(seed + d),
      RAIL + 21,
      seed + d * 13,
      105,
      1.2,
    );
    line(c, edge - d * 3, RAIL - 6, edge - d * 3, HEIGHT, "#e2ffff", 6);
    lamp(c, edge, RAIL + 3, 9, "#7ffdff");
  }
  for (let i = 0; i < 10; i++) {
    const X = left + i * 53.5;
    arc(c, X, RAIL + 7, X + 53.5, RAIL + 7, seed + i, 47, 1.5);
    glow(c, X, RAIL + 15, 66, "#01bcff87");
  }
  arc(c, left, RAIL + 58, right, RAIL + 58, seed + 84, 25, 2);
  c.restore();
  if (player + 40 >= left && player - 40 <= right) {
    glow(c, player, RAIL + 30, 90, "#b0fbffdb");
    arc(c, player - 39, RAIL + 37, player + 39, RAIL + 37, seed + 821, 110, 2);
  }
}
// Bake the curved lattice once. A translucent center keeps the weapon
// readable, while the denser edge cells give the shield its silhouette.
let lattice: HTMLCanvasElement | undefined;
function honeycomb() {
  if (lattice) return lattice;
  const c = layer(168, 208);
  c.translate(84, 104);
  c.beginPath();
  c.ellipse(0, 0, 81, 101, 0, 0, tau);
  c.clip();
  const r = 6,
    pitch = Math.sqrt(3) * r;
  for (let j = -12; j <= 12; j++) {
    const y = j * 1.5 * r;
    for (let i = -9; i <= 9; i++) {
      const x = (i + (j & 1) * 0.5) * pitch;
      const rim = (x / 81) ** 2 + (y / 101) ** 2;
      if (rim > 1.18) continue;
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * tau) / 6;
        c.lineTo(x + 5.3 * Math.sin(a), y + 5.3 * Math.cos(a));
      }
      c.closePath();
      const tint = noise(j * 41 + i);
      c.globalAlpha = Math.min(0.94, 0.2 + 0.56 * rim ** 2 + 0.2 * tint);
      c.fillStyle =
        tint > 0.7 ? "#6af9ff" : tint > 0.34 ? "#15cfff" : "#287ceb";
      c.fill();
      c.strokeStyle = "#b0faff";
      c.lineWidth = 0.8;
      c.stroke();
    }
  }
  lattice = c.canvas;
  return lattice;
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
  const x = b ? b.px + (b.x - b.px) * alpha : d ? d.wreck - scroll : CENTER;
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
    const charge = (b?.shield ?? coilCapacity) / coilCapacity;
    const hit = (b?.shieldFlash ?? 0) / 10;
    // Discharge and hit sparks are independent of the actual shield.
    if (charge > 0) {
      c.save();
      c.translate(0, 94);
      c.scale(1 + hit * 0.055, 1 + hit * 0.055);
      c.globalAlpha = charge;
      c.drawImage(honeycomb(), -84, -104);
      c.beginPath();
      c.ellipse(0, 0, 81, 101, 0, 0, tau);
      for (const [width, color] of [
        [10, "#347dff63"],
        [4, "#18c4ff"],
        [1.8, "#ceffff"],
      ] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      }
      c.restore();
    }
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
      lamp(
        c,
        X,
        y,
        3 + charge * 5 + heat * 5 + hit * 6,
        charge || heat ? "#33ebff" : "#335675",
      );
      c.beginPath();
      c.arc(X, y, 24, -Math.PI / 2, tau * charge - Math.PI / 2);
      c.lineWidth = 3;
      c.strokeStyle = "#93f6ff";
      c.stroke();
      if (heat) glow(c, X, y, heat * 58, "#70dfffdb");
      if (b?.phase) {
        for (let i = 0; i < 3; i++)
          line(c, s * 27, 37 + i * 6, s * 49, 31 + i * 6, "#ff401a", 3);
        lamp(c, s * 51, 37, 4 + Math.sin(t * 0.23), "#ff3212");
      }
      // shotIndex has already advanced when this frame is drawn.
      const firing =
        b &&
        b.shotIndex > 0 &&
        b.nextShot - b.age > 2 &&
        s === (b.shotIndex % 2 ? -1 : 1);
      lamp(c, X, 168, firing || field ? 8 : 3, "#38dbff");
    }
    if (b?.flash) glow(c, 0, 110, 101, "#ffdda694");
  }
  c.restore();
}
