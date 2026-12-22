# Tank Game Remastered · playable alpha 0.1

Open [index.html](index.html) locally with the adjacent `art/` folder. No server or install is required to play. In a repository download the root page is the 2022 game. This page is the remaster. The [campaign specification](../CAMPAIGN_SPEC.md) describes approved intent. Numerical values here are first-pass tuning for rules `alpha-1`.

## Whiteout

Open [whiteout.html](whiteout.html) with its adjacent art directory for the unranked 45-second encounter. **Watch run** plays through the same engine. Use any movement or fire control to take over. [Review the signals, route measurements, build and recording instructions](WHITEOUT.md). Keep the compressed encounter rules separate from campaign tuning.

## Combat review branch

This branch uses a separate record key, `alpha-1-review`. The original figures below describe `alpha-1`. On this branch, a rocket lock belongs to a particular mobile launcher or powered bay. Destroy it before release to disarm the mark. After release, the missile travels for 12 ticks from the actual launch point to the original target. The center and outer edges of damage stay fixed. A rack cannot start a lock that would outlast its powered launch window.

The Sweeper now takes about 7.2, 6.0 and 5.2 seconds to cross on Normal. Each pass allows about 0.75 seconds of clear rail. Amber arrows show where the player will cross, mint arrows mean the gap is live. An arc previews the entry then moves its opening by 264 px in 54 steps. Follow it and reverse for the second wave. Existing escort fire and slow anchors can still complicate the route. The automated pilot now accounts for the trailing beam and the moving opening, and groups nearby intercepts in the Level IV approach.

## Play a run

Choose a combat preset, then choose what happens on death. Changing the preset restores its default retry setting. **Start campaign** begins at I. **Practice** jumps to a boss or Survival at full health with that stage's equipment and full available shield. The entire practice session stays unranked. **Field manual** explains the warnings and module abbreviations.

| Control | Action |
|---|---|
| ← / → or A / D | Move along the bottom rail. Crossing enemies cost 50 even when far from you. |
| Space | Fire straight up. Hold for sustained fire or let the magazine refill before a wave. |
| Shift | Boost while moving from Level II. Choose the long side of the rail during the pull. Shock restores fuel. |
| E | Launch a heavy shell from IV. Hit a cluster or the core beside a live module. |
| P or Esc | Pause and resume. Losing focus pauses and clears held controls. |

On a touchscreen use the on-screen controls in landscape. To reproduce a layout append `?seed=5` to the page URL before starting. Without an explicit seed each new run draws one. Pause and Results show the seed. For a useful report include the seed, mode, retry setting, practice or campaign, time, level, starting resources and the action that caused trouble. A seed recreates the initial random streams. Decisions change what happens later.

## First-pass rules

The rail spans a fixed 1350 × 600 world. Player center ranges from 40 to 1310. At 60 ticks per second, speed is 360 px/s or 720 boosted before impairments. Full traverse takes 212 ticks at normal speed. Fuel capacity is 155. Spending 2 per moving boost tick gives 77 consecutive ticks, insufficient for a full boosted traverse. Recovery is 0.7 per unboosted tick without interference. Holding through exhaustion waits for 12 fuel. Hull starts at 200.

Regular shells travel at 900 px/s. Recoil is 9 ticks. The ten-round magazine is independent of shots in flight. With shells remaining, firing resets a 36-tick delay plus the level's per-shell reload. An empty magazine starts the per-shell reload immediately. Held fire resumes when a shell is ready. A successful direct hit recovers health and, when available, shield. An enemy hit scores 3, a boss or component hit 1 and a miss costs 1 down to zero. Splash cannot multiply the hit reward.

| Stage | Approach | Fight and first-pass numbers | Reward |
|---|---:|---|---|
| I · Pursuer | 60 s | 60 HP, 30-damage shells, tracking surge. Classic cadence drops from 60 to 54 ticks at 30% HP. Keep intercepting formations. | Boost and 450 ms per shell, down from 600 ms |
| II · Electromagnet | 90 s | 100 HP, eight homing bolts per volley, pull for 200 ticks then discharge for 150. Each contact tick deals 1 hull damage and grants 3 fuel. At 30% HP the volleys, specials and escorts intensify. | Regenerating shield up to 200, starting empty in campaign |
| III · Sweeper | 90 s | 100 HP, 20-damage pulses and a moving beam. A continuous beam contact costs 50 once. At 70% and 30% HP add arcs, one then two trap slots and faster sweeps. Classic scan speeds are 60, 90 and 120 px/s. | 300 ms reload, improved recovery and heavy shell |
| IV · Juggernaut | 90 s | 150 HP exposed core, two 16 HP engines, two 12 HP doors, four utility bays and four reserves at 13 HP each. Escalates at 75%, 50% and 25%. | Recorded campaign clear. On entry to V, gain 40 shield, cap rises to 240 and recovery improves. |
| V · Survival | Endless | All ten families. Budget grows by one every 30 s. Increasing armor, speed and spawn pressure. No boss or further permanent upgrades. | One life. Survival loss keeps the campaign clear. |

