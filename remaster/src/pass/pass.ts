import { drawEnemy, stageHazards, stageOverlay } from "../render.ts";
import { reviewedUnit } from "./units.ts";
import { deck, coils, spark } from "./station.ts";
import { Effects, layer, noise } from "./effects.ts";
import type { World, Box } from "../model.ts";
import { WIDTH, HEIGHT, RAIL, CENTER, clamp } from "../model.ts";
import { departureTime, ease } from "../game.ts";
import { waveLead } from "../enemies.ts";
import { surface, glow, rect, line, polygon } from "../art.ts";
import type { C } from "../art.ts";
import { rail, railgun, round, pursuer, lamp } from "./machines.ts";
import type { Assets } from "./machines.ts";

const get = (id: string) => document.getElementById(id) as HTMLImageElement;
export class Pass {
  assets: Assets = {
    coils: get("coils"),
    bridge: get("bridge"),
    units: get("units"),
    pursuer: get("pursuer"),
    station: get("station"),
  };
  fx = new Effects();
  bridge = layer(WIDTH, HEIGHT);
  station = layer(WIDTH, HEIGHT);
  terrain = new Map<number, HTMLCanvasElement>();
  background(level: number) {
    if (level === 1) return this.bridge.canvas;
    if (level === 2) return this.station.canvas;
    if (!this.terrain.has(level)) {
      const ground = surface(level);
      rail(ground.getContext("2d")!, false);
      this.terrain.set(level, ground);
    }
    return this.terrain.get(level)!;
  }
  async ready() {
    await Promise.all(Object.values(this.assets).map((a) => a.decode()));
    await document.fonts.ready;
    for (const key of ["bridge", "station"] as const) {
      const c = this[key];
      // Crop to the continuous load-bearing surface without narrowing the arena.
      const img = this.assets[key],
        inset = img.width * 0.14;
      c.drawImage(
        img,
        inset,
        0,
        img.width - 2 * inset,
        img.height,
        0,
        0,
        WIDTH,
        HEIGHT,
      );
      const shade = c.createLinearGradient(0, 0, 0, RAIL + 12);
      shade.addColorStop(0, "#07142465");
      shade.addColorStop(0.45, "#243c5311");
      shade.addColorStop(1, "#132b4142");
      c.fillStyle = shade;
      c.fillRect(0, 0, WIDTH, RAIL + 20);
      if (key === "station") deck(c);
      rail(c, key === "bridge");
    }
  }
  draw(c: C, w: World, alpha: number) {
    const X = (b: Box) => b.px + (b.x - b.px) * alpha,
      Y = (b: Box) => b.py + (b.y - b.py) * alpha;
    const age = departureTime(w),
      t = w.tick,
      scroll = WIDTH * ease((age - 182 + alpha) / 110),
      s = this.fx.shake;
    c.save();
    rect(c, 0, 0, WIDTH, HEIGHT, "#152333");
    c.translate((noise(t) - 0.5) * s, (noise(t + 100) - 0.5) * s);
    const power = w.level === 2;
    c.drawImage(this.background(w.level), -scroll, 0);
    c.drawImage(this.fx.ground.canvas, -scroll, 0);
    if (scroll) {
      c.drawImage(this.background(w.level + 1), WIDTH - scroll, 0);
      // A nearby bridge girder crosses faster than the ground during departure.
      const x = WIDTH + 130 - scroll * 1.21;
      rect(c, x - 36, 0, 77, RAIL - 10, "#01080f55");
      rect(c, x - 32, 0, 56, RAIL - 10, "#1c252a");
      for (let y = 0; y < RAIL - 6; y += 62) {
        line(c, x - 28, y, x + 22, y + 62, "#596065", 9);
        line(c, x + 22, y, x - 28, y + 62, "#424e56", 8);
        lamp(c, x - 27, y, 3, "#ff9121");
      }
    }
    if (w.level > 2) stageHazards(c, w);
    else if (w.phase === "alarm" || w.boss || w.departure) {
      if (power) coils(c, this.assets, w, alpha, scroll);
      else pursuer(c, this.assets, w, alpha, this.fx.lastBoss, scroll);
    }
    for (const e of w.enemies) {
      if (!reviewedUnit(c, this.assets, w, e, X(e), Y(e)))
        drawEnemy(c, w, e, X(e), Y(e));
    }
    this.fx.draw(c, t, true);
    if (w.departure && age >= 142 && age < 218) {
      const k = Math.sin(((age - 142) / 76) * Math.PI);
      glow(c, X(w.player), RAIL + 30, 130 * k, "#58e7ffc9");
    }
    railgun(c, this.assets, w, X(w.player), alpha);
    for (const s of w.shots)
      if (s.type === "bolt") spark(c, s, t, X(s), Y(s) + s.h / 2);
      else round(c, s, X(s), Y(s) + s.h / 2);
    this.fx.draw(c, t, false);
    for (let i = 0; w.level === 1 && i < 230 && scroll < WIDTH; i++) {
      const r = noise(i + 2),
        x =
          ((noise(i + 0.4) * (WIDTH + 300) - (0.48 + r) * t + 165000) %
            (WIDTH + 300)) -
          100 -
          scroll * (1 + r * 0.21),
        y =
          ((noise(i + 10) * (HEIGHT + 110) + (0.6 + r * 1.53) * t) %
            (HEIGHT + 110)) -
          50;
      line(c, x, y, x - 3 * r, y + 4 * r, "#f5fdff8c", r * 1.75 + 0.35);
    }
    if (w.player.hurt > 0 && !w.departure) {
      const v = c.createRadialGradient(
        CENTER,
        HEIGHT / 2,
        HEIGHT * 0.4,
        CENTER,
        HEIGHT / 2,
        (WIDTH * 5) / 9,
      );
      v.addColorStop(0, "#ff552000");
      v.addColorStop(1, "#ff271578");
      c.fillStyle = v;
      c.fillRect(0, 0, WIDTH, HEIGHT);
    }
    if (w.level > 2) stageOverlay(c, w, t - this.fx.lastPhase);
    // One marker per wing so a Pincer never signals the empty center.
    for (const plan of w.plans) {
      if (plan.units.length < 3) continue;
      // Pincers are built in symmetric pairs, inner to outer.
      const groups =
        plan.name === "Pincer"
          ? [0, 1].map((side) => plan.units.filter((_, i) => i % 2 === side))
          : [plan.units];
      for (const group of groups) {
        const xs = group.map((u) => u.x),
          left = Math.min(...xs) - 35,
          right = Math.max(...xs) + 35;
        const f = clamp(1 - (plan.due - w.time - alpha) / waveLead(w), 0, 1);
        const mid = (left + right) / 2,
          fill = ((right - left) * f) / 2;
        rect(c, left, 0, right - left, 12, "#190e0be0");
        for (const [x, dir] of [
          [left, 1],
          [right, -1],
        ]) {
          line(c, x, 5, x + dir * fill, 5, "#ff9325", 7);
          polygon(
            c,
            [x - 4, 0, x + dir * 15, 0, x, 22],
            "#ffb448",
            "#331904",
            2,
          );
        }
        glow(c, mid, 1, 32, "#ff7c1966");
      }
    }
    c.restore();
  }
}
