import type { C } from "../art.ts";
import { disk, glow, line, plate, rect, polygon } from "../art.ts";
import { RAIL, WIDTH, HEIGHT, clamp, specialCooldown } from "../model.ts";
import type { World, Boss } from "../model.ts";
import { departureTime, ease } from "../game.ts";
import { layer, noise } from "./effects.ts";

// Source and destination use the same part. Coordinates on the wreck are
// relative to its pivot. On the rail they are relative to the carriage.
const mounts = [
  null,
  { x: 56, y: 60, dx: 42, dy: 0, scale: 1.32 },
  { x: 35, y: 86, dx: 35, dy: 11, scale: 2.3 },
  { x: 53, y: 89, dx: 17, dy: -15, scale: 1.68 },
  { x: 44, y: 62, dx: 25, dy: -2, scale: 1.65 },
];
export function sweeperCharge(b: Boss, side: number) {
  const sweep = side < 0;
  if (b.action !== "patrol") {
    const firing = sweep ? ["seek", "return", "sweep"] : ["align", "barrage"];
    return firing.includes(b.action) ? 1 : 0;
  }
  const due = sweep ? b.specialAt : b.arcAt;
  if (!Number.isFinite(due) || (!sweep && !b.phase)) return 0;
  return clamp(
    (b.age - b.chargeStart) / Math.max(1, due - b.chargeStart),
    0,
    1,
  );
}
export const cannonCharge = (heavy: number) =>
  clamp(1 - heavy / specialCooldown, 0, 1);
