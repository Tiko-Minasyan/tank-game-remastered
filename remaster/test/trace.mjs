// Generate input edges for a browser, with no debug hooks in the shipped game.
import { start, step, continueRun } from "../src/game.ts";
import { config } from "../src/model.ts";
import { cues, musicLevel } from "../src/cues.ts";
import { pilot } from "./pilot.mjs";
import assert from "node:assert/strict";
const recordPass = process.argv.includes("--pass");
const take = { sounds: [], music: [] };
const seed = 5,
  w = start(config("Normal", seed)),
  events = [],
  marks = {};
let prev = [];
while (w.phase !== "over" && w.phase !== "lost" && w.tick < 60000) {
  if (w.phase === "clear") {
    marks.clear = w.tick;
    continueRun(w);
    prev = [];
  }
  const cmd = pilot(w);
  const input = [cmd.move < 0, cmd.move > 0, cmd.fire, cmd.boost, cmd.heavy];
  for (let i = 0; i < input.length; i++)
    if (!!input[i] !== !!prev[i])
      events.push([
        w.tick,
        ["ArrowLeft", "ArrowRight", "Space", "ShiftLeft", "KeyE"][i],
        !!input[i],
      ]);
  prev = input;
  step(w, cmd);
  if (w.departure && !marks.departure) marks.departure = w.tick;
  if (w.level === 2 && !marks.station) marks.station = w.tick;
  if (recordPass) {
    for (const sound of cues(w)) take.sounds.push([w.tick, ...sound]);
    const volume = musicLevel(w);
    if (take.music.at(-1)?.[1] !== volume) take.music.push([w.tick, volume]);
    if (w.level === 2 && w.time === 180) {
      console.log(
        JSON.stringify({
          seed,
          events,
          marks,
          ...take,
          ticks: w.tick,
          score: w.stats.score,
        }),
      );
      break;
    }
  }
  if (w.boss?.stage === 1 && w.boss.age === 65) marks.one = w.tick;
  if (w.boss?.action === "field" && !marks.coils) marks.coils = w.tick;
  if (
    w.boss?.action === "sweep" &&
    !marks.laser &&
    w.beam.length >= 20 &&
    Math.abs(w.boss.x - 675) < 100
  )
    marks.laser = w.tick;
  if (w.arcs.some((a) => w.tick === a.land - 30) && !marks.arc)
    marks.arc = w.tick;
  if (w.boss?.stage === 4 && w.rockets.length && !marks.fort)
    marks.fort = w.tick;
  if (w.endlessTicks === 1800) marks.endless = w.tick;
}
if (recordPass) assert.equal(w.level, 2);
else {
  assert(w.cleared && w.endlessTicks && w.phase === "over");
  marks.result = w.tick;
  console.log(
    JSON.stringify({
      seed,
      events,
      marks,
      score: w.stats.score,
      clearScore: w.clearScore,
    }),
  );
}
