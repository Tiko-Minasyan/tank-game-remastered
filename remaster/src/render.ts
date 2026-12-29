import { drainerMount } from "./enemies.ts";
import { incomingCells } from "./pass/transfer.ts";
import { ease, lateArrivalTicks } from "./game.ts";
import { plating } from "./pass/units.ts";
import {
  disk,
  glow,
  sweeperHull,
  label,
  line,
  plate,
  polygon,
  rect,
  vehicle,
} from "./art.ts";
import type { C } from "./art.ts";
import { CENTER, RAIL, HEIGHT, clamp, stages, WIDTH } from "./model.ts";
import type { World, Boss, Fortress, Enemy, Rocket, Arc } from "./model.ts";
import {
  draining,
  capsuleAt,
  trapChargeTicks,
  breakRadius,
  beamWidth,
  beamStep,
  liveStrip,
  emitterY,
  ringAngle,
  ringChargeTicks,
  radiusAt,
  ringWidth,
  muzzleY,
  flight,
} from "./hazards.ts";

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
// The treads pivot to follow the rail. The armor rides the rotor.
function drainerPlates(
  c: C,
  x: number,
  y: number,
  playerX: number,
  layers: number,
) {
  if (!layers) return;
  const { angle, radius } = drainerMount(x, y, playerX, layers);
  c.save();
  c.rotate(angle);
  for (const d of [-1, 1]) {
    line(c, d * 12, 12, d * 17, radius - 2, "#1b1824", 7);
    line(c, d * 12, 12, d * 17, radius - 2, "#ae8379", 3);
  }
  for (let i = 0; i < layers; i++) {
    const v = radius - 7 * i;
    c.save();
    c.translate(0, v);
    polygon(
      c,
      [
        -23, -9, -13, -6, 0, -4, 13, -6, 23, -9, 21, -2, 11, 2, 0, 4, -11, 2,
        -21, -2,
      ],
      "#877e71",
      "#171420",
      2,
    );
    for (const d of [-1, 1]) {
      line(c, 0, -2, d * 20, -6, "#f8e5b9", 2);
      disk(c, d * 15, -2, 1.6, "#26222a");
    }
    rect(c, -4, 0, 8, 2, "#ff9c40");
    c.restore();
  }
  c.restore();
}
export function drawEnemy(c: C, w: World, e: Enemy, x: number, y: number) {
  const t = w.tick;
  if (draining(w, e)) bolt(c, x, y + 40, w.player.x, RAIL + 36, t, "#d14bf5");
  shadow(c, x, y + e.h * 0.6, e.w * 0.97);
  c.save();
  c.translate(x, y + e.h / 2);
  c.scale(e.w / 70, e.h / 70);
  const r =
    e.family === "launcher"
      ? w.rockets.find((r) => r.source === e.id && !r.origin)
      : undefined;
  c.save();
  vehicle(c, e.family, e.age, x, y, e.recoil, r?.port ?? -1, draining(w, e));
  c.restore();
  if (e.family === "drainer") drainerPlates(c, x, y, w.player.x, e.hp - 1);
  else plating(c, e.hp - 1);
  if (e.flash) disk(c, 0, 0, 30, "#ffeacd99");
  c.restore();
  if (e.ward || e.guarded) disk(c, x, y + 32, 44, "#6bdeff24", "#7ffaff", 3);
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
  if (b.action === "align" || b.action === "barrage") return "RING BURST";
  if (b.action === "seek" || b.action === "return")
    return "SWEEP  " + (b.x < CENTER ? "→" : "←");
  if (b.action === "sweep") return b.dir > 0 ? "SWEEP  →" : "←  SWEEP";
  return (
    (b.phase && b.arcAt < b.specialAt ? "RINGS" : "SWEEP") +
    "  " +
    Math.ceil(
      Math.max(
        0,
        (b.phase ? Math.min(b.arcAt, b.specialAt) : b.specialAt) - b.age,
      ) / 60,
    ) +
    "s"
  );
}
function renderBoss(c: C, w: World, b: Boss) {
  if (b.fort) {
    drawFort(c, w, b, b.fort);
    return;
  }
  shadow(c, b.x, 106, 148);
  c.save();
  c.translate(b.x, b.y);
  const charging =
    b.action === "return" ||
    b.action === "align" ||
    b.action === "barrage" ||
    b.action === "sweep";
  const heat =
    w.departure ||
    (b.action === "sweep" && Math.abs(b.x - b.gap) <= breakRadius)
      ? 0
      : charging
        ? 0.88 + 0.12 * Math.sin(w.tick * 0.32)
        : b.burst
          ? 1
          : clamp(1 - (b.fireAt - b.age) / 22, 0, 1);
  sweeperHull(c, b.x, b.y, w.tick, heat, b.phase);
  if (b.flash) glow(c, 0, 96, 80, "#fff0b988");
  c.restore();
}
// Until discharge the only tell is the charging collar on the moving gun.
// In flight draw the capsule and its wake, never the remaining path.
function drawCapsule(c: C, w: World) {
  const s = w.trapShot;
  if (!s || !w.boss) return;
  if ("release" in s) {
    const k = 1 - (s.release - w.tick) / trapChargeTicks;
    c.save();
    c.translate(w.boss.x, muzzleY);
    for (const d of [-1, 1]) {
      bolt(c, d * 39, -30, d * 5, 0, w.tick, "#a35aff");
      plate(c, d * 16 - 5, -12, 10, 24, "#453657", 3);
      rect(c, d * 16 - 3, -9, 6, 18 * k, "#ecc7ff");
    }
    glow(c, 0, 0, 39 + k * 48, "#ad31fff2");
    disk(c, 0, 0, 5 + k * 10, "#faf3ff", "#bd6aff", 3);
    c.beginPath();
    c.arc(0, 0, 30 - 10 * k, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * k);
    c.strokeStyle = "#e4aaff";
    c.lineWidth = 3;
    c.stroke();
    c.restore();
  } else {
    const p = capsuleAt(s, w.tick),
      tail = capsuleAt(s, w.tick - 2);
    line(c, tail.x, tail.y, p.x, p.y, "#9f53ff85", 16);
    line(c, tail.x, tail.y, p.x, p.y, "#e7bcff", 4);
    glow(c, p.x, p.y, 39, "#992bffd9");
    disk(c, p.x, p.y, 12, "#822ae1", "#ffccff", 2);
    disk(c, p.x, p.y, 7, "#fffaff");
  }
}
function missile(c: C, w: World, r: Rocket) {
  const y = RAIL + 36,
    left = r.due - w.tick,
    progress = 1 - left / (r.due - r.start);
  const heat = r.origin || left <= 12 ? "#ff522a" : "#ff9952";
  c.save();
  c.translate(r.x, y);
  const g = c.createLinearGradient(-r.radius, 0, r.radius, 0);
  g.addColorStop(0, "#ff520006");
  g.addColorStop(0.5, "#ff320069");
  g.addColorStop(1, "#ff520006");
  c.fillStyle = g;
  c.fillRect(-r.radius, -36, 2 * r.radius, 80);
  for (const d of [-1, 1]) {
    const x = d * r.radius;
    line(c, x, -36, x, 43, heat, 3);
    line(c, x, -36, x - 12 * d, -36, heat, 3);
    line(c, x, 42, x - 12 * d, 42, heat, 3);
    line(c, 12 * d, 0, 32 * d, 0, "#ffdcac", 3);
    line(c, 0, 12 * d, 0, 29 * d, "#ffdcac", 3);
  }
  disk(c, 0, 0, 6, heat, "#340f15", 2);
  c.beginPath();
  c.ellipse(0, 0, r.radius, 33, 0, 0, Math.PI * 2);
  c.strokeStyle = heat;
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 23, -Math.PI / 2, Math.PI * (2 * progress - 0.5));
  c.strokeStyle = "#fff4cf";
  c.lineWidth = 4;
  c.stroke();
  c.restore();
  if (r.origin) {
    const point = flight(r, w.tick),
      tail = flight(r, w.tick - 2);
    line(c, tail.x, tail.y, point.x, point.y, "#ff683389", 9);
    line(c, tail.x, tail.y, point.x, point.y, "#ffda87", 3);
    c.save();
    c.translate(point.x, point.y);
    c.rotate(-Math.atan2(r.x - r.origin.x, y - r.origin.y));
    glow(c, 0, -10, 26, "#ff6925fa");
    polygon(c, [-6, -12, 0, -36, 6, -12], "#fff8bd");
    polygon(c, [-7, -12, -6, 7, 0, 16, 6, 7, 7, -12], "#ff7031", "#2e1310", 2);
    rect(c, -4, -6, 8, 10, "#fff3e6");
    c.restore();
  } else if (r.source === undefined && left <= 12) {
    const h = RAIL + 38 - left * 44;
    line(c, r.x, h - 80, r.x, h, "#ff865f", 7);
    glow(c, r.x, h, 35, "#ff5423");
    disk(c, r.x, h, 9, "#fff");
  }
}
function energyRing(c: C, w: World, a: Arc) {
  const angle = Math.PI / 2 - ringAngle(a, w.tick);
  if (w.tick < a.start) {
    // Let the player read the next turn on the emitter while the previous
    // ring recedes. No advance projection of the crossing onto the rail.
    const charge = clamp(1 - (a.start - w.tick) / ringChargeTicks, 0, 1);
    if (!charge) return;
    glow(c, a.x, a.y, 34 + charge * 76, "#fa355770");
    const radius = 46 + charge * 10;
    c.save();
    c.globalAlpha = Math.min(1, charge * 5);
    c.beginPath();
    c.arc(a.x, a.y, radius, angle + a.half, angle - a.half + 2 * Math.PI);
    c.lineWidth = 4;
    c.strokeStyle = "#ff6189";
    c.stroke();
    for (const d of [-1, 1]) {
      const theta = angle + d * a.half;
      disk(
        c,
        a.x + radius * Math.cos(theta),
        a.y + radius * Math.sin(theta),
        5,
        "#c6fff4",
        "#0fb687",
        2,
      );
    }
    c.restore();
    return;
  }
  const r = radiusAt(a, w.tick);
  c.save();
  c.translate(a.x, a.y);
  c.beginPath();
  c.arc(0, 0, r, angle + a.half, angle - a.half + Math.PI * 2);
  for (const [width, color] of [
    [34, "#ff134033"],
    [ringWidth, "#ed184e"],
    [9, "#ff658c"],
    [3, "#fff7f6"],
  ] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  for (const d of [-1, 1]) {
    const theta = angle + d * a.half,
      X = r * Math.cos(theta),
      Y = r * Math.sin(theta);
    glow(c, X, Y, 31, "#45ffcebe");
    disk(c, X, Y, 8, "#d6ffed", "#19bd94", 3);
  }
  c.restore();
}
function marks(c: C, w: World) {
  for (const a of w.traps) {
    const on = w.tick >= a.start,
      color = on ? "#aa78ff" : "#eac6ff";
    c.save();
    c.globalAlpha = clamp((a.end - w.tick) / 40, 0.25, 1);
    for (const d of [-1, 1]) {
      const x = a.x + a.r * d;
      line(c, x, RAIL - 4, x, HEIGHT, color, 4);
      plate(c, x - 8, RAIL - 18, 16, 21, "#332c51", 3);
      disk(c, x, RAIL - 9, 5, color);
    }
    if (on) {
      rect(c, a.x - a.r, RAIL, a.r * 2, 80, "#6d22ed49");
      for (let i = 0; i < 16; i++) {
        const x =
          a.x - a.r + (((i * 2 * a.r) / 16 + w.tick * 0.63) % (2 * a.r));
        line(c, x, RAIL + 5, x - 13, HEIGHT, "#bd99ff70", 3);
      }
      bolt(c, a.x - a.r, RAIL - 7, a.x + a.r, RAIL - 7, w.tick, "#8e44e4");
    } else if (w.boss) {
      const b = w.boss;
      for (const d of [-1, 1])
        line(c, b.x, emitterY, a.x + d * a.r, RAIL - 10, "#cb97ffa6", 2);
      line(c, a.x - a.r, RAIL - 7, a.x + a.r, RAIL - 7, color, 2);
    }
    c.restore();
  }
  for (const r of w.rockets) missile(c, w, r);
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
  const b = w.boss ?? w.departure?.boss;
  if (b) renderBoss(c, w, b);
  else if (w.level === 3 && w.phase === "alarm") {
    // The approaching hull stays above the firing line until the alarm ends.
    const u = ease(1 - w.timer / lateArrivalTicks);
    c.save();
    c.translate(0, -201 * (1 - u));
    shadow(c, CENTER, 106, 148);
    c.translate(CENTER, -5);
    sweeperHull(c, CENTER, -5, w.tick, u * 0.5, 0);
    incomingCells(c, 3);
    c.restore();
  }
  marks(c, w);
}
export function stageOverlay(c: C, w: World, sinceEnrage: number) {
  if (w.boss && sinceEnrage < 85) tag(c, "ENRAGED", CENTER, 243, "#ff9161", 24);
  const p = w.player;
  drawCapsule(c, w);
  if (w.level === 3)
    for (const a of w.traps) {
      const k = (w.tick - a.start) / 14;
      if (k < 0 || k >= 1) continue;
      c.save();
      c.globalAlpha = 1 - k;
      glow(c, a.x, RAIL + 40, 72 + 45 * k, "#cc86fff5");
      for (const d of [-1, 1])
        bolt(
          c,
          a.x,
          RAIL + 40,
          a.x + d * a.r * Math.sqrt(k),
          RAIL + 15,
          w.tick,
          "#a03bff",
        );
      c.restore();
    }
  for (const a of w.arcs) energyRing(c, w, a);
  if (w.beam.length) {
    // Join only adjacent emissions, leaving actual interruptions open.
    c.beginPath();
    for (const [i, s] of w.beam.entries()) {
      const y = muzzleY + (s.age - 0.5) * beamStep;
      if (w.beam[i - 1]?.age !== s.age + 1) c.moveTo(s.x, y + beamStep / 2);
      c.lineTo(s.x, y);
      if (w.beam[i + 1]?.age !== s.age - 1) c.lineTo(s.x, y - beamStep / 2);
      if (liveStrip(s.age)) glow(c, s.x, y, 45, "#ff244986");
    }
    for (const [width, color] of [
      [beamWidth + 24, "#ff2a5335"],
      [beamWidth, "#eb1143"],
      [20, "#ff7294"],
      [8, "#fff2f8"],
    ] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
  }
  if (p.drain) tag(c, "EM  /  BOOST JAM", p.x, RAIL - 51, "#e7b2ff");
  if (w.phase === "alarm" && w.level !== 3)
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
}