function part(c: C, stage: number, live: boolean, charge = 1) {
  const power = live ? "#68f8ff" : "#ff9e32";
  if (stage === 1) {
    plate(c, -10, -23, 20, 46, "#224252", 4);
    plate(c, -8, -19, 16, 38, "#a2b5b6", 3);
    rect(c, -5, -15, 10, 30, "#192733");
    for (let y = -11; y <= 12; y += 7) line(c, -4, y, 4, y, power, 4);
    for (const y of [-20, 20]) disk(c, 0, y, 1.5, "#131b20");
    glow(c, 0, 0, 24, live ? "#00eaff77" : "#ff76004a");
  } else if (stage === 2) {
    disk(c, 0, 0, 9, "#183143", "#ba8154", 2);
    disk(c, 0, 0, 6, "#127590", "#8ef7ff", 1);
    disk(c, 0, 0, 3, "#d0ffff");
    glow(c, 0, 0, 19, "#2cdcffaa");
  } else if (stage === 3) {
    // Dual copper terminals, insulated stack and a keyed yellow HV tab.
    // The same frame and contacts stay visible after the pack changes load.
    const energy = live ? "#81fcff" : "#ff6189";
    plate(c, -9, -17, 18, 34, "#2e3540", 3, "#0a1016");
    for (const d of [-1, 1]) {
      rect(c, d * 5 - 2, -19, 4, 5, "#e9a561");
      line(c, d * 7, -11, d * 7, 10, "#c0763e", 2);
      disk(c, d * 5, 13, 1.5, "#b8a785");
    }
    rect(c, -6, -12, 12, 20, "#100f19");
    for (let i = 0; i < 5; i++) {
      const y = 6 - 4 * i;
      const fill = clamp(charge * 5 - i, 0, 1);
      rect(c, -5, y, 10, 2.5, "#384250");
      if (!fill) continue;
      rect(c, -5, y, 10 * fill, 2.5, energy);
      if (fill === 1) rect(c, -3, y, 4, 1, "#fff6e7");
    }
    rect(c, -6, 9, 12, 3, "#efaa3b");
    polygon(
      c,
      [-2, -6, 3, -6, 0, -2, 4, -2, -3, 5, -1, 0, -5, 0],
      "#ffd35e",
      "#3c2313",
      1,
    );
    if (charge === 1) {
      rect(c, -6, -14, 12, 2, "#f9ffff");
      glow(c, 0, -3, 22, live ? "#31ecff9c" : "#ff3469aa");
    }
  } else {
    plate(c, -7, -21, 14, 42, "#66412c", 4);
    for (let y = -15; y <= 13; y += 10) plate(c, -5, y, 10, 9, "#b4854b", 2);
    line(c, 0, -16, 0, 14, power, 2);
  }
}
// A short, jacketed bus feeds the laser from each side. Its copper
// plug retracts before extraction, leaving the clamps and empty socket.
function laserSocket(c: C, side: number, age: number) {
  const m = mounts[3]!;
  const open = ease((age - (side < 0 ? 56 : 66)) / 16);
  c.save();
  c.scale(side, 1);
  c.translate(m.x, m.y);
  plate(c, -16, -31, 32, 62, "#131523", 4);
  for (let y = -22; y <= 22; y += 6) rect(c, -11, y, 22, 2, "#3e3740");
  for (const d of [-1, 1]) {
    for (const [color, width] of [
      ["#0b111a", 7],
      ["#a55338", 4],
      ["#ffbd71", 1],
    ] as const) {
      c.beginPath();
      c.moveTo(-30, -21 + d * 5);
      c.bezierCurveTo(-18, -54, d * 8, -53, d * 8, -32 - 9 * open);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    rect(c, d * 8 - 3, -35 - open * 9, 6, 5, "#edaf5a");
    for (const y of [-22, 19]) {
      plate(c, d * (15 + 4 * open) - 4, y, 8, 8, "#877d71", 2);
      disk(c, d * (15 + 4 * open), y + 4, 1.6, "#1c1720");
    }
  }
  c.restore();
}
function breech(c: C, side: number, age: number, fitted: boolean) {
  const m = mounts[3]!;
  const pulse = fitted
    ? 0
    : Math.sin(Math.PI * clamp((age - (side < 0 ? 151 : 161)) / 25, 0, 1));
  c.save();
  c.scale(side, 1);
  // Route the two terminals into a contact collar around the existing gun.
  for (const [color, width] of [
    ["#0c1a22", 5],
    ["#be7842", 3],
    ["#ffe0a7", 1],
  ] as const) {
    line(c, m.dx, m.dy - 17, 12, -38, color, width);
    line(c, 12, -38, 6, -38, color, width);
  }
  plate(c, -1, -42, 11, 9, "#856346", 2);
  rect(c, 0, -39, 8, 3, "#64eaf7");
  if (pulse > 0) {
    c.globalAlpha = pulse;
    line(c, m.dx, m.dy - 17, 9, -38, "#cbffff", 4);
    line(c, 9, -38, 0, -38, "#fff", 4);
    glow(c, 0, -38, 32, "#4feaffd8");
    glow(c, 0, -58, 13, "#cbffff");
  }
  c.restore();
}
export function incomingCells(c: C, stage: 1 | 3) {
  const m = mounts[stage]!;
  for (const side of [-1, 1]) {
    c.save();
    if (stage === 3) laserSocket(c, side, 0);
    c.translate(m.x * side, m.y);
    c.scale(m.scale, m.scale);
    part(c, stage, false, 0);
    c.restore();
  }
}
export function attached(c: C, level: number, age: number, heavy: number) {
  for (let stage = 1; stage <= 4; stage++) {
    if (level < stage) break;
    const m = mounts[stage]!;
    for (const dir of [-1, 1]) {
      if (level === stage && age < (dir < 0 ? 151 : 161)) continue;
      c.save();
      if (stage === 3) breech(c, dir, age, level > 3);
      c.translate(dir * m.dx, m.dy);
      part(c, stage, true, stage === 3 ? cannonCharge(heavy) : 1);
      c.restore();
    }
  }
}
// Offset only the camera during travel. Simulation and destination spawn
// coordinates remain independent of how many transfer frames were watched.
export function travel(age: number) {
  const q = clamp((age - 182) / 110, 0, 1);
  const speed = Math.sin(Math.PI * q);
  return {
    scroll: 4 * WIDTH * ease(q),
    speed,
    lead: WIDTH * 0.13 * speed * speed,
  };
}
export function salvage(
  c: C,
  w: World,
  playerX: number,
  scroll: number,
  alpha: number,
) {
  const d = w.departure,
    b = d?.boss ?? w.boss;
  if (!b || scroll > WIDTH) return;
  const stage = b.stage,
    m = mounts[stage]!;
  const age = departureTime(w);
  const pivot = d
    ? d.wreck - scroll
    : stage === 1
      ? b.px + (b.x - b.px) * alpha
      : b.x;
  const top = stage === 2 ? ease(age / 64) * 11 : stage === 1 ? 0 : b.y;
  for (const side of [-1, 1]) {
    const start = side < 0 ? 72 : 82,
      end = start + 79;
    const u = ease((age - start) / 79);
    const sx = pivot + side * m.x,
      sy = top + m.y;
    // A burned-out socket is left behind, in particular over the sprite's
    // integral coils. The extracted part takes the same path to its latch.
    if (stage === 3) {
      c.save();
      c.translate(pivot, top);
      laserSocket(c, side, age);
      c.restore();
    } else if (d && age >= start) {
      c.save();
      c.translate(sx, sy);
      if (stage === 2) {
        disk(c, 0, 0, 24, "#171d23", "#674835", 3);
        disk(c, 0, 0, 15, "#080d11", "#35454a", 3);
      } else {
        plate(c, -11, -26, 22, 52, "#131a21", 4);
        for (let j = -18; j <= 18; j += 6) rect(c, -8, j, 16, 3, "#3c3b37");
      }
      c.restore();
    }
    if (age >= end || (!d && stage === 2)) continue;
    const arc = Math.sin(Math.PI * u),
      size = m.scale + (1 - m.scale) * u;
    const x = sx + (playerX + side * m.dx - sx) * u + side * 54 * arc;
    const y = sy + (RAIL + 33 + m.dy - sy) * u - 54 * arc;
    if (u > 0) {
      const tx = playerX + side * m.dx,
        ty = RAIL + 33 + m.dy;
      line(c, x, y, tx, ty, "#04141ea1", 4);
      line(c, x, y, tx, ty, "#7adbe3a8", 1.5);
      glow(c, x, y, 55, "#40eaff90");
    }
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.rotate(side * 0.28 * arc);
    part(
      c,
      stage,
      stage === 2 || (stage !== 3 && u > 0.7),
      stage === 3 ? (d ? 0 : sweeperCharge(b, side)) : 1,
    );
    c.restore();
  }
}

// Three rail spans separate the two bases. Horizontal exposure samples
// come from the moving scenery only, so the player and HUD remain sharp.
export class Transit {
  private span?: HTMLCanvasElement;
  private tunnel() {
    if (this.span) return this.span;
    const c = layer(WIDTH, HEIGHT);
    rect(c, 0, 0, WIDTH, HEIGHT, "#131f28");
    for (let j = 0; j < 240; j++) {
      const y = noise(j + 9) * HEIGHT;
      rect(
        c,
        noise(j) * WIDTH,
        y,
        80 + noise(j + 4) * 375,
        noise(j + 47) * 16,
        "#73919c16",
      );
    }
    for (const y of [72, RAIL - 118, RAIL + 10, RAIL + 54]) {
      rect(c, 0, y, WIDTH, 36, "#080f15");
      rect(c, 0, y + 3, WIDTH, 6, "#626f75");
      rect(c, 0, y + 22, WIDTH, 3, "#3b4950");
      for (let x = 0; x < WIDTH; x += 84) rect(c, x, y + 11, 44, 5, "#db802e");
    }
    for (let i = 0; i < 7; i++) {
      const x = ((i + 0.5) * WIDTH) / 7;
      rect(c, x - 23, 0, 46, RAIL, "#0a141c");
      rect(c, x - 15, 0, 16, RAIL, "#34444d");
      for (const y of [130, RAIL - 58]) {
        glow(c, x, y, 75, "#51d7ffc4");
        rect(c, x - 15, y - 4, 30, 8, "#d2f5ff");
      }
    }
    return (this.span = c.canvas);
  }
  draw(
    c: C,
    from: HTMLCanvasElement,
    to: HTMLCanvasElement,
    scroll: number,
    speed: number,
  ) {
    const steps = speed > 0.06 ? 7 : 1;
    c.save();
    for (let i = 0; i < steps; i++) {
      c.globalAlpha = 1 / (i + 1);
      const position = clamp(scroll - i * speed * 16, 0, 4 * WIDTH);
      const span = Math.floor(position / WIDTH);
      for (let j = span; j <= Math.min(span + 1, 4); j++) {
        const img = j === 0 ? from : j === 4 ? to : this.tunnel();
        c.drawImage(img, Math.round(j * WIDTH - position), 0);
      }
    }
    c.globalAlpha = speed * 0.86;
    for (let i = 0; i < 85; i++) {
      const x =
        (noise(i) * WIDTH - scroll * (1 + noise(i + 1)) + 12 * WIDTH) % WIDTH;
      rect(
        c,
        x,
        noise(i + 14) * HEIGHT,
        18 + speed * noise(i + 4) * 214,
        1 + noise(i) * 3,
        i % 6 ? "#a0d7e74a" : "#ffad57b5",
      );
    }
    c.restore();
  }
}

export function wreck(c: C, x: number, age: number) {
  c.save();
  c.translate(x, RAIL + 36);
  glow(c, 0, 0, 93, "#100a08f5");
  for (const d of [-1, 1]) {
    c.save();
    c.translate(d * 29, 0);
    c.rotate(d * 0.2);
    plate(c, -14, -28, 28, 53, "#282b2a", 5);
    for (let j = -22; j < 25; j += 7) rect(c, -10, j, 20, 4, "#10151b");
    c.restore();
  }
  plate(c, -26, -26, 52, 51, "#393735", 9);
  polygon(
    c,
    [
      -25, -8, -17, -24, -8, -17, 0, -26, 18, -16, 17, 1, 24, 18, -7, 14, -24,
      21,
    ],
    "#150f0c",
  );
  const drift = ease(age / 44);
  c.save();
  c.translate(-12 * drift, -5);
  c.rotate(-0.13 - drift);
  plate(c, -8, -58, 16, 55, "#464347", 3);
  rect(c, -5, -54, 3, 40, "#746960");
  c.restore();
  for (let i = 0; i < 12; i++) {
    const X = noise(i) * 34 - 17,
      Y = noise(i + 7) * 29 - 14;
    glow(c, X, Y, 11 + noise(i + age) * 14, "#ff4700ba");
    disk(c, X, Y, 1 + noise(age + i) * 2, "#ffad41");
  }
  c.restore();
}
