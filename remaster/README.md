# Tank Game Remastered · Foundry R5 review build

Open [index.html](index.html) locally with the adjacent `art/` folder. No server or install is required to play. Opening the repository root launches this same game and preserves URL parameters. The [2022 game](../original/index.html) is in its own directory. The [campaign specification](../CAMPAIGN_SPEC.md) describes approved intent. The [Level I handoff](../LEVEL_I_DESIGN.md) refines the first encounter. See [R5 review](PRE_IV_R5_REVIEW.md) for current rules `pre-iv-5` and `pre-iv-5-compact`. [R3](PRE_IV_R3_REVIEW.md), [R2](PRE_IV_REVIEW.md) and [Foundry](LEVEL_III_REVIEW.md) are earlier builds. [Pass A](PLAYABILITY_REVIEW.md) covers the earlier I–II trial. [Pressure](PLAYTEST_II_REVIEW.md) and [Power Station](LEVEL_II_REVIEW.md) describe previous builds. [North Pass measurements](LEVEL_I_REVIEW.md) and older records remain separate.

[R4](../PRE_IV_FINAL_POLISH.md) keeps the central emitter and spreads ring openings across the rail. The armed runner shares the rusher chassis but fires a fixed forward gun at steady speed.

## Play a run

Choose a combat preset, then choose what happens on death. Changing the preset explicitly restores its default retry setting. The last preset, retry choice and sound setting survive reload when local storage is available. **Start campaign** begins at I. **Practice → II / Power Station + boss** and **III / Foundry + boss** include the 90-second approach. The other practice options jump to a boss or Survival at full health with that stage's equipment and full available shield. The entire practice session stays unranked. **Field manual** explains the warnings and module abbreviations.

| Control | Action |
|---|---|
| ← / → or A / D | Move along the bottom rail. Crossing enemies cost 50 even when far from you. |
| Space | Fire straight up. Hold for sustained fire or let the magazine refill before a wave. |
| Shift | Boost while moving from Level II. Choose the long side of the rail during the pull. Shock restores fuel. |
| E | Launch a heavy shell from IV. Hit a cluster or the core beside a live module. |
| Enter or Skip | Skip salvage and travel after any boss or shorten the destruction sequence. |
| M | Toggle game audio. |
| P or Esc | Pause and resume. Losing focus pauses and clears held controls. |

On a touchscreen play in landscape. Slide between the arrows and use the outer double arrows for boosted movement. Hold Fire with the other thumb. To reproduce a layout append `?seed=5` to the page URL before starting. Without an explicit seed each new run draws one. Pause and Results show the seed. For a useful report include the seed, mode, retry setting, practice or campaign, time, level, starting resources and the action that caused trouble. A seed recreates the initial random streams. Decisions change what happens later.

## First-pass rules

The default rail spans a fixed 1512 × 672 world. Add `?field=compact` for the previous 1350 × 600 geometry with separate scores. The numbers below use the default. Player center ranges from 40 to 1472. At 60 ticks per second, speed is 360 px/s or 720 boosted before impairments. Full traverse takes 239 ticks at normal speed. Fuel capacity is 200. Spending 2 per moving boost tick gives 100 consecutive ticks, insufficient for a full boosted traverse. Recovery is 0.5 per unboosted tick without interference. Holding through exhaustion waits for 12 fuel. Hull starts at 200.

Regular shells travel at 900 px/s. Recoil is 9 ticks. The ten-round magazine is independent of shots in flight. Reload runs continuously whenever the magazine is below ten. Firing preserves partial progress. The current intervals are 800 ms on I, 600 ms on II, 500 ms on III and 300 ms from IV. The later intervals are provisional. Held fire resumes when a shell is ready. A successful direct hit repairs 0.22 hull plus the ongoing 0.06 hull/s, both scaled by difficulty. Shield charges independently at 1.5/s from III. An enemy hit scores 3, a boss or component hit 1 and a miss costs 1 down to zero. Splash cannot multiply the hit reward.