Each approach ends with a 234-tick alarm. A boss kill wins a lethal trade, clears active threats, adds 50 points and restores 30 hull after a minimum of 1. New levels refill ammunition and fuel. The heavy shell does 7 central damage with 175 px splash falloff, travels at 540 px/s and has a separate 22 s cooldown. In Survival, shield recovery rises another 15% passively and 10% on hit relative to IV.

- **Enemy pressure.** Runners and sprinters debut in I, gunners and snipers in II, armed runners, guards, launchers and Drainers in III, splitters and support drones in IV. Gold pips show extra hits up to stage minus debut. A drone or powered escort module transfers a visible single-use ward. The shield stays on the unit after the donor dies, and shatters on impact. The gold front guard is a timed block. Thrown pairs of violet electrodes show where a trap came from and mark the exact slow interval. The Electromagnet's gunners get one ward. Seven formation shapes share the spawn budget with ordinary enemies. Splitter offspring can briefly exceed it.
- **Damage warnings.** A rocket measures distance from the player's center to the locked location, with zero damage at or beyond the marked radius. Snipers track until late in the windup. Prioritize them if close. A Drainer works within 295 horizontal pixels during its active window. The strongest effect wins. A trap reduces speed to 32% for occupants and lasts 11 seconds. The trap and beam slows do not multiply.
- **Sweeper.** Cross on the green rail cue after the trailing segments clear. Segments collide at ages 13–22 ticks. The arc gap drifts and must contain the full 80 px vehicle. Late phases add a second arc and reversing scans. Avoid trapping yourself by spending boost before the opening.
- **Juggernaut.** Engines affect both travel axes. The chassis stops descending at y = 220 and fires more aggressively. The core stays vulnerable. Doors launch announced squads. Up to three utility modules run for five seconds per power window. Global EM cannot be selected with a rocket or trap module. Live reserves retain damage through swaps. A destroyed module stays gone and leaves at least five seconds of vacancy. Try disabling both engines and compare with an immediate core rush on the same seed.

### Retries and score

Easy defaults to respawn, Normal to level retry, Hard to two level retries across the campaign and Classic to run-ending death. All four settings can be mixed with any combat preset. Combat changes warning lead, cadence, projectile speed, steering, recovery and density. Boss HP is shared.

Respawn retains encounter progress and 80% of score rounded down. Loose shots and rockets disappear, hull, fuel and shells refill, shield resets to zero and a 165-tick grace period begins. Level retry restores the level-start player, stats and random streams, less 50 points per attempt with a zero floor. Elapsed run time and deaths persist. Clearing IV deathless adds 500 outside practice. Best score, clear score, survival duration and deathless distinction are local to rules version, difficulty, retry kind and limit. Browser storage restrictions can prevent persistence. There is no network service.

## Develop and reproduce

Use Node 24 (tested on 24.24.0). Run these from the remaster directory.

```sh
npm ci
npm test
npm run build
node test/balance.mjs 100
node test/movement.mjs 101 100
```

The automated tests type-check first and then run TypeScript directly via Node. The build bundles the game with esbuild and embeds the font, its license and the UI. Commit the regenerated `index.html` with source changes. It loads `art/bastion.webp` locally. The ignored `dist/Tank-Game-Remastered.html` embeds the illustration as well and can be copied alone. A fresh install and build from the playable commit reproduced both files byte for byte.

For optional browser tests install Python Playwright and Chromium. Both scripts accept a browser executable path as the first argument. The second accepts a screenshot directory after the executable.

```sh
python test/ui.py
python test/browser.py
```

- [World and rules](src/model.ts) own IDs, typed entities, resources, two independent random streams, presets and the scoring rules ID. [Game](src/game.ts) advances one tick, resolves victory and defeat, disarms queues and restores checkpoints. [Clock](src/clock.ts) caps a foreground stall at six ticks and keeps excess elapsed time out of combat. A heavily stalled machine can therefore run behind wall time.
- [Player](src/player.ts), [enemies](src/enemies.ts), [hazards](src/hazards.ts), [bosses](src/boss.ts) and [fortress](src/fortress.ts) hold the active mechanics. [Contacts](src/contacts.ts) sweeps projectiles against moving rectangles. The Pursuer slug samples the original beat to retain the ten-tick Classic escape. Continuous corner collision took away the last 6 px of that dodge.
- [Browser code](src/main.ts) handles controls, storage, menus, resizing, interpolation and events. [Art](src/art.ts), [drawing](src/render.ts) and [audio](src/audio.ts) are presentation only. Edit [the HTML template](src/page.html) and [CSS](src/ui.css) for UI changes. The title artwork, levels and sound are provisional. See [asset notes](../ART_DIRECTION.md).
- The separate 2022 lab still runs via `node research/tools/check.cjs` from the repository root. Its numbers and replays describe different rules. For the alpha, check [the movement experiment](test/movement.mjs), [campaign tests](test/run.test.mjs) and [browser trace generator](test/trace.mjs) before interpreting a difficulty report.

