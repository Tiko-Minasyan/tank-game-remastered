# North Pass · Level I playtest build

23 December 2026 • `review/level-i` • score rules `level-i-1` • based on [the owner's handoff](../LEVEL_I_DESIGN.md) at `6e3d3ea`.

**Try Normal in campaign first.** Start with a new seed, then use the same seed to compare firing freely with keeping one shell for the next escort. Press P for the seed. Use Practice → Pursuer for immediate repetitions. Practice omits the approach, physical entry and carried resources. The trial keeps the Pursuer's 60 hull, shell damage, tracking, surge, escorts and enrage timing.

![Normal seed 5, just after a Pursuer shot with the escort triangle at the top of the bridge](review/north-pass.jpg)

## What to judge in play

1. With sound off, can you spot the orange drives winding up and tell a surge from a shot while looking at the rail? Watch for the red barrel and the engines on the sides. With sound on, does the warning still cut through repeated cannon fire?
2. Try aiming through the triangle's point and holding fire for three shots. Does the center look like the right place to stand? Record a seed and time if the trailing pair seem to ignore a centered shot.
3. Compare spending every round with holding one back. Note any unavoidable breach, where you turned and how many shells you had when the marker appeared. Check whether the thin green line makes slow hull recovery legible.
4. On the first victory, watch the upgrade and the ride to the power station. On the second, use Enter or tap Skip. Check the first moment that Shift works. Report any unwanted firing or movement on arrival.

**Recommendation.** Keep the 480 px cap and 800 ms continuous loader for this playtest. A one-shell reserve materially improves interception in two different test policies. If the extra wait feels dead even when conserving ammunition, compare 750 ms first. Leave the Pursuer's attack timing alone until we have player feedback.

## What's running

- **Approach.** The [director](src/enemies.ts) draws runners and sprinters at 5 to 1 from the start, with no ramp. Ordinary x is uniform in the intersection of [40, 1310] and the previous ordinary x ±480. The first spawn and formation centers are independent. Travel from the previous column takes at most 80 ticks at 6 px/tick. The cap does not bound the player's distance if they left that column.
- **Waves.** The first group enters at 15 s. Later gaps use 900 ticks times the density setting, rounded. Normal gives 1,089 ticks (18.15 s) with ordinary attempts every 109 ticks. The first escort is due 840 ticks after boss entry. Enraged groups schedule the next gap from 710 ticks. The marker spans the group for 90/75/66/60 ticks on Easy/Normal/Hard/Classic. It fills inwards until the lead edge enters. A single sound accompanies it.
- **Geometry.** Every third group starting with the first is a triangle. The other slots are 50% triangle, 25% wall and 25% mixed, with the wall share going to mixed during enrage. Each has three units. A triangle begins at y = −70 and −146, with its rear pair offset ±36. With a 15 px shell and 70 px targets the shared column is 13 px wide, strictly inside ±6.5. Three shots can clear it. A wall spans 318 px and the mixed version has a central sprinter.
- **Rush.** An ordinary sprinter moves at 1.35, winds up at 0.4 and launches at 5.4 px/tick, all scaled by preset speed. It rolls for 48 ticks then winds up for 24. Its first fast tick is 73. The mixed formation uses 2 px/tick initially so the row enters together. Later levels still use their existing sprinter schedule pending review.
- **Pursuer.** The 60 s approach is followed by a 108-tick drive-in. The HUD says inbound until the boss becomes hittable. Prior enemies can still reach the rail. Its muzzle warms for 11 ticks before fire, then flashes and recoils. At 18 HP the vents flare red. Base/angry firing gaps are 70/63 ticks on Normal and 60/54 on Classic. Surge speed is 7.5 versus the player's 6, for 100 ticks. The usual tracking speed is 3. The boss retains the established 150 × 200 collision rectangle including the barrel. Shots beside the barrel can still hit the boss. Check this visual mismatch in play before narrowing the hitbox.
- **Economy.** The 10-shell magazine starts loading when the first shell leaves. Firing never restarts a partly loaded round. At 9-tick recoil and 48-tick reload this gives 12 shots at full recoil cadence and 22 in ten seconds of continuous fire. Alpha gave 10 and 24 respectively. The base hull recovery changed from 0.3 to 0.5 per hit and from 0.6 to 0.15 per second. Normal multiplies both by 1.15. The thin bar tracks progress to the next whole point, separate from shield.
- **Departure.** Victory disarms the field, awards +50 and restores up to 30 HP once. The wreck cooks off, the carriage recenters, boost pods and a feed unit attach, and the rail scrolls into the power station. The 300-tick sequence freezes combat and partial reload progress. Full ammunition is granted at entry to II. Skipping shortens the run timer. Both paths enter II at time zero, centered, with 10 shells, 155 fuel, identical carried hull, score and random streams. The approach starts on the next tick. Continuing carries the new loader behavior with provisional intervals of 27 ticks in II–III and 18 in IV–V. The shared carriage, HUD and sound carry forward. Later enemy and boss art and mechanics await their own reviews.

## Evidence and limits

[Interception study](test/level-i-study.mjs), identical default control policy on seeds 1–100, no retries. The alpha comparison uses a separate checkout of `6e3d3ea`. The same seed can produce different encounters after a change to random draws. Breaches and hull are means among boss arrivals, duration is among victories. Rush counts include ordinary sprinters observed alive after their first tick and after at least one fast tick during approach.

| Metric | Normal alpha | Normal review | Classic alpha | Classic review |
|---|---:|---:|---:|---:|
| Arrivals / wins | 100 / 92 | 100 / 80 | 88 / 39 | 99 / 39 |
| Breaches at arrival | 0.60 | 0.11 | 1.55 | 0.78 |
| Hull at arrival | 180.44 | 195.65 | 142.88 | 168.05 |
| Ordinary rushes observed / sprinters | 12 / 540 | 184 / 611 | 26 / 632 | 246 / 739 |
| Mean fight seconds on wins | 38.14 | 47.91 | 39.98 | 48.45 |

**Isolated interception.** Start at x = 675 with full shells and an ordinary target at x = 1155. Move directly after a delay, fire when centered, advance the real projectile and require a kill. A Normal runner breaches in 197 ticks (3.28 s). The revised sprinter takes 168 ticks (2.80 s), down from 229. Delaying motion 18 ticks gives a kill at tick 111. The last successful delay is 84 ticks (1.40 s), or 73 on Classic. This assumes exact alignment, no competing threat and ammunition ready. Combinations can still cost hull.

### What the extra 50 ms buys

The [loader experiment](test/level-i-loader.mjs) changes only the loader in disposable source copies, then tests different firing decisions at 800 ms. All 500 fresh Normal seeds 501–1000 reached the boss in every trial. The reset variant restores alpha's 36-tick extra delay when rounds remain. All rows use the revised approach. The default pilot spends a shell whenever it has a target. Reserve policies refuse boss-only shots at or below the stated inventory. They can spend those rounds on aligned escorts.

| Loader | Reserve | Wins / 500 | Mean seconds on wins | Mean boss breaches | Fight ticks empty |
|---|---:|---:|---:|---:|---:|
| Alpha reset | 0 | 488 | 38.82 | 0.186 | 96.3% |
| Continuous 600 ms | 0 | 494 | 36.82 | 0.082 | 94.1% |
| Continuous 700 ms | 0 | 474 | 42.55 | 0.508 | 95.1% |
| Continuous 750 ms | 0 | 460 | 45.22 | 0.566 | 95.3% |
| Continuous 800 ms | 0 | 388 | 48.20 | 1.144 | 95.7% |
| Continuous 800 ms | 1 | 484 | 48.70 | 0.120 | 8.8% |
| Continuous 800 ms | 2 | 487 | 49.53 | 0.096 | 5.8% |
| Continuous 800 ms | 3 | 490 | 50.86 | 0.070 | 3.5% |

One reserve buys most of the gain. At 750 ms without a reserve, zero runs reached the third escort. At 800 ms, 365 did. Keeping one round at 800 ms reduced that count to 46. The length of the fight and the time of each enrage both affect exposure to escorts. Three rounds in reserve still gave 490 wins despite 376 third escorts. Reaching another group alone does not explain defeats. These are exact-state pilot results, with an upper limit of 180 seconds per fight. They do not predict player win rates.

### Staying in motion

At Classic speed a centered incoming shot requires 57.5 px clearance. Ten ticks of running cover 60 px. Continuous travel works without predicting the shot. Reversals near a wall or while lining up a group are more dangerous.

[Movement test](test/movement.mjs) uses the same campaign pilot until boss entry. From then on only the timed control reads the fire clock. Every other policy always moves and ignores incoming shots. The old sweep turns 310 px beyond the boss or 30 past the foremost enemy. The shorter boss route turns at 265 and allows 100 px past enemies, with a tighter boss aim of 37 px. Parameters were explored on seeds 1–20. The last column adds a single reserve to this shorter route. Each cell counts victories among arrivals.

| Mode and seed range | Arrivals | Timed | Full rail | Old sweep | Shorter route | Shorter + reserve |
|---|---:|---:|---:|---:|---:|---:|
| Normal 101–200 | 99 | 79 | 16 | 10 | 15 | 31 |
| Normal 301–400 | 100 | 73 | 18 | 5 | 23 | 33 |
| Classic 101–200 | 100 | 44 | 4 | 1 | 15 | 24 |
| Classic 301–400 | 99 | 41 | 5 | 3 | 6 | 30 |

## Visuals, sound and recording

- [Bridge and unit sheet](art/pass/) reuse the original generated Whiteout art from commit `1ba5ecb`. The tracked Pursuer and power station were generated for this build with OpenAI image generation. WebP textures are layered with [animated machinery](src/pass/machines.ts), [effects](src/pass/effects.ts) and [the pass renderer](src/pass/pass.ts). Weather gradually covers old tracks and scorch marks. The HUD is HTML/CSS outside the 1350 × 600 canvas, with an overall 16:9 frame and space for touch controls.
- [Audio](audio/) contains eleven trimmed MP3s from five new OpenAI audio generations for this build. They cover the ice music loop, gunfire, impacts, explosions and machinery. [Cue selection](src/cues.ts) maps events to volume, pitch and pan independently of simulation randomness. The mix drops during installation and rises again approaching II. No original 2022 audio or images enter the bundle. Title art and font provenance remain in [the art ledger](../ART_DIRECTION.md). Treat art, listening levels and release clearance as provisional.
- The [recorder](test/record-level-i.py) plays the actual portable build via keyboard edges at Normal seed 5. It captures every other simulation tick at 1280 × 720 and renders stereo audio offline from the same event list and clips. It includes the full approach, fight, destruction at 1:48.63, Level II arrival at 1:53.63 and three seconds of II. It is a pilot replay. Live input latency and speaker behavior are outside this test.
- Chromium 158 matched the unskipped keyboard trace through all four bosses and Survival, then repeated the Level I run and skipped with Enter. A separate live check confirmed music and shot playback, mute, re-enable, pause and resume in the browser audio graph. Emulated touch and viewport checks cover portrait and landscape. Human play, physical phone controls, Safari audio and recognition of all cues without sound still need review.

## Reproduce

Run from this directory with Node 24. The optional reference path must contain the old remaster's src and test directories. The loader test intentionally stops if its expected source statements change. The recording command needs Python Playwright, Chromium and ffmpeg with libx264. An optional Chromium executable follows the output path.

```sh
npm ci
npm test
npm run build
node test/level-i-study.mjs 100
node test/level-i-study.mjs 100 /path/to/alpha/remaster
node test/level-i-loader.mjs 500 501
node test/movement.mjs 101 100
node test/movement.mjs 301 100
python test/ui.py
python test/browser.py
python test/record-level-i.py North-Pass.mp4
```
