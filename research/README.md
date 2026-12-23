# Legacy lab

All experiments use the exact [2022 program](../original/js/main.js). The lab refuses a different game blob. The player never needs this directory to play. Use a separate checkout of this research commit after production changes.

## Reproduce from the repository root

Node 24.24 was used. The simulation has no dependencies. The following commands compare new observations against the committed results. The full pilot grid takes longer than the probes.

```sh
node research/tools/probes.cjs | diff - research/results/probes.json
node research/tools/pressure.cjs | diff - research/results/pressure.json
node research/tools/fixtures.cjs | diff - research/results/fixtures.json
node research/tools/sweep.cjs | diff - research/results/sweep.json
node research/tools/pilot.cjs | diff - research/results/pilot.json
node -e 'console.log(JSON.stringify(require("./research/tools/pilot.cjs").play(1,60,1,400,true)))' | diff - research/results/replay.json
```

For the browser and media checks, install Python Playwright, a Chromium binary, ImageMagick (identify), FFmpeg and ffprobe. Supply your local path to Chromium. The capture script overwrites the screen captures and browser report, so run in a disposable checkout to compare. Browser build, wall-clock smoke results, console errors, audio timing and pixels may vary.

```sh
curl -fsS https://ajax.googleapis.com/ajax/libs/jquery/3.3.1/jquery.min.js -o /tmp/tank-jquery.min.js
python research/tools/browser.py /tmp/tank-jquery.min.js /path/to/chromium
python research/tools/assets.py > /tmp/tank-assets.json
```

Tested with Python 3.12, Playwright 1.62 and headless Chromium 158.0.8127.0. The repository includes no dependency on a particular Chromium distribution. One run used a spare headless binary because the system launcher had no executable behind it.

## Evidence and limits

- [Legacy adapter](tools/legacy.cjs) runs the trusted source with local bindings for implicit globals, an integer clock, fake drawing and audio sinks, and an LCG (1664525, 1013904223, modulus 2³²). It runs draw logic including mutations. One frame dispatches timers due by that timestamp in deadline and insertion order before RAF. Milliseconds are multiplied by FPS to avoid rounding. Game start also performs its immediate update. A background tab, real scheduling jitter or different key repeat can change outcomes.
- [Probes](results/probes.json) deliberately arrange collisions, force transitions, pause frames or alter HP. These are defect reproductions. The synthetic fuel probe starts at power 120, so threshold rounding differs slightly from a fresh natural cycle.
- [Pilot grid](results/pilot.json) covers 600 starts with seeds 1–40 per cell, 400 s cutoff, 5 frame rates and 3 control periods. The zero interval means every frame. Median field uses the upper middle observation. The controller has perfect positions and a known firing rhythm. It responds only through key events. It is a reproducible strategy, neither optimal nor a human sample. Its cadence choices affect aim, dodge phase, fuel and fire behavior together. RNG consumption also depends on events such as explosions and electric particles.
- [Seed 1](results/replay.json) is the full control trace. Each event holds completed frame count, legacy keyCode and pressed (1 or 0). Enter starts the game separately. Repeated keydown is permitted. [Pressure](results/pressure.json) verifies the replay, classifies phases, counts newly observed units and samples ammo and hazards. Placement of a hit on an update boundary can shift a phase statistic by one tick.
- [Fixtures](results/fixtures.json) contain 10,000 selections per stage at seed 324 and forced boss entries with zero starting armor. For stage four the stale ID comes from the first ordinary runner, cooldown initially 1.5 s. Solo suppresses escorts and formations. Twelve identical solo outcomes are one deterministic situation. None of the fixtures establishes normal reachability.
- [Browser report](results/browser.json) separates a real-time keyboard, reload and CDN smoke test from a seeded replay. The captured jQuery 3.3.1 is hash-checked and served locally. The replay hooks timers, RAF and randomness after jQuery starts, mutes play calls and dispatches keyboard events into the real handlers. Rendering, image loads and game calculations run in Chromium. The winning trace is checked for score and stage. The late boss images use direct alarm entry and refill HP each tick to allow inspection. No live player win rate, hardware latency or GPU benchmark was measured.
- [Media manifest](results/assets.json) includes sizes, stream tags, durations and decoded dBFS levels before in-game volume scaling. Encoded metadata alone cannot settle rights.

## Recorded frames

| Incoming warning | Overlapping formation |
|---|---|
| ![Incoming](screens/warning.jpg) | ![Formation](screens/formation.jpg) |
| **First boss** | **Stage two** |
| ![First boss](screens/pursuit.jpg) | ![Wave](screens/crossfire.jpg) |
| **Alternating homing volley** | **Pull and charge** |
| ![Second boss](screens/tracking.jpg) | ![Charging](screens/charge.jpg) |
| **Field discharge** | **Stage three after the second kill** |
| ![Discharge](screens/discharge.jpg) | ![Third map](screens/level-three.jpg) |
| **Forced boss three** | **Forced boss four** |
| ![Sweep fixture](screens/fixture-3.jpg) | ![Burst fixture](screens/fixture-4.jpg) |


## Additional proposal checks

[Moving laser study](SWEEP.md) tests the designer’s intended break in the sweep against the original escorts and the electric fight. It adds a proposed collision layer and varies movement in isolated fixtures. The 2022 runtime remains unchanged.

Run `node research/tools/check.cjs` for an offline comparison of the seven numerical studies, replay regeneration and local Markdown links. This checks saved browser data without launching Chromium. Use the separate browser command above to generate a new report. [Fixed clock](tools/clock.cjs) compares the same trace across display rates. [Opening solver](tools/gap.cjs) enumerates legal horizontal paths through a proposed beam and escort overlap. Their results are [clock.json](results/clock.json) and [gap.json](results/gap.json).
