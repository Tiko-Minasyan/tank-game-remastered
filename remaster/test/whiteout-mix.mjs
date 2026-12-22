// Write a stereo float mix to stdout for the offline capture. Use the actual
// game sample bank and start every effect at its emitted simulation tick.
import { Mission, duration } from "../src/whiteout/mission.ts";
import { play } from "../src/whiteout/demo.ts";
import { bank, rate, sounds } from "../src/whiteout/sound.ts";
const m = new Mission(),
  clips = bank(),
  frames = (duration * rate) / 60,
  stereo = new Float32Array(2 * frames);
const cues = [];
for (let t = 1; t <= duration; t++) {
  if (!m.finished) m.advance(play(m));
  for (const [clip, gain, pan] of sounds(m, t))
    cues.push({ clip, gain, pan, at: (t * rate) / 60 });
}
if (!m.won)
  throw new Error("Playback no longer wins. Review the capture first.");
for (const { clip, gain, pan, at } of cues) {
  const data = clips[clip],
    angle = ((1 + Math.min(1, Math.max(-1, pan))) * Math.PI) / 4;
  const left = 0.72 * gain * Math.cos(angle),
    right = 0.72 * gain * Math.sin(angle);
  const end = clip === "music" ? (m.w.tick * rate) / 60 : frames;
  for (let i = 0; i < data.length && at + i < end; i++) {
    const sample = data[i] * Math.min(1, (end - at - i) / (0.08 * rate));
    stereo[2 * (at + i)] += sample * left;
    stereo[2 * (at + i) + 1] += sample * right;
  }
}
process.stdout.write(Buffer.from(stereo.buffer));