## Automated evidence, 2026-12-22

The [pilot](test/pilot.mjs) reads precise positions and state every simulation tick and issues ordinary control inputs. These searched examples run from the first spawn without retries, invulnerability or direct stage entry. Each clears the four bosses and dies in Survival. Clear times exclude time on the result dialog.

| Preset | Seed | Policy | Clear time (s) | Clear points | Points after Survival |
|---|---:|---|---:|---:|---:|
| Easy | 2 | Destroy both engines, then core | 601.6 | 2,029 | 2,618 |
| Normal | 5 | Core priority | 607.0 | 2,211 | 2,630 |
| Hard | 629 | Core priority | 619.6 | 2,406 | 2,717 |
| Classic | 302 | Commit to a long escape from offset pulls and dodge fortress rounds later | 624.4 | 2,510 | 2,684 |

The Normal control stream produced matching sampled state at phase changes and every 120 ticks across synthetic 30, 60, 120, 144 and 240 Hz frame schedules. In offline Chromium 158, replaying the keyboard edges under a controlled clock reached the clear dialog at tick 36,419 and Survival loss at tick 41,768 with matching scores. The UI check separately exercises menus, keyboard, touch emulation, focus loss, restart and viewport fit from 390 × 844 through 3840 × 2160. These tests do not measure physical display latency, GPU performance or human reaction time.

### Fixed strategy across seeds

`node test/balance.mjs 100` uses seeds 1–100 on each preset with the same default pilot, no retries. Each cell reports arrivals / victories. The alternate Classic policy above is excluded.

| Preset | I | II | III | IV |
|---|---:|---:|---:|---:|
| Easy | 100 / 100 | 99 / 77 | 77 / 77 | 76 / 76 |
| Normal | 100 / 92 | 73 / 26 | 24 / 22 | 18 / 18 |
| Hard | 98 / 60 | 24 / 0 | 0 / 0 | 0 / 0 |
| Classic | 88 / 39 | 7 / 0 | 0 / 0 | 0 / 0 |

The strongest bottleneck for this controller was II. Slowing bolts while keeping the same horizontal steering initially made Easy worse than Normal, with 9 vs 18 campaign clears. Reducing Easy steering from 3 to 2.3 px/tick led to the results above. Classic stayed at 3. Test runway selection and shock-assisted escape with people before tuning again. Later boss success rates reflect only the runs that survived II.

### Can continuous movement beat the Pursuer?

Yes. A centered Classic shot requires 57.5 px of lateral clearance. Ten ticks of uninterrupted motion cover 60 px. A player already moving can clear it without predicting the launch. A badly placed reversal, a wall or a shot leading the player changes that calculation.

`node test/movement.mjs 101 100` compares three policies on seeds 101–200 after exploring turn distances on 1–20. The timed pilot reads the fire timer. Both continuous variants always move, ignore the timer and incoming shots, and share target selection. One traverses the entire rail. The other turns after moving 310 px beyond the boss or 30 px past the leading attacker. Practice starts full. Campaign uses the same pilot up to first boss entry and retains its supplies, enemies, position and random streams. No retries. Each fight has a 180 s test cutoff.

| Start | Boss arrivals | Timed wins | Edge-to-edge wins | Continuous interception wins |
|---|---:|---:|---:|---:|
| Normal practice | 100 | 100 | 1 | 50 |
| Normal campaign | 100 | 94 | 3 | 50 |
| Classic practice | 100 | 12 | 1 | 42 |
| Classic campaign | 95 | 38 | 1 | 23 |

Classic practice produced 5.01 breaches per fight for edge-to-edge travel, 2.70 for timed movement and 0.02 for continuous interception. This suggests a useful distinction between evading a shell and defending the rail. The reversal in ranking at campaign entry is a reason to keep both tests. No single policy estimates human skill or proves every generated overlap escapable.

## Next review

Play II through IV with the actual campaign resources and compare with Practice. Check whether late sweeps are readable with overlapping traps and whether the engine route buys enough time to justify the ammunition. A human clear, physical device and sound checks, broad accessibility review and exhaustive campaign fairness analysis are still outstanding. [Roadmap](../ROADMAP.md) and [tuning decisions](../OPEN_DECISIONS.md) list the next checks.
