import { disk, glow, line, polygon } from "./art.ts";
import type { C } from "./art.ts";
import { clamp } from "./model.ts";
import type { Enemy, Trap } from "./model.ts";

export function field(c: C, trap: Trap, now: number) {
  const { x, r, start, end, fromX, fromY, fired } = trap;
  const live = now >= start;
  const color = live ? "#e0acff" : "#c590ff";
  const life = clamp((end - now) / (end - start), 0, 1);
  const t = clamp((now - fired) / (start - fired), 0, 1);
  // Two matching electrodes split in flight, then anchor either end of
  // the affected rail. The source of the throw is fixed at emission.
  for (const s of [-1, 1]) {
    const X = x + s * r;
    const y = 559;
    if (!live) {
      const p = (time: number) => [
        fromX + (x - fromX) * time + s * r * time * time,
        fromY + (y - fromY) * time - 67 * Math.sin(Math.PI * time),
      ];
      const [px, py] = p(t);
      const [tx, ty] = p(Math.max(0, t - 0.13));
      line(c, tx, ty, px, py, "#c579ff6a", 6);
      line(c, tx, ty, px, py, "#f6d3ff", 2);
      glow(c, px, py, 30, "#c958ffb0");
      disk(c, px, py, 10, "#321546", "#ebb2ff", 2);
      disk(c, px, py, 5, "#fdf5ff");
      disk(c, X, y, 17 - 7 * t, "#331b463c", color, 2);
      continue;
    }
    glow(c, X, y, 46, "#a943ff");
    for (const sign of [-1, 1]) {
      line(c, X, y, X, y + sign * 37, "#140c1b", 10);
      line(c, X, y, X, y + sign * 37, "#985dd0", 5);
      line(c, X, y, X, y + sign * 37 * life, "#f6eeff", 3);
    }
    polygon(
      c,
      [
        X - 11,
        y - 6,
        X,
        y - 14,
        X + 11,
        y - 6,
        X + 11,
        y + 6,
        X,
        y + 14,
        X - 11,
        y + 6,
      ],
      "#291438",
      color,
      2,
    );
    disk(c, X, y, 6, "#fffaff");
  }
  if (!live) return;
  const blink = life < 0.15 ? 0.55 + 0.4 * Math.cos(now * 0.33) : 1;
  c.save();
  c.globalAlpha = blink;
  for (const j of [-1, 0, 1]) {
    c.beginPath();
    c.moveTo(x - r, 559);
    for (let i = 1; i <= 26; i++) {
      const q = i / 26;
      const noise = Math.sin(i * 39 + Math.floor(now / 3) * 67 + j * 19);
      const y = 559 + Math.sin(Math.PI * q) * (j * 25 + noise * 8);
      c.lineTo(x - r + 2 * r * q, y);
    }
    for (const [color, n] of [
      ["#8820ff66", 12],
      ["#c462ff", 5],
      ["#fff2ff", 1.8],
    ] as const) {
      c.strokeStyle = color;
      c.lineWidth = n;
      c.stroke();
    }
  }
  c.restore();
}

export function pulse(c: C, e: Enemy, tick: number, x: number, y: number) {
  if (!e.ward || !e.transfer) return;
  const { x: from, y: top, at } = e.transfer;
  const q = (tick - at) / 30;
  if (q >= 1) return;
  const k = Math.min(1, q * 1.8);
  c.save();
  c.globalAlpha = 1 - q * q;
  line(c, from, top, x, y, "#5acafa5c", 9);
  line(c, from, top, x, y, "#91edff", 2);
  glow(c, from, top, 35, "#51e4ff");
  const px = from + (x - from) * k,
    py = top + (y - top) * k;
  glow(c, px, py, 24, "#52dcff");
  disk(c, px, py, 6, "#efffff");
  c.restore();
}

export function defense(c: C, e: Enemy, x: number, y: number) {
  if (e.ward) {
    const radius = e.w * 0.5 + 9;
    disk(c, x, y, radius, "#63dafa20", "#77defb", 2.5);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath();
      c.arc(x, y, radius - 4, a - 0.28, a + 0.28);
      c.strokeStyle = "#cefcff";
      c.lineWidth = 2;
      c.stroke();
    }
  }
  if (e.guarded) {
    c.save();
    c.translate(x, y);
    polygon(
      c,
      [-41, 12, -28, 18, 0, 23, 28, 18, 41, 12, 41, 29, 0, 39, -41, 29],
      "#805321",
      "#191511",
      3,
    );
    for (const side of [-1, 1]) {
      line(c, 0, 33, side * 39, 23, "#ffb834", 8);
      line(c, 0, 36, side * 40, 26, "#fff4ba", 3);
    }
    c.restore();
  }
}

export function shatter(c: C, x: number, y: number, t: number) {
  if (t >= 18) return;
  const q = t / 18;
  c.save();
  c.globalAlpha = 1 - q;
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628 + (i % 2 ? q : -q) * 0.19;
    c.beginPath();
    c.arc(x, y, 43 + q * (19 + (i % 3) * 11), a, a + 0.46 * (1 - q));
    c.strokeStyle = "#9af3ff";
    c.lineWidth = 5;
    c.stroke();
  }
  c.restore();
}
