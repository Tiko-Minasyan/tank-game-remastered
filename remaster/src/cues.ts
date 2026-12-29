import { CENTER, RAIL } from "./model.ts";
import type { World } from "./model.ts";
import { departureTime } from "./game.ts";

export const samples = [
  "ice",
  "grid",
  "induct",
  "arc",
  "zap",
  "warn",
  "motor",
  "install",
  "cannon",
  "armor",
  "clang",
  "loader",
  "explode",
  "rumble",
  "main",
] as const;
export type Sample = (typeof samples)[number];
export type Sound = [Sample, number, number, number];
// The recorder and the live mix share this event mapping. Repeated hits
// alternate pitch slightly without consuming any simulation randomness.
export function cues(w: World) {
  const result: Sound[] = [];
  const add = (id: Sample, gain: number, pitch = 1, x = CENTER) =>
    result.push([id, gain, pitch, (x - CENTER) / 900]);
  const age = departureTime(w);
  if (w.departure) {
    if ([15, 31, 44].includes(age))
      add("explode", 0.32, 1.4, w.departure.wreck);
    if (age === 61) add("explode", 0.94, 0.82, w.departure.wreck);
    if (age === 115) add("install", 0.56, 0.83);
    if (age === 151 || age === 161) add("clang", 0.42, age === 151 ? 1 : 1.17);
    if (age === 180) add("motor", 0.56, 0.74);
  }
  const b = w.boss;
  if (b?.stage === 1 && b.action === "patrol" && b.specialAt - b.age === 35)
    add("motor", 0.45, 0.85, b.x);
  for (const { x, y, kind } of w.events) {
    const pitch = 1 + (((w.tick * 7) % 5) - 2) * 0.04;
    switch (kind) {
      case "trapCharge":
        add("induct", 0.55, 1.35, x);
        break;
      case "trapFire":
        add("zap", 0.54, 1.65, x);
        break;
      case "trapImpact":
        add("arc", 0.48, 1.32, x);
        break;
      case "cutoff":
        add("zap", 0.31, 0.52, x);
        break;
      case "laser":
        add("zap", 0.48, 1.32, x);
        break;
      case "launch":
        add("cannon", 0.36, 1.28, x);
        add("motor", 0.38, 1.7, x);
        break;
      case "ring":
        add("zap", 0.73, 0.62, x);
        add("rumble", 0.42, 1.38, x);
        break;
      case "alarm":
        add("warn", 0.49, w.phase === "alarm" ? 0.66 : 1.08, x);
        if (w.phase === "alarm") add("motor", 0.46, 0.72);
        break;
      case "load":
        add("loader", 0.135, 1.32, x);
        break;
      case "shot":
        add("cannon", 0.57, pitch, x);
        add("loader", 0.22, 0.91, x);
        break;
      case "hurt":
        add("armor", 0.67, 0.8, x);
        add("clang", 0.41, 0.82, x);
        break;
      case "bolt":
        add("zap", 0.41, pitch, x);
        break;
      case "discharge":
        add("arc", 0.72, 1, x);
        add("rumble", 0.51, 1.13, x);
        break;
      case "rifle":
        add("main", 0.51, 1.32, x);
        add("clang", 0.44, 1.7, x);
        break;
      case "gun":
        add("cannon", 0.4, 0.76, x);
        break;
      case "absorb":
        add("zap", 0.43, 0.71, x);
        break;
      case "plate":
      case "break":
        add("armor", 0.52, 1.42, x);
        add("clang", 0.43, 1.13, x);
        break;
      case "hit":
        add("clang", 0.32, pitch * 1.14, x);
        break;
      case "destroy":
        if (w.phase !== "reward") add("explode", 0.51, pitch * 1.49, x);
        break;
      case "failure":
        add("armor", 0.76, 0.66, x);
        add("explode", 0.9, 0.82, x);
        add("rumble", 0.58, 0.78, x);
        break;
      case "breach":
        add("explode", 0.85, 0.86, x);
        add("rumble", 0.36, 1.1, x);
        break;
      case "boom":
        add(
          "main",
          y === RAIL + 20 ? 0.76 : 0.64,
          y === RAIL + 20 ? 0.77 : 1.05,
          x,
        );
        break;
      case "lock":
        add("loader", 0.36, 1.32, x);
        break;
      case "blast":
        add("explode", 0.72, 1, x);
        break;
      case "phase":
        add("rumble", 0.6, 1.12, x);
        add("warn", 0.44, 0.8, x);
        break;
      case "charge":
        if (w.level === 2 && y === RAIL + 20) add("induct", 0.62, 1, x);
        else add("motor", 0.34, y < 220 ? 1.38 : 0.79, x);
        break;
      case "shock":
        add("install", 0.15, 2, x);
        break;
      case "reward":
        if (w.level > 2) add("install", 0.43);
        break;
      case "ready":
        add("install", 0.33, 1.45);
        break;
    }
  }
  return result;
}
export const musicTrack = (w: World) =>
  w.level + Number(departureTime(w) >= 185) === 2 ? "grid" : "ice";
export const musicLevel = (w: World) =>
  w.departure
    ? departureTime(w) < 185
      ? 0.055
      : 0.12
    : w.boss?.phase
      ? 0.245
      : w.boss
        ? 0.22
        : 0.17;
