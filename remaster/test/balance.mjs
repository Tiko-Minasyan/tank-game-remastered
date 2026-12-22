// Same seed indices, no retries or direct entries. Compares this pilot only.
import { run } from "./pilot.mjs";
const count = Number(process.argv[2] ?? 100);
for (const mode of process.argv.length > 3
  ? process.argv.slice(3)
  : ["Easy", "Normal", "Hard", "Classic"]) {
  const wins = [0, 0, 0, 0],
    reached = [0, 0, 0, 0];
  let first = null;
  for (let seed = 1; seed <= count; seed++) {
    const r = run(mode, seed);
    if (r.clear && first === null) first = seed;
    for (const [level, phase] of r.trace) {
      if (phase === "fight") reached[level - 1]++;
      if (phase === "reward" || phase === "clear") wins[level - 1]++;
    }
  }
  console.log(JSON.stringify({ mode, count, reached, wins, first }));
}
