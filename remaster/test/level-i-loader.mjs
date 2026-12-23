// Disposable copies isolate the loader from every other change in the handoff.
// Keep the production module and RNG untouched. Run from remaster/ on Node 24.
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const count = Number(process.argv[2] ?? 100);
const firstSeed = Number(process.argv[3] ?? 1);
const dir = mkdtempSync(join(tmpdir(), "north-pass-"));
try {
  for (const trial of ["reset", 36, 42, 45, 48]) {
    const root = join(dir, String(trial));
    mkdirSync(join(root, "test"), { recursive: true });
    cpSync("src", join(root, "src"), { recursive: true });
    cpSync("test/pilot.mjs", join(root, "test/pilot.mjs"));
    const load = (path) => import(pathToFileURL(join(root, path)));
    const patch = (file, a, b) => {
      const path = join(root, "src", file);
      const text = readFileSync(path, "utf8");
      assert.equal(
        text.split(a).length,
        2,
        "Review experiment against updated source",
      );
      writeFileSync(path, text.replace(a, b));
    };
    if (trial === "reset")
      patch(
        "player.ts",
        "if (!p.load) p.load = reload(w.level);",
        "p.load=(p.ammo?36:0)+reload(w.level);",
      );
    patch(
      "model.ts",
      "level < 2 ? 48",
      "level < 2 ? " + (trial === "reset" ? 36 : trial),
    );
    const { pilot, selectTarget } = await load("test/pilot.mjs"),
      { start, step } = await load("src/game.ts"),
      { config } = await load("src/model.ts");
    for (const reserve of trial === 48 ? [0, 1, 2, 3] : [0]) {
      let arrival = 0,
        wins = 0,
        seconds = 0,
        empty = 0,
        fightTicks = 0,
        thirdEscort = 0,
        breaches = 0;
      for (let seed = firstSeed; seed < firstSeed + count; seed++) {
        const w = start(config("Normal", seed));
        while (w.phase === "approach" || w.phase === "alarm") step(w, pilot(w));
        if (w.phase !== "fight") continue;
        arrival++;
        let escorts = 0;
        const first = w.tick,
          before = w.stats.breaches;
        while (w.phase === "fight" && w.tick - first < 60 * 180) {
          if (!w.player.ammo) empty++;
          fightTicks++;
          const intent = pilot(w);
          if (reserve && w.player.ammo <= reserve) {
            // Never spend the last reserve on the boss. Release a shot if an
            // escort passes the exact same targeting test as the default pilot.
            const target = selectTarget(w);
            intent.fire =
              !!target &&
              !target.guarded &&
              Math.abs(target.x - w.player.x) < 32;
          }
          const due = w.plans.some((plan) => plan.due === w.time + 1);
          step(w, intent);
          if (due) escorts++;
        }
        breaches += w.stats.breaches - before;
        if (escorts >= 3) thirdEscort++;
        if (w.phase === "reward") {
          wins++;
          seconds += (w.tick - first) / 60;
        }
      }
      console.log({
        trial,
        reserve,
        thirdEscort,
        firstSeed,
        count,
        arrival,
        wins,
        secondsOnWins: +(seconds / wins).toFixed(2),
        emptyPercent: +((100 * empty) / fightTicks).toFixed(1),
        bossBreaches: breaches / arrival,
      });
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
