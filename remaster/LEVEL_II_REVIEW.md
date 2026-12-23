# Level II review · Power Station

The December 23, 2026 build used rules ID `twin-coils-1`. It implemented [the Level II handoff](../LEVEL_II_DESIGN.md). This report is historical. The owner found the first two approaches too easy. See the [Pressure follow-up](PLAYTEST_II_REVIEW.md) for current timings, visuals and test results.

![Twin Coils discharging across the defense line](review/twin-coils.jpg)

## Try it

- Open the repository's [index.html](../index.html) after cloning. Normal with Retry level starts a campaign from North Pass. Set `?seed=5` for the recorded run's starting random streams.
- Choose **Practice → II / Power Station + boss** to try the approach with full supplies. **II Electromagnet · Twin Coils** starts at the fight. Both are unranked. Restart practice retains the selected entry point.
- In landscape, slide one thumb between the arrows. Hold an outer double arrow for boosted movement. Use the other thumb for Fire. Lifting, cancelling a touch or leaving the page releases the input. On desktop hold Shift while moving. Tap Skip or press Enter during either transfer.

## What to playtest

1. Let one gunner stay alive while intercepting a formation. Decide when its crossfire makes the detour worthwhile. A white front plate means another hit. Snipers turn toward the rail and charge a red sight. Kill them before they fire up close. Try a timed boost away at distance.
2. Try the boss muted. Watch the two coils, follow the rail markers and choose the longer exit. During attraction, fuel drains even when stationary. Discharge stops the pull and restores fuel for each tick of hull damage. Try boosting out after a bad pull. Check whether the rail edges and the 30% enrage are clear on the smaller screen.
3. Compare time spent waiting on an empty magazine, hull at both transfers and the value of keeping a shell in reserve. Report seed, difficulty, device, practice entry or campaign, time and any unreadable or unavoidable hit. Check whether the shield is useful without making mistakes free. The global repair rates, loader and initial shield charge remain trials.

## Rules to preserve

| System | This build |
|---|---|
| North Pass | Same legal center range 40–1310, continuous ground through both edges. The Pursuer's final 30% increases ordinary pursuit from 3 to 3.75 px/tick, keeps the 7.5 surge, shortens the reference shot beat from 60 to 45 and special recovery from 300 to 240. |
| Ammo | 10 shells, 9 ticks recoil. Continuous feed takes 48 ticks on I, 36 on II. The 600 ms loader supplies 1.67 shells/s. A 100 HP boss with no escorts or misses needs at least 90 reloads after the initial magazine, or 54 seconds plus flight time. |
| Station approach | 5,400 ticks followed by 108 ticks of arrival. No ramp. Ordinary spawns every 90 reference ticks, formations every 900 after the first, scaled by density. Independent 55% runner, 20% rusher, 20% gunner and 5% sniper selections. Older families roll 30% for one plate. No active-count limit or sniper lock exclusion in II. |
| Geography | Uniform integer spawn centers within ±675 of the last ordinary center and 40–1310. A 675 px shift takes 113 walking ticks or 57 boosted, costing 114 of 155 fuel. Normal spawns are 109 ticks apart. A player at the previous center can cover that worst shift by the next spawn with four boost ticks in the absence of other pressure. Overlapping threats can still force a choice. |
| Formations | Three-unit triangles, broad walls, mixed rusher lines or a two-wing pincer. Every unit starts above the playfield. Pincer warnings leave the center clear. Rushers wind up at tick 49 and accelerate at 73. |
| Gunner | Stops at y=204, strafes at 2 reference px/tick. 24-tick wind-up, 13 damage, 7.4 reference px/tick. Normal recovery is 84 reference ticks, 65 for enraged escorts before preset scaling. |
| Sniper | Stops at y=44. Sight tracks into the last two ticks of an 85-reference-tick charge. The final position is held for the last tick. Straight 17 px shot at 64 reference px/tick, 24 damage, swept collision. Fired rounds persist after a kill. |
| Twin Coils | Patrol speed 4 reference px/tick. Alternating sockets, eight 10-damage bolts six ticks apart. Horizontal steering changes by at most 0.48 px/tick each step. Volley interval 90 → 82 reference ticks. Armored gunners enter from above with one breakable plate. |
| Special | Pull for 200 ticks, discharge for 150. Attract at 2 reference px/tick and drain 1.5 fuel/tick during pull. Field spans boss center −250 to +285 and includes contact by either edge of the player's 80 px body. Each contact tick bypasses shield for 1 hull and restores 3 fuel up to 155. Recovery 800 → 625 ticks. |
| Victory | Disarm threats, award 50 points and repair up to 60 hull once. I and II have a skippable 300-tick salvage, fitting and travel sequence. Refill fuel and ammunition at arrival. Capture the new checkpoint then. |
| Recovery | All stages use 0.15 hull/s and 0.5 hull per direct hit, multiplied by preset recovery. Shield charges continuously at 1.5/s in active play. New capacity comes charged. After II, III and IV the caps are 60, 120, 200. Only the increase is granted. Missing shield never blocks overflow. Breach feedback appears at the base where the runner crossed. |