| Stage | Approach | Fight and first-pass numbers | Reward |
|---|---:|---|---|
| I · Pursuer | 60 s | 60 HP, 30-damage shells, tracking surge. Nightmare cadence drops from 60 to 45 ticks at 30% HP. Keep intercepting formations. | Boost and 600 ms per shell, down from 800 ms |
| II · Electromagnet | 90 s | 60 hull + 20 shield with a fading honeycomb regenerating at 0.25/s, eight partially homing bolts per volley, pull for 200 ticks then discharge for 150. Each contact tick deals 1 hull damage and grants 3 fuel. The first plated gunner enters at tick 140, then every 210–350 reference ticks. At 18 hull volleys and specials intensify, escort delays drop by 34 ticks and 25% of arrivals are pairs. | 60 charged shield |
| III · Sweeper | 90 s | 120 HP. Pulses deal 6 every six contact ticks. Sweeps and rings deal 13.5 and 8 respectively every three contact ticks. Enrages at 84 and 36 hull add two then three rings and one then two trap slots. Nightmare sweeps move at 300, 360 and 420 px/s. | 300 ms reload, 60 more shield capacity and heavy shell |
| IV · Juggernaut | 90 s | 150 HP exposed core, two 16 HP engines, two 12 HP doors, four utility bays and four reserves at 13 HP each. Escalates at 75%, 50% and 25%. | Recorded campaign clear. On entry to V, gain 80 shield and raise the cap to 200. |
| V · Survival | Endless | All ten families. Budget grows by one every 30 s. Increasing armor, speed and spawn pressure. No boss or further permanent upgrades. | One life. Survival loss keeps the campaign clear. |

The first two bosses arrive over 108 ticks. Later approaches end with a 234-tick alarm. A boss kill wins a lethal trade, clears active threats, adds 50 points and repairs up to 60 hull. New levels refill ammunition and fuel. The heavy shell does 7 central damage with 175 px splash falloff, travels at 540 px/s and has a separate 22 s cooldown.

- **Enemy pressure.** Runners and sprinters debut in I, gunners and snipers in II, armed runners, launchers and Drainers in III, guards, splitters and support drones in IV. Approaches start with a 75-tick pause before the first ordinary draw. Adjacent line arrivals are 21 ticks apart. Pincer wings start 66 ticks apart with 18 ticks between members. II formations are unarmored. Ordinary II runners and sprinters roll 35% for one extra hit. III Drainers take two hits in the approach and three as Sweeper escorts. The Electromagnet’s gunners carry one extra plate pair. Later external wards have cyan rings. I–II use a 65-tick base ordinary interval and no crowd limit. II draws 15% snipers. Aimed fire can overlap throughout the campaign. III uses a 70-tick base and no crowd limit. IV–V use a shared budget. Splitter offspring can briefly exceed it.
- **Damage warnings.** Launchers lock every 120 reference ticks. Blue edge flashes indicate shield hits and red indicates hull damage. A rocket measures distance from the player's center to the locked location, with zero damage at or beyond the marked radius. Snipers track until late in the windup and release a nonhoming round at 70 px/tick times preset speed. Prioritize them if close. A Drainer works within 295 horizontal pixels after reaching its band. It reduces speed by 15% and blocks boost recharge. Multiple links do not stack. A trap reduces speed to 35% in III (32% later) and lasts 11 seconds. The trap and beam slows do not multiply.
- **Sweeper.** Follow the physical interruption until the trailing energy leaves the rail. Segments intersect the rail at ages 30–35 ticks on the default field. A ±76 px interruption leaves about 116 px after beam width. The rotating sector must fit the full vehicle. Rings expand at 11 then 12.5 reference px/tick. The 36-tick violet charge picks an unoccupied position at release independently of the player. A capsule creates the field on impact. Watch the emitter tips during charge and expect 140–460 px between openings. Check the left pack for sweep readiness and the right for rings. After enrage either can repeat. Both installed packs track the heavy cannon cooldown.
- **Juggernaut.** Engines affect both travel axes. The chassis stops descending at y = 220 and fires more aggressively. The core stays vulnerable. Doors launch announced squads. Up to three utility modules run for five seconds per power window. Global EM cannot be selected with a rocket or trap module. Live reserves retain damage through swaps. A destroyed module stays gone and leaves at least five seconds of vacancy. Try disabling both engines and compare with an immediate core rush on the same seed.

### Retries and score

Easy defaults to respawn, Normal to level retry, Hard to two level retries across the campaign and Nightmare to run-ending death. The internal Classic key preserves preferences. New records are separate from the previous rules. Any preset can be paired with any policy, including a limit of one, two or three retries. Combat changes warning lead, cadence, projectile speed, steering, recovery and density. Boss HP is shared.

Respawn retains encounter progress and 80% of score rounded down. Loose shots, flying trap capsules and rockets disappear, hull, fuel and shells refill, shield resets to zero and a 165-tick grace period begins. Level retry restores the level-start player, stats and random streams, less 50 points per attempt with a zero floor. Elapsed run time and deaths persist. Clearing IV deathless adds 500 outside practice. Best score, clear score, survival duration and deathless distinction are local to rules version, difficulty, retry kind and limit. Browser storage restrictions can prevent persistence. There is no network service.

## Develop and reproduce

Use Node 24 (tested on 24.24.0). Run these from the remaster directory.

```sh
npm ci
npm test
npm run build
```

The automated tests type-check first and then run TypeScript directly via Node. The build bundles the game with esbuild and embeds the font, its license, the UI and samples from `audio/`. Commit the regenerated `index.html` with source changes. It loads six local textures from `art/`. The ignored `dist/Tank-Game-Remastered.html` also embeds those images and can be copied alone.

