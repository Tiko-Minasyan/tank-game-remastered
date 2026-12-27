import { drawEnemy, stageHazards, stageOverlay } from "../render.ts";
import { reviewedUnit } from "./units.ts";
import { deck, coils, spark } from "./station.ts";
import { Transit, salvage, travel, wreck } from "./transfer.ts";
import { Effects, layer, noise } from "./effects.ts";
import type { World, Box } from "../model.ts";
import { WIDTH, HEIGHT, RAIL, CENTER, clamp } from "../model.ts";
import { departureTime } from "../game.ts";
import { waveLead } from "../enemies.ts";
import { surface, glow, rect, line, polygon } from "../art.ts";
import type { C } from "../art.ts";
import { rail, railgun, round, pursuer } from "./machines.ts";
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
  transit = new Transit();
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
    if (this.fx.failed) alpha = 1;
    const X = (b: Box) => b.px + (b.x - b.px) * alpha,
      Y = (b: Box) => b.py + (b.y - b.py) * alpha;
    const age = departureTime(w),
      failure = this.fx.failureAge,
      t = w.tick + Math.max(0, failure),
      { scroll, speed, lead } = travel(age + alpha),
      s = this.fx.shake,
      px = X(w.player) + lead;
    c.save();
    rect(c, 0, 0, WIDTH, HEIGHT, "#152333");
    c.translate((noise(t) - 0.5) * s, (noise(t + 100) - 0.5) * s);
    const ground = this.background(w.level);
    if (scroll)
      this.transit.draw(c, ground, this.background(w.level + 1), scroll, speed);
    else c.drawImage(ground, 0, 0);
    if (scroll < WIDTH) {
      c.drawImage(this.fx.ground.canvas, -scroll, 0);
      if (w.level > 2) {
        c.save();
        c.translate(-scroll, 0);
        stageHazards(c, w);
        c.restore();
      } else if (w.phase === "alarm" || w.boss || w.departure) {
        if (w.level === 2) coils(c, this.assets, w, alpha, scroll);
        else pursuer(c, this.assets, w, alpha, scroll);
      }
    }
    for (const e of w.enemies) {
      if (!reviewedUnit(c, this.assets, w, e, X(e), Y(e)))
        drawEnemy(c, w, e, X(e), Y(e));
      if (e.formation) {
        // Painted chevrons on the rear edge remain legible over fitted plates.
        const x = X(e),
          y = Y(e) + 7;
        for (const side of [-1, 1]) {
          line(c, x + side * 17, y, x, y + 8, "#302217", 9);
          line(c, x + side * 17, y, x, y + 8, "#ffdd58", 5);
        }
      }
    }
    this.fx.draw(c, t, true);
    if (w.departure && age >= 142 && age < 218) {
      const k = Math.sin(((age - 142) / 76) * Math.PI);
      glow(c, X(w.player), RAIL + 30, 130 * k, "#58e7ffc9");
    }
    if (failure >= 0) wreck(c, px, failure);
    else {
      if (speed > 0.05) {
        for (const y of [RAIL + 19, RAIL + 48]) {
          const plume = 110 * speed;
          glow(c, px - 44, y, 55 * speed, "#00dffff0");
          polygon(
            c,
            [px - 36, y - 7, px - 46 - plume, y, px - 36, y + 7],
            "#a6ffffda",
          );
        }
      }
      railgun(c, this.assets, w, px, alpha);
      salvage(c, w, px, scroll, alpha);
    }
    if (failure < 0)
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
    // The local shield ripple lasts one tick longer than the red hull
    // flash. Match edge durations so spillover never ends in a blue flash.
    const edgeTicks = w.player.hurt || w.player.shieldPulse - 1;
    if (edgeTicks > 0 && !w.departure) {
      const hull = w.player.hurt > 0;
      const color = hull ? "#ff3110" : "#1eaeff";
      c.save();
      c.globalAlpha = clamp((edgeTicks - Math.max(0, failure)) / 10, 0, 1);
      const v = c.createRadialGradient(
        CENTER,
        HEIGHT / 2,
        HEIGHT * 0.4,
        CENTER,
        HEIGHT / 2,
        (WIDTH * 5) / 9,
      );
      v.addColorStop(0, color + "00");
      v.addColorStop(1, color + (hull ? "78" : "49"));
      c.fillStyle = v;
      c.fillRect(0, 0, WIDTH, HEIGHT);
      for (const edge of [0, HEIGHT]) {
        const flash = c.createLinearGradient(
          0,
          edge,
          0,
          edge === 0 ? 86 : HEIGHT - 86,
        );
        flash.addColorStop(0, color + (hull ? "57" : "42"));
        flash.addColorStop(1, color + "00");
        c.fillStyle = flash;
        c.fillRect(0, 0, WIDTH, HEIGHT);
      }
      c.restore();
    }
    if (w.level > 2 && !w.departure) stageOverlay(c, w, t - this.fx.lastPhase);
    // One marker per wing so a Pincer never signals the empty center.
    if (failure < 0)
      for (const plan of w.plans) {
        if (w.time >= plan.due || plan.units.length < 3) continue;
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
