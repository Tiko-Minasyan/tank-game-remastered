# Whiteout · a playable Juggernaut experiment

Open [whiteout.html](whiteout.html) with the adjacent `art/whiteout/` folder. **Play** gives you 45 seconds. **Watch run** starts a rehearsed pilot. Press a movement or firing control, or select **Take over**, to continue from that exact position. The pilot uses normal inputs. The simulation and resource state stay live through the handoff.

The question for review is whether you can read the attack, identify its source and choose a response while moving. Try the run once with M to mute it. If an attack is confusing, note the time left, which lane you chose and what you thought the machine was doing. The art, numbers and time limit are experiments. The [campaign spec](../CAMPAIGN_SPEC.md) still governs the four-stage game.

## How to fight

Move with A/D or the arrows. Hold Space to fire, Shift to boost while moving and E for a heavy shell. P or Escape pauses. On touch, use landscape and the buttons below the rail. Keep an eye on the ten-round magazine. Taking a break from shooting lets it refill. Emptying it removes the initial reload delay. The heavy shell has its own 22-second cooldown and deals splash damage.

| Signal | Decision |
|---|---|
| Chevron above the bridge | Move to intercept the incoming vehicle. A breach costs 50 even if you are far away. |
| Blue pulse from a drone or powered projector | A segmented ring absorbs one point. Destroying the source prevents future transfers. Existing rings stay until broken. The gold plow is a timed frontal block. |
| Dotted orange sight and highlighted section of the rail | Kill the launcher before release or move your center outside the marked interval. The timer counts down to impact. The missile travels independently for the final 12 ticks. |
| Red sniper sight | Move away from the aim point near the end of the lock. Violet electrodes slow you between the contacts, so save fuel if that route will close. |
| Opening shutter with arrows | Hit the door during its 116-tick opening to cancel that order. Four damage destroys the door. An enemy that already left keeps moving. |
| Power running out of the core | Follow the lines to the two selected systems. The orange rack and blue projector alternate with a violet trap emitter and auxiliary barrels. Each system has five HP. |
| Arrows at the treads | Break a six-HP drive to shorten the next surge by 31 pixels. The surviving drive can still advance. Both disabled prevents further descent. At the stop the cannon fires faster. |
| Glowing orange center | Hit it at any time. You can skip all the other parts if you survive the final approach. |

## What the recording shows

The convoy includes a launcher, a sniper, guards, runners and a drone. The fortress arrives at 11 seconds. In the default run the first vehicle exits at 15.4 seconds. At roughly 19 seconds, a heavy hit and follow-up fire destroy the left door and drive. Watch the other shutter close under fire at 20.4 seconds, compare the paired electrodes around 25 seconds and see the rocket warning disappear when the rack breaks at 35.1 seconds. The core falls at tick 2,429, about 40.48 seconds. The remaining footage covers the chain of explosions and result.

## Reproduce and compare

From this directory on Node 24, run `npm ci`, `npm test`, `npm run build` and `npm run whiteout`. The last command builds the checkout page and the one-file offline copy in `dist/Whiteout.html`. Only the checkout page needs nearby images. Use `node test/whiteout-routes.mjs` to regenerate these comparisons.

The same Normal seed 41 practice start has 200 hull and 200 shield. The script asserts equality of the full world at tick 660, with 200 hull, 166.63 shield, two rounds, 10.7 fuel and a ready heavy shell. Time in the table starts at that tick. Damage is the sum of actual shield and hull decreases after arrival, counting each separately before recovery. Remaining points include recovery and the victory bonus of up to 30 hull. Values are rounded. Missile counts start at arrival and include any surviving truck.

| Pilot | Result | Fight time | Drives broken | Bays jammed / units released | Missiles cut / launched | Heavy shots | At stop | Damage | Points left |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Core, early dodge | Lost with 1 core HP | 24.02 s | 0 | 0 / 4 | 0 / 3 | 1 | 6.07 s | 449 | 0 |
| Core, later dodge | Clear | 21.68 s | 0 | 0 / 3 | 0 / 3 | 1 | 4.07 s | 422 | 52 |
| Both drives first | Clear | 27.48 s | 2 | 1 / 2 | 0 / 4 | 2 | 0 s | 228 | 227 |
| Mixed, Watch run | Clear | 29.48 s | 1 | 2 / 1 | 1 / 3 | 2 | 0 s | 174 | 286 |

The first two routes differ only in the vertical position that triggers a dodge. Tracking the core can expose you to a burst on the return trip. The drive route spends another 5.8 seconds compared with the faster clear and avoids the last stand. The mixed pilot also holds a safe position through a volley, so its advantage cannot be attributed to component choice alone. These pilots can see exact coordinates and respond on any tick. Human reaction times, comprehension, enjoyment and the 45-second deadline still need playtesting.

## Implementation boundaries

[Mission](src/whiteout/mission.ts) passes an encounter callback to the existing [game tick](src/game.ts). The campaign still defaults to its own director. The shared player, collision, rocket, shield, trap, scoring and victory rules apply. This test fixes the convoy and power sequence and uses a 54-HP core, two doors, two drives and four visible systems. There are no reserve swaps, saves, campaign rewards or next stage here. A drive surge starts 55 ticks after its cue and runs for 60 ticks. The descent limit stays at y = 220. A core kill on the deadline wins.

[The pilot](src/whiteout/demo.ts), [scene](src/whiteout/scene.ts) and [browser controls](src/whiteout/main.ts) are separate from the mission. The simulation runs at 60 ticks per second. [Tests](test/whiteout.test.mjs) exercise five frame schedules, bay release, missile ownership, loss, the final tick, power expiry, route tradeoffs and rapid steering reversals. Simulated frame schedules do not measure real device performance.

For browser tests install Python Playwright and Chromium. Run `python test/whiteout.py`, `python test/ui.py` and `python test/browser.py`. An optional first argument selects a Chromium executable. To recreate the recording with FFmpeg and libx264, run `python test/record-whiteout.py` with an optional `--chromium /path/to/chromium`. It drives the built Watch run at 60 Hz, encodes the canvas for 45 seconds and adds a stereo mix of the same tick events. The video uses peak limiting, while the live game uses Web Audio compression. The video omits DOM controls outside the canvas. Outputs under `dist/` are ignored.

## Asset ledger and next review

- The original generated winter bridge, six-vehicle sheet and fortress hull live in [art/whiteout](art/whiteout). They were generated for this prototype with OpenAI image generation and stored as WebP. The bridge, hull and units use separate layers. No 2022 game sprites or sounds are used here.
- [Machines](src/whiteout/machines.ts) draws the carriage, recoil, moving treads, armor, launcher shutters, rotors and working modules. [Effects](src/whiteout/effects.ts) generates particles, smoke textures, scorch marks and fragments. [View](src/whiteout/view.ts) draws projectiles, weather, warnings and resource indicators.
- [Sound](src/whiteout/sound.ts) synthesizes percussion, bass, melodic parts and effects. No sampled music is bundled. Barlow Condensed 800 is embedded from the pinned Fontsource package with the SIL Open Font License in both pages.

Before adapting this across the campaign, check whether first-time players recognize the ward transfer, understand the missile release boundary, notice the jam and opt to sacrifice core damage for an engine. Compare laptop speakers, headphones, mute and real phone controls. The current sequence is a single authored test. Art direction, reserve replacements, stage pacing and campaign balance remain open.