For optional browser tests install Python Playwright and Chromium. Pass an optional browser executable path first. The short Foundry smoke test also accepts a screenshot directory second. Reserve the full Easy 2 browser trace for explicit replay work.

```sh
python test/ui.py
python test/pressure.py
# Optional full replay
python test/browser.py
```

- [World and rules](src/model.ts) own IDs, typed entities, resources, two independent random streams, presets and the scoring rules ID. [Game](src/game.ts) advances one tick, resolves victory and defeat, disarms queues and restores checkpoints. [Clock](src/clock.ts) caps a foreground stall at six ticks and keeps excess elapsed time out of combat. A heavily stalled machine can therefore run behind wall time.
- [Player](src/player.ts), [enemies](src/enemies.ts), [hazards](src/hazards.ts), [bosses](src/boss.ts) and [fortress](src/fortress.ts) hold the active mechanics. [Contacts](src/contacts.ts) sweeps projectiles against moving rectangles. The Pursuer slug samples the original beat. On the wide field an aligned slug reaches the rail after 12 travel ticks, two more than on Compact.
- [Browser code](src/main.ts) handles controls, storage, menus, resizing, interpolation and events. [Art](src/art.ts), [drawing](src/render.ts) and [audio](src/audio.ts) are presentation only. Edit [the HTML template](src/page.html) and [CSS](src/ui.css) for UI changes. The title artwork, levels and sound are provisional. See [asset notes](../ART_DIRECTION.md).
- The separate 2022 lab still runs via `node research/tools/check.cjs` from the repository root. Its numbers and replays describe different rules. For the alpha, check [the movement experiment](test/movement.mjs), [campaign tests](test/run.test.mjs) and [browser trace generator](test/trace.mjs) before interpreting a difficulty report.

## Historical evidence for the previous North Pass build

The following tables predate Twin Coils. See the [current outcomes](PRE_IV_R5_REVIEW.md#verification) before interpreting these timings. Large sweeps are optional and deferred by owner request.

The [pilot](test/pilot.mjs) reads precise positions and state every simulation tick and issues ordinary control inputs. These searched examples run from the first spawn without retries, invulnerability or direct stage entry. Each clears the four bosses and dies in Survival. Clear times exclude time on the result dialog.

| Preset | Seed | Policy | Clear time (s) | Clear points | Points after Survival |
|---|---:|---|---:|---:|---:|
| Easy | 2 | Destroy both engines, then core | 597.55 | 2,028 | 2,473 |
| Normal | 5 | Core priority | 600.63 | 2,222 | 2,695 |
| Hard | 629 | Rehearsed early turn, pull and targeting | 588.52 | 2,408 | 2,678 |
| Classic | 302 | Rehearsed early turn, long escape and late dodge | 582.77 | 2,509 | 2,629 |

The old Hard and Classic input policies failed after these mechanics changed. [Rehearsed](test/pilot.mjs) varies turn, escape and aim choices for those two fixtures. No production parameter depends on a pilot or seed. The fixed-policy table below excludes these adaptations.

The Normal control stream produced matching sampled state at phase changes and every 120 ticks across synthetic 30, 60, 120, 144 and 240 Hz frame schedules. In offline Chromium 158, replaying the keyboard edges under a controlled clock reached the clear dialog at tick 36,038 and Survival loss at tick 41,501 with matching scores. The UI check separately exercises menus, keyboard, touch emulation, focus loss, restart and viewport fit from 390 × 844 through 3840 × 2160. These tests do not measure physical display latency, GPU performance or human reaction time.

### Fixed strategy across seeds

`node test/balance.mjs 100` uses seeds 1–100 on each preset with the same default pilot, no retries. Each cell reports arrivals / victories. The rehearsed policies above are excluded.

| Preset | I | II | III | IV |
|---|---:|---:|---:|---:|
| Easy | 100 / 100 | 99 / 96 | 95 / 95 | 95 / 95 |
| Normal | 100 / 80 | 66 / 31 | 27 / 26 | 21 / 21 |
| Hard | 100 / 46 | 17 / 2 | 2 / 2 | 2 / 1 |
| Classic | 99 / 39 | 10 / 1 | 0 / 0 | 0 / 0 |

The biggest loss of Normal runs still occurs around the Electromagnet. Later boss figures describe survivors of earlier stages. Preset tuning and subsequent stage reviews remain open.

## Next review

Play [Foundry R5](PRE_IV_R5_REVIEW.md) on Normal, then try the same drill on Nightmare. Report the seed, boost remaining after a barrage, whether you still tank the beam and which gaps were hard to read. Discuss IV next and wait for the design handoff before implementing it.
