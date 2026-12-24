// Generate input edges for a browser, with no debug hooks in the shipped game.
import { start, step, continueRun } from "../src/game.ts";
import { CENTER, config } from "../src/model.ts";
import { cues, musicTrack, musicLevel } from "../src/cues.ts";
import { pilot } from "./pilot.mjs";
import assert from "node:assert/strict";
const coils = process.argv.includes("--coils");
const recordPass = process.argv.includes("--pass");
const take = { sounds: [], music: [] };
const mode = "Easy",
  seed = 2,
  w = start(config(mode, seed)),
  events = [],
  marks = {};
let prev = [];
while (w.phase !== "over" && w.phase !== "lost" && w.tick < 60000) {
  if (w.phase === "clear") {
    marks.clear = w.tick;
    continueRun(w);
    prev = [];
  }
  const cmd = pilot(w, true);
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
  // The browser drops held inputs on arrival. Reissue any continuing edge.
  if (w.time === 0 && w.phase === "approach") prev = [];
  if (w.departure && !marks.departure) marks.departure = w.tick;
  if (w.level === 2 && !marks.station) marks.station = w.tick;
  if (w.level === 2 && w.departure && !marks.install) marks.install = w.tick;
  if (
    w.level === 2 &&
    w.enemies.some((e) => e.family === "sniper" && e.wind > 0) &&
    !marks.sniper
  )
    marks.sniper = w.tick;
  if (recordPass || coils) {
    for (const sound of cues(w)) take.sounds.push([w.tick, ...sound]);
    const volume = musicLevel(w);
    const track = musicTrack(w);
    if (take.music.at(-1)?.[1] !== volume || take.music.at(-1)?.[2] !== track)
      take.music.push([w.tick, volume, track]);
    if (w.level === (coils ? 3 : 2) && w.time === (coils ? 60 : 180)) {
      console.log(
        JSON.stringify({
          mode,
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
    Math.abs(w.boss.x - CENTER) < 100
  )
    marks.laser = w.tick;
  if (w.arcs.some((a) => w.tick === a.land - 30) && !marks.arc)
    marks.arc = w.tick;
  if (w.boss?.stage === 4 && w.rockets.length && !marks.fort)
    marks.fort = w.tick;
  if (w.endlessTicks === 1800) marks.endless = w.tick;
}
if (recordPass || coils) assert.equal(w.level, coils ? 3 : 2);
else {
  assert(w.phase === "lost" || w.phase === "over");
  marks.result = w.tick;
  console.log(
    JSON.stringify({
      mode,
      seed,
      events,
      marks,
      score: w.stats.score,
      clearScore: w.clearScore,
      result: w.cleared
        ? "Survival ended"
        : w.phase === "lost"
          ? "Hull destroyed"
          : "Run over",
    }),
  );
}
