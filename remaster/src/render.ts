import { beamArrival, beamEnd } from "./hazards.ts";
import { plating } from "./pass/units.ts";
import {
  disk,
  glow,
  hull,
  label,
  line,
  plate,
  polygon,
  rect,
  vehicle,
} from "./art.ts";
import type { C } from "./art.ts";
import { CENTER, RAIL, HEIGHT, clamp, stages, WIDTH } from "./model.ts";
import type { World, Boss, Fortress, Enemy } from "./model.ts";
import { arcCenter, draining } from "./hazards.ts";

function tag(c: C, s: string, x: number, y: number, color = "#ffd372", n = 15) {
  const width = n * 0.62 * s.length + 16;
  x = clamp(x, width / 2 + 2, WIDTH - width / 2 - 2);
  rect(c, x - width / 2, y - n * 0.8, width, n * 1.6, "#080f16e8");
  label(c, s, x, y + 1, n, color);
}
function boxOutline(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
) {
  c.strokeStyle = col;
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
}
function shadow(c: C, x: number, y: number, r: number) {
  c.save();
  c.translate(x + 4, y + 9);
  c.scale(1, 0.8);
  glow(c, 0, 0, r, "#030810ee");
  c.restore();
}
function stripe(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  rect(c, x, y, w, h, color + "44");
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = -h; i < w; i += 20)
    line(c, x + i, y + h, x + i + h, y, color + "72", 6);
  c.restore();
  boxOutline(c, x, y, w, h, color);
}
function bolt(
  c: C,
  x: number,
  y: number,
  to: number,
  Y: number,
  t: number,
  color: string,
) {
  for (let i = 0, last = x; i < 17; i++) {
    const q = i + 1,
      k =
        q === 17 ? to : x + ((to - x) * q) / 17 + Math.sin(t * 2 + i * 51) * 10;
    line(c, last, y + ((Y - y) * i) / 17, k, y + ((Y - y) * q) / 17, color, 6);
    line(
      c,
      last,
      y + ((Y - y) * i) / 17,
      k,
      y + ((Y - y) * q) / 17,
      "#efffff",
      2,
    );
    last = k;
  }
}
export function drawEnemy(c: C, w: World, e: Enemy, x: number, y: number) {
  const t = w.tick;
  if (draining(w, e)) bolt(c, x, y + 40, w.player.x, RAIL + 36, t, "#d14bf5");
  shadow(c, x, y + e.h * 0.6, e.w * 0.97);
  c.save();
  c.translate(x, y + e.h / 2);
  c.scale(e.w / 70, e.h / 70);
  vehicle(c, e.family, e.age, e.family === "launcher" ? x : y);
  plating(c, e.hp - 1);
  if (e.flash) disk(c, 0, 0, 30, "#ffeacd99");
  c.restore();
  if (e.ward || e.guarded) disk(c, x, y + 32, 44, "#6bdeff24", "#7ffaff", 3);
  if (e.family === "drainer" && e.age % 270 >= 95)
    glow(c, x, y + 36, 45, "#db5ef4aa");
}
const names = {
  auxiliary: "AUX",
  engine: "ENG",
  core: "CORE",
  door: "BAY",
  radar: "AIM",
  rocket: "MSL",
  drainer: "EM",
  em: "EMP",
  escort: "WARD",
  defense: "DEF",
  trap: "SLOW",
  accelerator: "HST",
};
function drawFort(c: C, w: World, b: Boss, f: Fortress) {
  const t = w.tick;
  plate(c, b.x - 394, b.y + 6, 788, 133, "#212931", 18);
  for (const part of [...f.fixed, ...f.bays]) {
    const m = part,
      name = m.name,
      x = m.x,
      y = m.y,
      k = m.w / 2;
    const routed = f.routing.includes(m.id) && m.hp > 0;
    const active = routed && t >= f.powerAt;
    const swapping = m.slot >= 0 && m.slot === f.swapSlot;
    const color = swapping
      ? "#ffda7b"
      : routed
        ? active
          ? "#79f8ff"
          : "#ffcc59"
        : "#becac6";
    plate(
      c,
      x - k,
      y,
      m.w,
      m.h,
      m.hp
        ? m.flash
          ? "#fff2c3"
          : name === "core"
            ? "#973627"
            : active
              ? "#235c6e"
              : "#46515b"
        : "#11191d",
      7,
    );
    if (m.hp) {
      if (name === "door") {
        const open =
          f.door === m.id
            ? clamp((f.openUntil - t) / 18, 0, 1) *
              clamp((t - f.openUntil + 22 + 68 * w.rules.lead) / 24, 0, 1)
            : 0;
        rect(c, x - 30, y + 12, 60, 83, "#0e151b");
        for (const side of [-1, 1]) {
          rect(
            c,
            x + (side === 1 ? open * 28 : -30),
            y + 12,
            30 - open * 28,
            83,
            "#927345",
          );
          for (let i = 0; i < 7; i++)
            line(
              c,
              x - 30,
              y + 13 + i * 12,
              x + 30,
              y + 13 + i * 12,
              "#12171988",
              2,
            );
        }
      } else if (name === "engine") {
        for (let i = 0; i < 8; i++)
          plate(
            c,
            x - 30,
            y + 9 + 10 * i,
            60,
            9,
            i % 2 ? "#504d48" : "#968477",
            2,
          );
        glow(c, x, y + 24, 37, "#fd7d1f88");
      } else {
        const core = name === "core";
        disk(c, x, y + 49, core ? 43 : 31, "#16232d", "#11181b", 3);
        disk(
          c,
          x,
          y + 49,
          core ? 32 : 23,
          core ? "#d84e31" : "#303f49",
          core ? "#ff9959" : color,
          3,
        );
        if (core || name === "auxiliary") {
          rect(c, x - 13, y + 47, 26, core ? 102 : 58, "#1d252a");
          rect(c, x - 9, y + 47, 8, core ? 96 : 54, "#8a9396");
        } else if (name === "rocket") {
          for (const j of [-1, 1])
            for (const i of [-1, 1])
              disk(c, x + 8 * i, y + 49 + 8 * j, 6, "#170e0e", "#ee8058", 2);
        } else {
          line(c, x - 13, y + 49, x + 13, y + 49, color, 3);
          line(c, x, y + 34, x, y + 64, color, 3);
        }
      }
      if (swapping) {
        const q = clamp(1 - (f.swapAt - t) / 80, 0, 1);
        rect(c, x - k + 2, y + 4, m.w - 4, q * 79, "#0e1c20ea");
        line(c, x - k, y + 4 + q * 79, x + k, y + 4 + q * 79, color, 3);
      }
      if (routed || swapping)
        boxOutline(c, x - k + 2, y + 2, m.w - 4, m.h - 4, color);
      if (m.ward) boxOutline(c, x - k, y, m.w, m.h, "#66baff");
      tag(c, swapping ? "SWAP" : names[name], x, y + 93, color, 14);
      rect(c, x - k + 5, y + 106, m.w - 10, 6, "#0d1618");
      rect(
        c,
        x - k + 5,
        y + 106,
        ((m.w - 10) * m.hp) / m.max,
        6,
        active ? "#73e4f0" : "#ff9961",
      );
    } else
      label(
        c,
        swapping ? "IN" : "×",
        x,
        y + 50,
        23,
        swapping ? "#ffc766" : "#6f777c",
      );
  }
}
export function callout(w: World) {
  const b = w.boss;
  if (!b) return w.level === 5 ? "HOLD THE LINE" : "";
  if (b.fort) {
    const f = b.fort;
    const live = f.bays.filter((m) => f.routing.includes(m.id) && m.hp);
    if (live.length && w.tick < f.powerEnd)
      return (
        (w.tick < f.powerAt ? "ROUTING " : "ONLINE ") +
        live.map((m) => names[m.name]).join(" + ") +
        "  " +
        Math.ceil(
          ((w.tick < f.powerAt ? f.powerAt : f.powerEnd) - w.tick) / 60,
        ) +
        "s"
      );
    return "RESERVES  " + f.reserve.length;
  }
  if (b.action === "seek" || b.action === "return")
    return "SWEEP  " + (b.x < CENTER ? "→" : "←");
  if (b.action === "sweep") return b.dir > 0 ? "SWEEP  →" : "←  SWEEP";
  return (
    "SWEEP" + "  " + Math.ceil(Math.max(0, b.specialAt - b.age) / 60) + "s"
  );
}
function renderBoss(c: C, w: World, b: Boss) {
  if (b.stage === 3 && b.action === "sweep") {
    const crossing =
      !w.beam.some((s) => s.age > beamArrival && s.age <= beamEnd) &&
      (b.x - b.gap) * b.dir >= -60 &&
      (b.x - b.gap) * b.dir <= 110;
    const zone = crossing ? "#72ffc6" : "#ffd072";
    line(c, b.gap, RAIL - 76, b.gap, HEIGHT, zone, 3);
    tag(
      c,
      crossing ? (b.dir === 1 ? "← CROSS" : "CROSS →") : "BREAK",
      b.gap,
      RAIL - 77,
      zone,
      17,
    );
  }
  if (b.fort) {
    drawFort(c, w, b, b.fort);
    return;
  }
  shadow(c, b.x, 106, 148);
  c.save();
  c.translate(b.x, b.y);
  hull(c, b.stage, w.tick, 0);
  if (b.flash) glow(c, 0, 96, 80, "#fff0b988");
  c.restore();
}
function marks(c: C, w: World) {
  for (const a of w.traps) {
    const on = w.tick >= a.start;
    stripe(c, a.x - a.r, RAIL - 1, a.r * 2, 81, on ? "#b774fd" : "#a69bbc");
    tag(c, on ? "SLOW" : "TRAP", a.x, RAIL - 12, "#e8caff", 13);
  }
  for (const r of w.rockets) {
    const left = r.due - w.tick;
    stripe(c, r.x - r.radius, RAIL, 2 * r.radius, 79, "#ff573e");
    rect(c, r.x - r.radius / 2, RAIL, r.radius, 80, "#ff50375c");
    disk(c, r.x, RAIL + 37, 26, "#7d080c44", "#ffead0", 2);
    line(c, r.x - 40, RAIL + 37, r.x + 40, RAIL + 37, "#ffead0", 2);
    line(c, r.x, RAIL - 4, r.x, RAIL + 79, "#ffead0", 2);
    tag(c, "IMPACT " + (left / 60).toFixed(1), r.x, RAIL - 46, "#ffa588");
    if (left <= 12) {
      const y = RAIL + 38 - left * 44;
      line(c, r.x, y - 80, r.x, y, "#ff865f", 7);
      glow(c, r.x, y, 35, "#ff5423");
      disk(c, r.x, y, 9, "#fff");
    }
  }
  for (const a of w.arcs)
    if (w.tick >= a.start) {
      const q = clamp((w.tick - a.start) / (a.land - a.start), 0, 1),
        x = arcCenter(a, w.tick),
        y = 110 + q * (RAIL + 9 - 110);
      const bend = (1 - q) * 170;
      for (const side of [-1, 1]) {
        const X = x + side * a.half;
        c.beginPath();
        c.moveTo(X, y);
        c.quadraticCurveTo(
          X + side * 220,
          y + bend,
          side > 0 ? WIDTH : 0,
          y - bend,
        );
        c.strokeStyle = "#f5376f";
        c.lineWidth = 15;
        c.stroke();
        c.strokeStyle = "#ffecf8";
        c.lineWidth = 5;
        c.stroke();
        if (w.tick >= a.land) rect(c, X, RAIL, side * WIDTH, 80, "#ff307965");
      }
      boxOutline(c, x - a.half, RAIL, 2 * a.half, 78, "#71ffb7");
    }
  // Doors are a local deployment, separate from top-edge formation alerts.
  for (const p of w.plans) {
    if (p.name !== "Deployment") continue;
    const y = p.units[0].y;
    for (const s of p.units) {
      const size = s.family === "armed" ? 80 : s.family === "drone" ? 54 : 70;
      rect(c, s.x - size / 2, s.y, size, Math.min(size, 70), "#ff9b2f44");
      boxOutline(c, s.x - size / 2, s.y, size, Math.min(size, 70), "#ffd685");
      polygon(
        c,
        [s.x - 10, s.y + 17, s.x + 10, s.y + 17, s.x, s.y + 29],
        "#ffdd79",
      );
    }
    tag(
      c,
      p.name.toUpperCase() + "  " + ((p.due - w.time) / 60).toFixed(1),
      p.units[0].x,
      y + 47,
    );
  }
}
export function stageHazards(c: C, w: World) {
  if (w.boss) renderBoss(c, w, w.boss);
  marks(c, w);
}
export function stageOverlay(c: C, w: World, sinceEnrage: number) {
  if (w.boss && sinceEnrage < 85) tag(c, "ENRAGED", CENTER, 243, "#ff9161", 24);
  const p = w.player;
  for (const s of w.beam) {
    const y = 155 + (s.age - 1) * 15;
    rect(c, s.x - 50, y, 100, 180, "#fc0a4666");
    rect(c, s.x - 7, y, 14, 180, "#ffede4");
    if (s.age > beamArrival) rect(c, s.x - 50, RAIL, 100, 80, "#ff105655");
  }
  if (p.drain) tag(c, "EM  /  BOOST JAM", p.x, RAIL - 51, "#e7b2ff");
  if (w.phase === "alarm")
    tag(
      c,
      "WARNING   /   " +
        stages[w.level].toUpperCase() +
        "   " +
        Math.ceil(w.timer / 60),
      CENTER,
      194,
      "#ff9a5b",
      27,
    );
  if (w.phase === "reward") {
    rect(c, 0, 0, WIDTH, HEIGHT, "#061418bb");
    label(
      c,
      stages[w.level].toUpperCase() + " DESTROYED",
      CENTER,
      251,
      36,
      "#ffbc58",
    );
    label(
      c,
      [
        "",
        "BOOST ONLINE   /   600 MS RELOAD",
        "REGENERATING SHIELD ONLINE",
        "HEAVY SHELL ONLINE   /   300 MS RELOAD",
      ][w.level],
      CENTER,
      314,
      23,
    );
    label(c, "+50 PTS    UP TO 60 HULL", CENTER, 369, 18, "#95cdbd");
  }
}
