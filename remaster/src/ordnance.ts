// Paint the same endpoints and release tick that hazards.ts uses.
import { disk, glow, line, polygon } from "./art.ts";
import type { C } from "./art.ts";
import { clamp } from "./model.ts";
import type { Rocket, Shot } from "./model.ts";
import { flightTicks } from "./hazards.ts";

export function aim(c: C, r: Rocket, now: number) {
  const left = r.due - now;
  const q = clamp(1 - left / (r.due - r.start), 0, 1);
  const col = r.launched ? "#fff4cf" : "#ff7940";
  if (!r.launched) {
    c.save();
    c.setLineDash([3, 10]);
    c.lineDashOffset = -now * 0.65;
    line(c, r.originX, r.y, r.x, 560, "#ff8d59ac", 2);
    c.restore();
    glow(c, r.originX, r.y, 25 + q * 28, "#ff733299");
  }
  c.save();
  c.translate(r.x, 560);
  // The same linear falloff as the damage rule. The two teeth are the
  // exact positions where the center of the vehicle stops taking damage.
  const fill = c.createLinearGradient(-r.radius, 0, r.radius, 0);
  fill.addColorStop(0, "#ff310500");
  fill.addColorStop(0.5, "#ff310598");
  fill.addColorStop(1, "#ff310500");
  c.fillStyle = fill;
  c.fillRect(-r.radius, -40, 2 * r.radius, 80);
  for (const side of [-1, 1]) {
    const x = side * r.radius;
    line(c, x, -38, x, 38, "#33160e", 5);
    line(c, x, -38, x, 38, col, 2);
    for (const y of [-38, 38]) {
      line(c, x, y, x - side * 19, y, col, 4);
      line(c, x - side * 19, y, 0, y, "#ff643779", 2);
      line(c, x * (1 - q), y, x, y, col, 3);
    }
  }
  c.restore();
  disk(c, r.x, 560, 27, "#40150f95", "#ff734a", 2);
  // Keep the countdown visible immediately above an occupying tank.
  const y = 492;
  disk(c, r.x, y, 18, "#260e0ccf", "#ff7046", 2);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    line(
      c,
      r.x + Math.cos(a) * 10,
      y + Math.sin(a) * 10,
      r.x + Math.cos(a) * 24,
      y + Math.sin(a) * 24,
      "#fff1cc",
      2,
    );
  }
  c.beginPath();
  c.arc(r.x, y, 14, -Math.PI / 2, Math.PI * (2 * q - 0.5));
  c.strokeStyle = col;
  c.lineWidth = 4;
  c.stroke();
  disk(c, r.x, y, 3, "#ff5a2f");
}

export function missile(c: C, r: Rocket, now: number) {
  if (!r.launched) return;
  const dx = r.x - r.originX,
    dy = 560 - r.y;
  const q = clamp(1 - (r.due - now) / flightTicks, 0, 1);
  const length = Math.hypot(dx, dy);
  c.save();
  c.translate(r.originX, r.y);
  c.rotate(Math.atan2(dy, dx));
  c.translate(length * q, 0);
  const tail = Math.min(q * length, 240);
  for (let i = 1; i <= 15; i++) {
    const u = i / 15;
    c.globalAlpha = (1 - u) * 0.25;
    disk(c, -u * tail, Math.sin(i * 65) * u * 6, 5 + u * 8, "#e6d5b5");
  }
  c.globalAlpha = 1;
  if (q < 0.18) glow(c, -q * length, 0, 66, "#ffb55c");
  glow(c, -16, 0, 34, "#ff5517");
  polygon(c, [-12, -6, -63, 0, -12, 6], "#ff8032");
  polygon(c, [-10, -4, -45, 0, -10, 4], "#fffacc");
  polygon(
    c,
    [-18, -10, -1, -5, 9, -5, 20, 0, 9, 5, -1, 5, -18, 10, -15, 0],
    "#b72f13",
    "#370d08",
    2,
  );
  line(c, -12, 0, 9, 0, "#ffbf7f", 8);
  line(c, -10, -2, 9, -2, "#fffce3", 3);
  c.restore();
}

// The luminous nose belongs to the hitbox. A translucent wake carries
// direction without extending the solid silhouette behind the projectile.
export function round(c: C, s: Shot, x: number, y: number, t: number) {
  const heavy = s.type === "heavy",
    bolt = s.type === "bolt",
    pulse = s.type === "pulse";
  const col = heavy
    ? "#40e9ff"
    : s.friendly
      ? "#ffcb59"
      : bolt
        ? "#4ad9ff"
        : pulse
          ? "#ff3477"
          : "#ff551e";
  const w = s.w / 2,
    h = s.h / 2;
  c.save();
  c.translate(x, y);
  c.rotate(-Math.atan2(s.vx, s.vy));
  const l =
    s.type === "sniper"
      ? 112
      : heavy
        ? 63
        : pulse
          ? 42
          : Math.min(68, 18 + Math.hypot(s.vx, s.vy) * 1.45);
  const tail = c.createLinearGradient(0, -h - l, 0, -h * 0.3);
  tail.addColorStop(0, col + "00");
  tail.addColorStop(1, col + "b3");
  c.fillStyle = tail;
  c.beginPath();
  c.moveTo(-w * 0.56, -h * 0.3);
  c.lineTo(0, -h - l);
  c.lineTo(w * 0.56, -h * 0.3);
  c.fill();
  glow(c, 0, 0, s.w * 1.3, col + "8f");
  if (bolt || pulse) {
    c.scale(w, h);
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      for (let n = 0; n <= 20; n++) {
        const a = n * Math.PI * 0.1;
        const radius = 0.83 + 0.14 * Math.sin(t * 0.9 + 5 * a + 2 * k);
        const X = radius * Math.cos(a),
          Y = radius * Math.sin(a);
        if (n) c.lineTo(X, Y);
        else c.moveTo(X, Y);
      }
      c.strokeStyle = k ? col : "#ffeee6";
      c.lineWidth = k ? 0.12 : 0.06;
      c.stroke();
    }
    glow(c, 0, 0, 1, col);
    disk(c, 0, 0, 0.38, "#fffbe7");
    for (const side of [-1, 1])
      polygon(c, [-0.23, 0, 0, side * 0.94, 0.23, 0], "#fff8dc");
  } else {
    const edge = s.friendly ? "#2a2116" : "#48140c";
    polygon(
      c,
      [
        -w * 0.8,
        -h * 0.84,
        w * 0.8,
        -h * 0.84,
        w * 0.91,
        h * 0.17,
        w * 0.6,
        h * 0.68,
        0,
        h,
        -w * 0.6,
        h * 0.68,
        -w * 0.91,
        h * 0.17,
      ],
      col,
      edge,
      1.8,
    );
    line(
      c,
      -w * 0.7,
      -h * 0.54,
      w * 0.7,
      -h * 0.54,
      edge,
      Math.max(2, h * 0.2),
    );
    polygon(
      c,
      [
        -w * 0.42,
        -h * 0.32,
        w * 0.3,
        -h * 0.32,
        w * 0.24,
        h * 0.32,
        0,
        h * 0.82,
        -w * 0.42,
        h * 0.32,
      ],
      s.friendly ? "#fffbe0" : "#ffc776",
    );
    if (heavy || s.type === "slug")
      for (const side of [-1, 1]) {
        polygon(
          c,
          [w * 0.58 * side, -h * 0.22, w * side, -h, w * side, h * 0.15],
          "#9ca9b0",
          edge,
          1.5,
        );
      }
  }
  c.restore();
}