## Evidence and limits

- The [focused checks](test/level-ii.test.mjs) exercise real projectile travel and relative swept collision. On Normal, stationary until after launch, then boosting away, the last safe delay directly below a sniper was 2 ticks (33 ms). At 850 px separation it was 5 ticks (83 ms). Walking immediately or waiting 9 ticks (150 ms) failed at that distance. The shot rewards reading the charge. The timing may still be too strict for touch or for a player reacting to the projectile alone. Revisit with the owner.
- The existing four preset fixtures still clear with the same seeds and no retries. The old steering sometimes trapped the pilot under the field or left it aiming at guarded enemies during later approaches. Updated only the test policy for these failures. It considers visible projectile trajectories and can react on a single tick. The Normal trace matches across synthetic 30, 60, 120, 144 and 240 Hz. No new large seed sweep or human success-rate estimate.
- Offline Chromium replayed keyboard edges from tick 0 of Normal seed 5. I cleared at 6,663, II began at 6,963, first discharge at 13,470, II cleared at 16,566, III began at 16,866 with 60 shield. The browser matched 697 points at tick 16,926. The short recording cuts three chronological segments from that same input stream. Audio uses the game samples and cue timing, mixed offline over the cuts. The older full browser replay through V was not repeated for this review.
- [UI checks](test/ui.py) cover the root redirect, keyboard and emulated multitouch, pause, focus loss, practice restart and viewport fit. A two-contact slide from left to right boost while holding Fire consumed both fuel and shells and released cleanly. Real iPhone Safari, speaker balance and sustained performance on device remain unverified.
- III–V keep their existing encounters. Shared resources, controls, reward text, hit feedback, and the random stream carried in from II can change later play. A seed from an older rules version need not reproduce the same later layout. Older score records remain separate.

## Assets and reproduction

[Station renderer](src/pass/station.ts) uses the existing [station deck](art/pass/station.webp), [vehicle atlas](art/pass/units.webp) and new [transparent boss artwork](art/pass/coils.webp), generated for this project and converted to WebP. Canvas supplies the flush power channels, machinery, turret rotation, field, sparks, coil extraction and shield. [North Pass provenance](LEVEL_I_REVIEW.md#visuals-sound-and-recording) covers shared assets. The industrial music loop [grid](audio/grid.mp3) and electrical samples [induct](audio/induct.mp3), [arc](audio/arc.mp3) and [zap](audio/zap.mp3) were generated for this pass, cut and encoded as MP3. No 2022 assets were imported into the new build. Keep the release rights review open.

From this directory with Node 24, Python Playwright, Chromium and ffmpeg installed, use the following commands. Pass a local Chromium executable before `--coils` if needed. The recording is optional.

```sh
npm ci
npm test
npm run build
python test/ui.py
python test/record-level-i.py Twin-Coils.mp4 --coils
```
