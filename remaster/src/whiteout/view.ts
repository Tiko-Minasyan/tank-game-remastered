import { rect, line, polygon, disk, glow } from "../art.ts";
import type { C } from "../art.ts";
import { field } from "../field.ts";
import { missile } from "../ordnance.ts";
import type { Rocket, Shot, Box } from "../model.ts";
import { clamp } from "../model.ts";
import { Effects, layer, noise } from "./effects.ts";
import type { Assets } from "./machines.ts";
import { vehicle, fortress, railgun, lamp } from "./machines.ts";
import { arrival, coreHP, duration, smooth, convoy } from "./mission.ts";
import type { Mission } from "./mission.ts";

const white = "#ecf3f7",
  amber = "#ffb449",
  cyan = "#54dcf1";
const mix = (a: number, b: number, n: number) => a + (b - a) * n;
const flags = {
  hull: "#ff845d",
  shield: "#5fbbff",
  boost: "#5fe1da",
  rounds: "#ffcf7b",
  heavy: "#ffd17f",
};
function text(
  c: C,
  s: string,
  x: number,
  y: number,
  n: number,
  color = white,
  align: CanvasTextAlign = "left",
  spacing = 0,
) {
  c.textBaseline = "middle";
  c.textAlign = align;
  c.fillStyle = color;
  c.font = "800 " + n + "px Barlow, sans-serif";
  c.letterSpacing = spacing + "px";
  c.fillText(s, x, y);
  c.letterSpacing = "0px";
}
function logo(c: C, x: number, y: number) {
  for (let i = 0; i < 3; i++) {
    const k = x + i * 10;
    polygon(
      c,
      [k, y + 13, k + 7, y - 13, k + 14, y - 13, k + 7, y + 13],
      i === 2 ? "#d38030" : amber,
    );
  }
}
function rail(c: C) {
  rect(c, 0, 513, 1350, 87, "#111e28");
  for (let x = 0; x < 1350; x += 32) {
    rect(c, x + 2, 518, 26, 82, "#25303a");
    rect(c, x + 5, 521, 4, 59, "#18202b");
    line(c, x + 29, 518, x + 29, 598, "#46505a", 2);
  }
  for (const y of [514, 531, 575, 596]) {
    rect(c, 0, y - 4, 1350, 10, "#0d131c");
    rect(c, 0, y - 4, 1350, 5, "#727c80");
    rect(c, 0, y - 5, 1350, 2, "#b2bdc4");
    for (let x = 0; x < 1350; x += 62) {
      rect(c, x, y - 5, 9, 8, "#2d363a");
      rect(c, x + 2, y - 5, 6, 3, "#7e888e");
    }
  }
  for (let x = 0; x < 1350; x += 106) {
    rect(c, x, 541, 104, 27, "#36434c");
    rect(c, x, 542, 104, 2, "#64717a");
    rect(c, x + 3, 547, 98, 18, "#1e2d36");
    rect(c, x + 9, 552, 85, 6, "#2e3b43");
    rect(c, x + 47, 553, 10, 3, "#efaf55");
    for (let j = 0; j < 6; j++) {
      const X = x + 13 + j * 15;
      polygon(c, [X, 519, X + 9, 519, X + 4, 526, X - 5, 526], "#d8a54d");
    }
  }
  for (let n = 0; n < 960; n++) {
    const x = noise(n) * 1350,
      j = noise(n + 1245);
    disk(c, x, 509 - j * 3, noise(n + 13) * 3.8, "#d2deeda3");
  }
}
function round(c: C, s: Shot, x: number, y: number) {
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
function lock(c: C, r: Rocket, t: number) {
  const n = clamp((t - r.start) / (r.due - r.start), 0, 1),
    x = r.x,
    y = 557;
  if (!r.launched) {
    c.save();
    c.setLineDash([4, 10]);
    c.lineDashOffset = -t * 0.86;
    line(c, r.originX, r.y, x, y, "#68200ead", 4);
    line(c, r.originX, r.y, x, y, "#ffb058", 2);
    c.restore();
    lamp(c, r.originX, r.y, 4 + n * 4, "#ff4e00");
  }
  const a = r.radius;
  const g = c.createLinearGradient(x - a, 0, x + a, 0);
  g.addColorStop(0, "#ff49082b");
  g.addColorStop(0.5, "#ff3802ca");
  g.addColorStop(1, "#ff49082b");
  c.fillStyle = g;
  c.fillRect(x - a, 513, 2 * a, 87);
  for (const side of [-1, 1]) {
    const k = x + side * a;
    line(c, k, 513, k, 599, "#ffae72", 4);
    for (const h of [514, 596]) {
      line(c, k, h, x, h, "#ce3e12", 5);
      line(c, k, h, x + side * a * (1 - n), h, "#fff4d5", 4);
    }
  }
  c.save();
  c.translate(x, 484);
  disk(c, 0, 0, 20, "#340f09d0", "#ff7844", 2);
  c.beginPath();
  c.arc(0, 0, 16, -Math.PI / 2, (n * 2 - 0.5) * Math.PI);
  c.lineWidth = 4;
  c.strokeStyle = "#ffbf66";
  c.stroke();
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    line(c, 9, 0, 25, 0, "#ffe9ac", 2);
  }
  disk(c, 0, 0, 4, "#ffb44a");
  c.restore();
}
function hud(c: C, m: Mission, t: number, watch: boolean, sound: boolean) {
  const w = m.w,
    b = m.hull,
    p = w.player;
  const grad = c.createLinearGradient(0, 0, 0, 65);
  grad.addColorStop(0, "#142633");
  grad.addColorStop(1, "#0a151f");
  rect(c, 0, 0, 1350, 760, "#0a161e");
  c.fillStyle = grad;
  c.fillRect(0, 0, 1350, 65);
  logo(c, 24, 32);
  text(c, "WHITEOUT", 73, 32, 29, white, "left", 1.5);
  rect(c, 238, 14, 1, 36, "#405363");
  const r = w.rockets[0],
    sniper = w.enemies.find((e) => e.wind > 0);
  let status = "",
    col = amber;
  if (m.finished) status = m.won ? "CORE DESTROYED" : "PASS LOST";
  else if (r) {
    status = r.launched
      ? "IN FLIGHT"
      : "MISSILE   " + ((r.due - w.tick) / 60).toFixed(1) + "s";
    col = "#ff895c";
  } else if (sniper) {
    status = "SNIPER   " + (sniper.wind / 60).toFixed(1) + "s";
    col = "#ff9160";
  } else if (m.door)
    status = "BAY OPEN   " + ((m.doorEnd - w.tick) / 60).toFixed(1) + "s";
  else if (!b)
    status = w.tick < arrival - 140 ? "INTERCEPT" : "FORTRESS INBOUND";
  else if (b.y >= 220) status = "FINAL STAND";
  else if (
    t - m.chargeAt < 56 &&
    b.fort!.fixed.some((v) => v.name === "engine" && v.hp)
  )
    status = "DRIVE SURGE";
  else if (b.fireAt - b.age < 35) status = "CANNON";
  else status = b.hp + " / " + coreHP;
  text(c, b ? "JUGGERNAUT" : "NORTH PASS", 267, 24, 22, white, "left", 1.5);
  text(c, status, 934, 24, 21, col, "right", 1.2);
  const hue = b ? "#ff7b48" : cyan,
    remain = b ? b.hp / b.max : Math.max(0, (arrival - t) / arrival);
  rect(c, 267, 43, 667, 8, "#31434f");
  rect(c, 267, 43, 667 * remain, 8, hue);
  if (b)
    for (let i = 1; i < 4; i++)
      rect(c, 267 + (667 * i) / 4, 42, 3, 11, "#101b23");
  const n = Math.max(0, (duration - w.tick) / 60);
  text(
    c,
    "0:" +
      Math.floor(n).toString().padStart(2, "0") +
      "." +
      Math.floor((n * 10) % 10),
    1058,
    32,
    34,
    n < 8 ? "#ff8059" : white,
    "right",
    1,
  );
  line(c, 1085, 14, 1085, 50, "#50606c");
  text(
    c,
    m.finished ? (watch ? "DEMO" : "END") : watch ? "TAKE OVER" : "LIVE",
    1150,
    32,
    19,
    watch ? amber : cyan,
    "center",
    1,
  );
  if (t - w.tick < 205) {
    polygon(
      c,
      [1219, 28, 1226, 28, 1235, 20, 1235, 44, 1226, 36, 1219, 36],
      white,
    );
    if (sound) {
      for (const rad of [10, 15]) {
        c.beginPath();
        c.arc(1232, 32, rad, -0.76, 0.76);
        c.lineWidth = 2.5;
        c.strokeStyle = white;
        c.stroke();
      }
    } else {
      line(c, 1240, 27, 1250, 37, amber, 2);
      line(c, 1240, 37, 1250, 27, amber, 2);
    }
    rect(c, 1297, 21, 6, 22, white);
    rect(c, 1308, 21, 6, 22, white);
  }
  rect(c, 0, 667, 1350, 1, "#4b5d68");
  function gauge(
    k: keyof typeof flags,
    x: number,
    width: number,
    value: string,
    fraction: number,
    segments = 1,
  ) {
    text(c, k.toUpperCase(), x, 705, 23, "#bdcbd3", "left", 1.9);
    text(c, value, x + width, 704, 26, flags[k], "right", 0.6);
    rect(c, x, 729, width, 10, "#283b49");
    rect(c, x, 729, width * fraction, 10, flags[k]);
    for (let i = 1; i < segments; i++)
      rect(c, x + (width * i) / segments - 2, 728, 4, 12, "#0a161e");
  }
  gauge("hull", 26, 206, String(Math.ceil(p.hp)), p.hp / 200, 4);
  gauge("shield", 276, 205, String(Math.floor(p.shield)), p.shield / 200, 4);
  gauge("boost", 525, 202, Math.ceil(p.fuel / 1.55) + "%", p.fuel / 155);
  gauge(
    "rounds",
    771,
    305,
    String(p.ammo).padStart(2, "0") + " / 10",
    (p.ammo + (p.load ? clamp(1 - p.load / 18, 0, 1) : 0)) / 10,
    10,
  );
  gauge(
    "heavy",
    1120,
    204,
    p.heavy ? Math.ceil(p.heavy / 60) + "s" : "READY",
    1 - p.heavy / 1320,
  );
}
export class View {
  fx = new Effects();
  bed = layer(1350, 600);
  a: Assets;
  constructor(assets: Assets) {
    const g = this.bed;
    this.a = assets;
    g.drawImage(assets.pass, 0, 0, 1350, 600);
    // Looming cold light at the entrance, trestle and hazard stripe below.
    const shade = g.createLinearGradient(0, 0, 0, 540);
    shade.addColorStop(0, "#11243450");
    shade.addColorStop(0.45, "#243c530e");
    shade.addColorStop(1, "#132b412b");
    g.fillStyle = shade;
    g.fillRect(0, 0, 1350, 540);
    rail(g);
  }
  draw(
    c: C,
    m: Mission,
    t: number,
    alpha: number,
    watch: boolean,
    sound: boolean,
  ) {
    const w = m.w,
      a = this.a;
    hud(c, m, t, watch, sound);
    c.save();
    c.translate(0, 66);
    c.beginPath();
    c.rect(0, 0, 1350, 600);
    c.clip();
    const magnitude = this.fx.shake;
    c.translate(magnitude * (noise(t) - 0.5), magnitude * (noise(t + 1) - 0.5));
    const X = (p: Box) => mix(p.px, p.x, alpha),
      Y = (p: Box) => mix(p.py, p.y, alpha);
    c.drawImage(this.bed.canvas, 0, 0);
    c.drawImage(this.fx.ground.canvas, 0, 0);
    // Distinct projected lanes for the incoming vehicles. They match actual spawns.
    for (const [at, , x] of convoy)
      if (at > w.tick && at - w.tick < 54) {
        const y = 15 + 3 * Math.sin(t * 0.2);
        polygon(
          c,
          [
            x - 14,
            y - 6,
            x,
            y,
            x + 14,
            y - 6,
            x + 14,
            y + 2,
            x,
            y + 10,
            x - 14,
            y + 2,
          ],
          "#ffb344",
          "#351608",
          2,
        );
      }
    if (m.hull) {
      fortress(c, a, m, t, alpha);
      const b = w.boss;
      if (b && b.fireAt - b.age < 35) {
        c.save();
        c.globalAlpha = (1 - (b.fireAt - b.age) / 35) * 0.52;
        line(c, b.x, b.y + 214, b.x, 550, "#de451555", 23);
        line(c, b.x, b.y + 214, b.x, 550, "#ffd37a", 2);
        c.restore();
      }
    }
    for (const e of w.enemies) {
      const x = X(e),
        y = Y(e) + e.h * 0.5;
      if (e.wind) {
        c.save();
        c.setLineDash([16, 6]);
        c.lineDashOffset = -t;
        line(c, x, y, e.mark, 555, "#5900009a", 4);
        line(c, x, y, e.mark, 555, "#ff503d", 2);
        c.restore();
        disk(c, e.mark, 557, 36, "#ff2b1733", "#ff4f21", 3);
      }
      vehicle(c, a, e, t, x, y);
    }
    this.fx.draw(c, t, true);
    for (const z of w.traps) field(c, z, w.tick);
    for (const r of w.rockets) lock(c, r, w.tick);
    railgun(c, a, m, t, X(w.player));
    for (const s of w.shots) round(c, s, X(s), Y(s) + s.h / 2);
    for (const r of w.rockets) missile(c, r, w.tick);
    this.fx.draw(c, t, false);
    for (let i = 0; i < 305; i++) {
      const r = noise(i + 2),
        x = ((noise(i + 0.4) * 1650 - (0.48 + r) * t + 8250) % 1650) - 100,
        y = ((noise(i + 10) * 710 + (0.6 + r * 1.53) * t) % 710) - 50;
      line(c, x, y, x - 3 * r, y + 4 * r, "#f5fdff88", r * 1.75 + 0.35);
    }
    if (w.player.hurt > 0) {
      const danger = c.createRadialGradient(675, 300, 250, 675, 300, 730);
      danger.addColorStop(0, "#ff690000");
      danger.addColorStop(1, w.player.shield ? "#41cdff60" : "#ff270572");
      c.fillStyle = danger;
      c.fillRect(0, 0, 1350, 600);
    }
    c.restore();
    if (m.finished && t - w.tick > 120) {
      c.save();
      c.globalAlpha = smooth((t - w.tick - 120) / 35);
      rect(c, 0, 267, 1350, 203, "#07111ce8");
      text(
        c,
        m.won
          ? "PASS SECURED"
          : w.player.hp <= 0
            ? "HULL DESTROYED"
            : "TIME EXPIRED",
        675,
        349,
        79,
        white,
        "center",
        3,
      );
      text(
        c,
        "BAYS JAMMED   " +
          m.stats.jammed +
          "      /      DRIVES DISABLED   " +
          m.stats.engines +
          "      /      MISSILES STOPPED   " +
          m.stats.cut,
        675,
        419,
        23,
        amber,
        "center",
        2,
      );
      c.restore();
    }
  }
}
