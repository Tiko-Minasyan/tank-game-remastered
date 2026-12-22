import { crossing, wave, beam } from "./laser.ts";
import { field, pulse, defense, shatter } from "./field.ts";
import { aim, missile, round } from "./ordnance.ts";
import {
  disk,
  glow,
  hull,
  label,
  line,
  plate,
  polygon,
  rect,
  surface,
  vehicle,
} from "./art.ts";
import type { C } from "./art.ts";
import { clamp, stages, WIDTH } from "./model.ts";
import type { World, Boss, Fortress, Box, Effect, Enemy } from "./model.ts";
import { draining, fieldLeft, fieldRight } from "./hazards.ts";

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
function drawEnemy(c: C, w: World, e: Enemy, x: number, y: number) {
  const t = w.tick;
  if (draining(w, e)) bolt(c, x, y + 40, w.player.x, 556, t, "#d14bf5");
  if (e.wind) {
    const color = e.wind <= 3 ? "#fff" : "#ff6267";
    c.setLineDash([11, 8]);
    line(c, x, y + 32, e.mark, 560, color, 2);
    c.setLineDash([]);
    disk(c, e.mark, 560, 34, "#ff4f3433", color, 3);
    tag(c, e.wind <= 3 ? "LOCK" : "TARGET", e.mark, 489, color);
  }
  shadow(c, x, y + e.h * 0.6, e.w * 0.97);
  c.save();
  c.translate(x, y + e.h / 2);
  c.scale(e.w / 70, e.h / 70);
  vehicle(c, e.family, e.age, e.tier);
  if (e.flash) disk(c, 0, 0, 30, "#ffeacd99");
  c.restore();
  if (e.tier || e.ward) {
    const start = x - e.hp * 6;
    rect(c, start - 2, y - 11, e.hp * 12 + 2, 10, "#080e14");
    for (let i = 0; i < e.hp; i++)
      rect(c, start + i * 12, y - 9, 10, 6, i ? "#ffbd53" : "#ff5b41");
  }
  defense(c, e, x, y + e.h / 2);
  if (e.family === "sprinter" && e.age >= 108 && e.age < 150)
    tag(c, "RUSH", x, y + 88);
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
  const arc = w.arcs.find((a) => a.start <= w.tick && a.end > w.tick);
  if (arc)
    return w.tick < arc.land
      ? "ARC   " + ((arc.land - w.tick) / 60).toFixed(1) + "s"
      : arc.drift > 0
        ? "FOLLOW  →"
        : "←  FOLLOW";
  if (b.action === "pull")
    return "PULL  /  " + ((b.end - b.age) / 60).toFixed(1) + "s";
  if (b.action === "field") return "SHOCK   + FUEL";
  if (b.action === "surge") return "SURGE";
  if (b.action === "seek" || b.action === "return")
    return "SWEEP  " + (b.x < 675 ? "→" : "←");
  if (b.action === "sweep") return b.dir > 0 ? "SWEEP  →" : "←  SWEEP";
  return (
    (b.stage === 1 ? "SURGE" : b.stage === 2 ? "PULL" : "SWEEP") +
    "  " +
    Math.ceil(Math.max(0, b.specialAt - b.age) / 60) +
    "s"
  );
}
function renderBoss(c: C, w: World, b: Boss) {
  const danger = b.action === "pull" || b.action === "field";
  if (danger) {
    const x = fieldLeft(b.x),
      width = fieldRight(b.x) - x;
    stripe(c, x, 517, width, 83, b.action === "pull" ? "#ffb741" : "#51edff");
    for (const s of [-1, 1]) {
      if (b.action === "field")
        bolt(c, b.x + s * 32, 175, b.x + s * 144, 580, w.tick * s, "#29c8fa");
      else
        for (let k = 0; k < 4; k++) {
          const a =
            b.x + s * (65 + ((k * 50 + 180 - ((w.tick * 3) % 180)) % 180));
          polygon(c, [a, 480, a + s * 18, 467, a + s * 18, 493], "#ffca68");
        }
    }
  }
  if (b.stage === 3 && b.action === "sweep") crossing(c, w, b);
  if (b.fort) {
    drawFort(c, w, b, b.fort);
    return;
  }
  shadow(c, b.x, 106, 148);
  const wind =
    b.stage === 1
      ? clamp(1 - (b.fireAt - b.age) / Math.round(12 * w.rules.lead), 0, 1)
      : 0;
  c.save();
  c.translate(b.x, b.y);
  if (b.action === "surge")
    for (const s of [-51, 51]) glow(c, s, 22, 87, "#ff9320cc");
  hull(c, b.stage, w.tick, wind);
  if (b.flash) glow(c, 0, 96, 80, "#fff0b988");
  if (wind > 0.05) tag(c, "!", 0, 159, "#ffc14d", 21);
  c.restore();
}
function marks(c: C, w: World) {
  for (const a of w.traps) field(c, a, w.tick);
  for (const r of w.rockets) aim(c, r, w.tick);
  for (const a of w.arcs) wave(c, a, w.tick);
  for (const p of w.plans) {
    // One pointer per entry column. Same-column reinforcements share it.
    const columns = new Set<number>();
    for (const s of p.units) {
      if (columns.has(s.x)) continue;
      columns.add(s.x);
      const width = s.family === "armed" ? 80 : s.family === "drone" ? 54 : 70;
      const x = s.x,
        y = Math.max(4, s.y);
      const q = 1 - clamp((p.due - w.time) / (60 * w.rules.lead), 0, 1);
      line(c, x - width / 2, y, x + width / 2, y, "#682507", 8);
      line(c, x - width * 0.5 * q, y, x + width * 0.5 * q, y, "#ffbc50", 6);
      const tip = y + 14 + 12 * q;
      polygon(
        c,
        [x - 13, tip - 7, x, tip, x + 13, tip - 7, x, tip + 9],
        "#ffba45",
        "#512205",
        2,
      );
    }
  }
}
function fx(c: C, e: Effect, t: number) {
  const { x, y, kind } = e;
  if (kind === "shatter") return shatter(c, x, y, t);
  if (kind === "phase") {
    const a = 1 - t / 85;
    line(c, 675 - 675 * a, 2, 675 + 675 * a, 2, "#ff7245", 5);
    if (t < 45) tag(c, "ENRAGED", 675, 22, "#ffad7e", 16);
    return;
  }
  if (
    ["hit", "shot", "boom", "break", "destroy", "blast", "breach"].includes(
      kind,
    )
  ) {
    const r =
      kind === "blast"
        ? 145
        : kind === "destroy" || kind === "breach"
          ? 66
          : 27;
    const a = t / (r > 30 ? 26 : 9);
    if (a > 1) return;
    c.globalAlpha = 1 - a;
    glow(c, x, y, r * (0.4 + a), "#ff7930");
    disk(c, x, y, r * 0.4 * (1 - a), "#ffeb9c");
    for (let i = 0; i < 11; i++) {
      const dx = Math.cos(7 * i),
        dy = Math.sin(7 * i);
      line(
        c,
        x + dx * r * a * 0.7,
        y + dy * r * a * 0.7,
        x + dx * r * a,
        y + dy * r * a,
        "#ffde74",
        3,
      );
    }
    c.globalAlpha = 1;
  }
}
export function renderer(c: C) {
  let bg: HTMLCanvasElement | undefined,
    l = 0;
  return (
    w: World,
    alpha: number,
    effects: { at: number; event: Effect }[],
  ) => {
    if (!bg || l !== w.level) {
      bg = surface(w.level);
      l = w.level;
    }
    const X = (b: Box) => b.px + (b.x - b.px) * alpha,
      Y = (b: Box) => b.py + (b.y - b.py) * alpha;
    c.drawImage(bg, 0, 0);
    if (w.boss) renderBoss(c, w, w.boss);
    marks(c, w);
    for (const e of w.enemies) pulse(c, e, w.tick, X(e), Y(e) + e.h / 2);
    for (const e of w.enemies) drawEnemy(c, w, e, X(e), Y(e));
    const p = w.player,
      x = X(p);
    if (p.grace || p.shield > 0)
      disk(c, x, 559, 43, "#37ebff14", p.grace ? "#fff" : "#63dafa", 3);
    if (p.boosting) glow(c, x - (p.x > p.px ? 45 : -45), 562, 53, "#57d8ff");
    c.save();
    c.translate(x, 560);
    c.scale(1.12, -1.12);
    vehicle(c, "player", p.x, 0, p.recoil * 0.8);
    c.restore();
    for (const r of w.rockets) missile(c, r, w.tick);
    beam(c, w);
    for (const s of w.shots) round(c, s, X(s), Y(s) + s.h / 2, w.tick);
    if (p.drain) tag(c, "EM  /  BOOST JAM", p.x, 469, "#e7b2ff");
    if (p.hurt > 0) boxOutline(c, 2, 2, 1346, 596, "#ff5440");
    for (const e of effects) fx(c, e.event, w.tick - e.at);
    if (w.phase === "alarm") {
      const half = w.level === 4 ? 404 : 75;
      const q = 1 - w.timer / 234;
      for (const sign of [-1, 1]) {
        const X = 675 + sign * half;
        glow(c, X, 6, 34, "#ff5c26");
        line(c, 675, 4, X, 4, "#ff661e66", 6);
        line(c, X, 4, X - sign * half * q, 4, "#ffb764", 6);
        polygon(c, [X - 11, 8, X, 24, X + 11, 8], "#ffb764", "#3b1609", 2);
      }
    }
    if (w.phase === "reward") {
      rect(c, 0, 0, 1350, 600, "#061418bb");
      label(
        c,
        stages[w.level].toUpperCase() + " DESTROYED",
        675,
        251,
        36,
        "#ffbc58",
      );
      label(
        c,
        [
          "",
          "BOOST ONLINE   /   450 MS RELOAD",
          "REGENERATING SHIELD ONLINE",
          "HEAVY SHELL ONLINE   /   300 MS RELOAD",
        ][w.level],
        675,
        314,
        23,
      );
      label(c, "+50 PTS    +30 HULL", 675, 369, 18, "#95cdbd");
    }
  };
}
