import { arcCenter, blankRadius } from "./hazards.ts";
import { clamp, WIDTH } from "./model.ts";
import type { World, Arc, Boss } from "./model.ts";
import type { C } from "./art.ts";
import { glow, line, polygon, disk } from "./art.ts";

// Rail brackets have the same inside edges as the opening. A single
// moving chevron points in the direction to cross or follow.
function opening(
  c: C,
  x: number,
  half: number,
  sign: number,
  t: number,
  live: boolean,
) {
  const hue = live ? "#78ffe1" : "#ffd077";
  for (const side of [-1, 1]) {
    const edge = x + half * side;
    line(c, edge, 519, edge, 597, "#0b1a1e", 6);
    line(c, edge, 519, edge, 597, hue, 3);
    for (const h of [519, 597]) line(c, edge, h, edge - side * 22, h, hue, 5);
  }
  const px = x + sign * (Math.sin(t * 0.13) * 7);
  for (let i = -1; i <= 1; i++) {
    const X = px + i * sign * 24;
    polygon(
      c,
      [
        X - 10 * sign,
        478,
        X + 5 * sign,
        478,
        X + 17 * sign,
        491,
        X + 5 * sign,
        504,
        X - 10 * sign,
        504,
        X,
        491,
      ],
      hue,
      "#0b1a1e",
      2,
    );
  }
}

export function crossing(c: C, w: World, b: Boss) {
  const delta = (b.x - b.gap) * b.dir;
  const clear =
    !w.beam.some((s) => s.age >= 14 && s.age <= 23) &&
    Math.abs(delta - b.scanSpeed * 18) <
      blankRadius(b.scanSpeed) + 5 * b.scanSpeed;
  // The timing is signaled at the rail. The beam itself remains hazardous
  // while old segments are travelling after the projector has switched off.
  if (delta > blankRadius(b.scanSpeed) + 24 * b.scanSpeed) return;
  const col = clear ? "#78ffe1" : "#ffd077";
  const remain = Math.max(0, delta / b.scanSpeed + 5);
  const r = clear
    ? Math.max(0.01, 1 - remain / 46)
    : clamp(1 + (delta / b.scanSpeed + 5) / 100, 0, 1);
  opening(c, b.gap, 100, -b.dir, w.tick, clear);
  for (const y of [512, 592]) {
    line(c, b.gap - 98, y, b.gap + 98, y, "#13232a", 6);
    line(c, b.gap - 98 * r, y, b.gap + 98 * r, y, col, 4);
  }
}

export function wave(c: C, a: Arc, t: number) {
  if (t < a.start) return;
  const live = t >= a.land;
  const q = clamp((t - a.start) / (a.land - a.start), 0, 1);
  const x = arcCenter(a, t),
    dir = Math.sign(a.drift);
  const y = a.fromY + (520 - a.fromY) * q;
  for (const sign of [-1, 1]) {
    const edge = x + sign * a.half;
    const X = a.fromX + (edge - a.fromX) * q;
    const outer = a.fromX + ((sign > 0 ? WIDTH : 0) - a.fromX) * q;
    const bend = Math.min(155, Math.abs(X - outer) * 0.42);
    c.beginPath();
    c.moveTo(X, y);
    c.bezierCurveTo(
      X + (outer - X) * 0.45,
      y,
      outer - sign * bend * 0.5,
      y - bend * 0.42,
      outer,
      y - bend,
    );
    for (const [color, width] of [
      ["#a3003d3c", 32],
      ["#db00458a", 17],
      ["#ff235c", 9],
      ["#fff2d9", 3],
    ] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    glow(c, X, y, 35, "#ff225d");
    disk(c, X, y, 6, "#ffffda");
    if (live) {
      const tint = c.createLinearGradient(0, 518, 0, 600);
      tint.addColorStop(0, "#ff194cc7");
      tint.addColorStop(1, "#ae00292b");
      c.fillStyle = tint;
      c.fillRect(edge, 520, sign * WIDTH, 80);
      line(c, edge, 520, outer, 520, "#ffcdac", 4);
      for (let i = 0; i < 14; i++) {
        const at = edge + ((outer - edge) * ((i * 139) % 149)) / 149;
        const len = 5 + ((i * 37 + t * 3) % 28);
        line(c, at, 520, at - (i % 5), 520 - len, "#ffb08c", 2);
      }
    }
  }
  opening(c, x, a.half, dir, t, true);
  const left = live ? 1 - (t - a.land) / (a.end - a.land) : q;
  line(
    c,
    x - a.half * left,
    513,
    x + a.half * left,
    513,
    live ? "#78ffe1" : "#ffd077",
    4,
  );
}

// All luminous segments, including the dying tail, use their collision age.
// Intensity falls toward the 50 px half-width rather than adding opaque tiles.
export function beam(c: C, w: World) {
  for (const s of w.beam) {
    const y = 155 + (s.age - 1) * 15;
    const end = Math.min(y + 180, 600);
    const strip = c.createLinearGradient(s.x - 50, 0, s.x + 50, 0);
    strip.addColorStop(0, "#ff05430c");
    strip.addColorStop(0.5, "#ff195535");
    strip.addColorStop(1, "#ff05430c");
    c.fillStyle = strip;
    c.fillRect(s.x - 50, y, 100, end - y);
    for (const sign of [-1, 1])
      line(c, s.x + 49 * sign, y, s.x + 49 * sign, end, "#ff155836", 2);
    line(c, s.x, y, s.x, end, "#ff356135", 18);

    if (s.age >= 14 && s.age <= 23) {
      line(c, s.x - 50, 520, s.x + 50, 520, "#ff4256bb", 4);
      glow(c, s.x, 530, 52, "#ff601938");
      const h = (s.age * 147 + w.tick * 7) % 62;
      line(
        c,
        s.x,
        526,
        s.x + Math.sin(w.tick * 0.42 + s.age * 57) * 53,
        520 - h,
        "#ffda96",
        2,
      );
    }
  }
  // Join the segment centers so the bright core follows the moving head.
  if (w.beam.length) {
    c.save();
    c.beginPath();
    const newest = w.beam[w.beam.length - 1];
    const oldest = w.beam[0];
    c.moveTo(newest.x, 155 + (newest.age - 1) * 15);
    for (let i = w.beam.length - 1; i >= 0; i--) {
      const s = w.beam[i];
      c.lineTo(s.x, 245 + (s.age - 1) * 15);
    }
    c.lineTo(oldest.x, Math.min(600, 335 + (oldest.age - 1) * 15));
    c.lineJoin = "round";
    c.lineWidth = 5;
    c.strokeStyle = "#fffad2";
    c.stroke();
    c.restore();
  }
}
