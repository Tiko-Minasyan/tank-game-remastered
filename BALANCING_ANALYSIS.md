# Balance reconstruction

**Finding.** Both naturally reachable bosses can be beaten with the original rules. The first asks for anticipation before the shot becomes visible. The second punishes charging into a corner. There is no legitimate four-boss clear in the checked build.

See the [reproduction guide](research/README.md), [raw 600-run grid](research/results/pilot.json), [timing probes](research/results/probes.json), [shot and resource probes](research/results/pressure.json), [fixtures](research/results/fixtures.json) and [Chromium cross-check](research/results/browser.json). Times below use a 60 FPS reference, inferred from play behavior and chosen for comparison. The author never hard-coded a target FPS.

## The reference win

Seed 1. Enter followed by 5,920 keyboard events over 17,776 simulated frames. HP, ammunition, position and enemy state were never edited. The browser consumed the same inputs with a virtual clock and muted playback. Both implementations ended on stage 3 with **871 points, 98.99 HP, 4 shells**, and the pending-boss flag incorrectly true. A second script recomputes the following from the actual replay.

| Segment | Start s | Duration s | Entering HP / shells | Shots | Empty time | Mean / peak ordinary + formation enemies |
|---|---:|---:|---:|---:|---:|---:|
| Approach 1 | 0 | 63.90 | 200 / 10 | 52 | 1.9% | 1.26 / 5 |
| Boss 1 combat | 63.90 | 43.82 | 186.88 / 3 | 71 | 89.8% | 0.37 / 3 |
| Death 1 | 107.72 | 4.55 | 184.17 / 0 | 0 | 5.5% | 0 / 0 |
| Approach 2 | 112.27 | 93.90 | 200 / 8 | 114 | 15.0% | 1.01 / 5 |
| Boss 2 combat | 206.17 | 85.60 | 188.83 / 0 | 134 | 38.6% | 0.42 / 1 |
| Death 2 | 291.77 | 4.50 | 64.79 / 0 | 4 | 12.2% | 0.56 / 1 |

This player spent almost the whole first fight consuming the next shell as it loaded. In the second it reached 38.27 HP, depleted fuel to −149.2 and survived 154 sampled ticks in the discharge across several cycles. The initial second-stage reload can still be running at the previous interval. These are observed values from one strategy, not expected player performance.

## Which clock matters?

The following first-contact measurements execute the original logic at each rate. Distance to edge starts at x 630. First breach times include the immediate initial update. Boss-one contact is for a stationary target. The two clocks do different things, so multiplying all difficulty by the FPS ratio will give the wrong result.

| FPS | Normal speed px/s | Start to right limit s | First missed runner s | First boss shell ms | First electric trigger s | Passive HP/s |
|---:|---:|---:|---:|---:|---:|---:|
| 30 | 180 | 3.633 | 5.867 | 333 | 33.333 | 0.30 |
| 60 | 360 | 1.817 | 2.933 | 167 | 16.667 | 0.60 |
| 120 | 720 | 0.908 | 1.467 | 83 | 8.333 | 1.20 |
| 144 | 864 | 0.757 | 1.222 | 69 | 6.944 | 1.44 |
| 240 | 1440 | 0.454 | 0.733 | 42 | 4.167 | 2.40 |

Movement, fuel, healing, projectiles, tracking and power use frames. Spawn cooldowns, firing, recoil, reloading, wave cadence, alarms, level clocks and explosions use milliseconds. A faster display increases available lateral movement per reload but reduces reaction time and fits fewer rounds into each charge. At 30 FPS the field fills because spawns continue while clearing lanes takes longer.

## Mobility and resources

- Nominal edge-to-edge travel is (1350−80)/360 = 3.53 s. Fully boosted at 720 px/s it would take 1.76 s, but a full 155 tank covers only 78 boosted updates, 936 px in 1.30 s. The remaining 334 px take another 56 normal ticks, giving about 2.23 s without recycling. Recharge from zero at 0.7/tick takes 222 ticks or 3.70 s. Long-run ideal boost duty is 0.7/2.7 ≈ 26%, or about 453 px/s if perfectly toggled. The bounds ignore the rightward drain defect.
- HP recovers 0.6/s below 200. Armor from stage 3 recovers 0.3/s while wounded or 0.6/s at full HP, plus hit rewards. At full health a passive refill of 200 armor alone would take 333 s. Enemies hit for 50 on breach. Four isolated breaches through move() leave 0.04 HP because regeneration happens before defeat. That tiny buffer matters to hard runs.
- Score rewards precision, but repeated hits on plated units pay per hit. Miss penalties stop at zero. A score route and a survival route can differ. Reusing airborne rounds can even suppress a miss penalty. Keep a separate historical leaderboard if scoring changes.

## Fire budget

Shots rise at 900 px/s. From y 490 to the top boundary takes 33 ticks (550 ms). A stationary boss bottom at 195 is reached after 20 motion steps. Burst fire is 6.67/s (150 ms minimum). Ten rounds take 1.35 s from first shot to last in an ideal 60 Hz schedule. Empty reload starts immediately but the first round still takes a full interval. Partial reload adds 600 ms of waiting. Holding back one shell therefore has a cost.

| Per-round interval | Empty to full | Long-run single refill fire | Repeated full-burst cycle average | Shots in first 60 s at 60 Hz* |
|---:|---:|---:|---:|---:|
| 600 ms | 6 s | 1.67/s | 1.36/s | 107 |
| 450 ms | 4.5 s | 2.22/s | 1.71/s | 140 |
| 300 ms | 3 s | 3.33/s | 2.30/s | 205 |

*Fresh magazine, keydown every tick, empty arena. Full-burst average = 10 / (1.35 + 10 × interval). These are launch rates. At 60 Hz and 450 ms, **130 of 140 launches overwrote a moving slot** in the empty-arena stress test. A refill recycles slot zero at 27 ticks, before a miss clears at 33. Targets already hit earlier avoid this. At 30 Hz even 600 ms can erase an unspent round. At 300 ms a centered shot can be recycled at 18 ticks before it reaches a fresh boss at tick 20. Separate the magazine from projectile storage.

| Boss | Damage per player hit | Hits needed | Optimistic last launch from full gun | Nominal enemy output while firing |
|---|---:|---:|---:|---|
| 1 | 2.5 | 60 | 31.35 s | 30/s in one shell |
| 2 | 1.5 | 100 | 41.85 s | 8 × 10 / 1.5 ≈ 53.3/s plus field in its own phase |
| 3 | 1.5 | 100 | 41.85 s | 6 pulses / 1.5 s at 2.5 per overlapping tick |
| 4 | 1 | 150 | 43.35 s | 5 × 10 / 0.8 = 62.5/s |

The launch bound is 1.35 + (hits−10) × reload, then allow flight time (~0.33 s initially), travel, misses, escorts and death effects. This is optimistic even with perfect aim due to slot reuse. Output assumes every projectile lands, excluding special phases and escorts. A stage-three pulse stayed in contact for 9 damage ticks (22.5 gross) in the stationary fixture. The bottom-edge removal shortens it. A stage-three field has zero collision damage. The second boss can remove about 151 gross HP in a discharge, or 60 HP/s while inside. Its activation can use 151 ticks due to floating-point residue. A field and ordinary rounds cannot simply be summed across every second.

## Spawn pressure, waves and reachability

The [roster](GAME_DESIGN.md) gives exact weights. Compute normal rates from the expected interval after a draw. Shooting requirements assume one shot per durability point. The formations column below averages a periodic hazard over long play.

| Phase | Mean interval | Ordinary spawns/s | Ordinary hits/s | Formation hits/s | Total demand vs sustained capacity |
|---|---:|---:|---:|---:|---:|
| 1 | 1.50 s | .667 | .667 | .20 | .867 / 1.667 |
| 2 | 1.29 s | .775 | 1.008 | .20 | 1.208 / 2.222 |
| 3 | 1.36 s | .735 | 1.125 | .40 | 1.525 / 2.222 |

Stage 2 needs 1.30 expected hits per draw. Stage 3 needs 1.53. Ten thousand draws per stage produced average intervals 1.500, 1.2879, 1.3558 s. The stage-one maximum jump was exactly 800. Approximate ordinary traffic in a 93.9 s second approach is 73 units. The trace saw 72, plus 18 formation tanks. During boss two, ID 5 adds roughly 2/5.4995 = 0.364 hits/s. Boss three's eight 3-HP escorts require 24 hits in a burst with a cycle of 46.4 s (7 × .2 + 45). Concentration matters more than their average of 0.517 hits/s.

Without kills, runners alone average ~1.97 simultaneous bodies in stage 1 (177 ticks / 60 / 1.5). In stage 2, moving runners average about 1.94 and strafe guns accumulate at 0.233/s until destroyed. Stage 3 has about 2.44 moving breachers and 0.147 new strafers/s. This uses mean residence time weighted by the roster before splicing errors. There is no stationary density for ignored strafe guns. Three-unit waves add about .87 bodies on average and six-unit waves about 1.69 while active on schedule. Averages conceal peak combinations.

**Wave geometry.** Size n gives n(n+1)/2 enemies. Footprints are 105 × 105 and 140 × 140. In the first triangle all three x hit intervals intersect, so a stationary, well-placed gun can clear the stack in three shots. In the six-unit triangle the outermost centers differ by 70, still within the combined 85 px tolerance of a 70-wide target and 15-wide shot. A shared firing column ~15 px wide can cover all six. Try aiming near origin + 70. On paper the challenge is reaching that column with shells in reserve. A full magazine can launch three in .30 s and six in .75 s. Mutation during overlap can change individual results.

**Interception deadlines.** Count spawn update as tick 0. A player bullet must still overlap after its first 15 px step, so the enemy top must be below numeric y 507 at that check. The tested last launch is tick 166 for a normal runner, 251 for a slow one, 233 and 216 for the leading rows at starting y 35 and 70. This gives 2.77, 4.18, 3.88 and 3.60 seconds respectively, plus the one-second formation warning. The 800 px first-stage cap costs 2.22 s at normal speed. A single transition from the last kill position can fit, but repeated transitions every 1.5 s, reloads and simultaneous waves compete for that margin.

**A counterexample to guaranteed reactive defense.** Permit a stage-two sequence of five normal runners at alternating x 0 and 1279 separated by 90 ticks. This is legal under the spawn rules, exceptionally unlikely, and independent of the separate warning system. Give the player free initial positioning, full ordinary fuel, no reload constraints and no other hazards. Assume shots are aimed after each runner appears, no lucky pre-fire, no mutation exploits. Consecutive launch columns are separated by at least 1194 px. Reversing the order would allow at most 77 ticks × 12 = 924 px, so four crossings are required. In 527 ticks the fuel budget allows at most 195 boosted ticks even granting a little overfill. Maximum travel is 4332 px against 4776 required. At least one breach follows under these assumptions. This is a worst-case argument for optional spawn validation, not a prediction of frequency, a forced death or a proof against clairvoyant pre-fire.

## Why boss one feels so hard

The first shell goes from y 195 to overlap at tick 10. With player x 630, shell x 660, width 35 and the five-pixel left-side collision inset, the escape is asymmetric. Moving left on the first or second update avoids it. Right must start on the first. A two-tick delay loses both options. The nominal 167 ms flight leaves about 0–17 ms to *begin* an aligned dodge. At 240 Hz that becomes 0–4 ms. Moving early using the one-second cadence, staying offset or sweeping across the barrel wins. Waiting for a visible shot from alignment is the wrong tactic. A pre-shot coil cue can teach the beat while leaving Classic projectiles fast.

Boss two uses a different test. Before the field, the hull moves 2.5 toward the player and pulls the player 2 px per frame. Normal motion away gains only 1.5 px/frame of separation until reaching a wall. Relative to boss center the player's center must move strictly left of −290 or right of +325 to clear the damage strip. About 200 charge ticks allow roughly 300 px of unboosted separation from alignment. Starting position and choosing the longer side matter. Negative fuel can suppress the next boost. A safe lane should be visually marked from the same geometry as damage.

## Sensitivity, difficulty and uncertainty

Each cell below is **entered boss 1 / advanced to stage 2 / entered boss 2 / advanced to stage 3** out of 40 seeds. Inputs are recomputed every frame, or near the stated time interval rounded to whole ticks. The slow controllers still see precise positions. Their poor results also reflect a controller tuned at 60 Hz and exact cadence alignment.

| FPS | Every frame | ~100 ms | ~200 ms |
|---:|---:|---:|---:|
| 30 | 1 / 0 / 0 / 0 | 1 / 1 / 0 / 0 | 1 / 0 / 0 / 0 |
| 60 | 40 / 40 / 22 / 3 | 39 / 0 / 0 / 0 | 5 / 0 / 0 / 0 |
| 120 | 39 / 38 / 38 / 0 | 18 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| 144 | 40 / 40 / 40 / 0 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| 240 | 39 / 23 / 23 / 0 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |

At 60 Hz, seeds 1, 3 and 34 reached the third approach in 296.27, 310.43 and 305.02 s. The human author's experience supports the ordering of difficulty. No player cohort was tested. The controller has precise state, deterministic timers and frame-perfect input. Its win demonstrates existence. Its losses cannot establish impossibility.

In isolated fixtures the third boss was killed in 12/12 runs, 80.13–122.37 s to lethal hit. The sweep is harmless there. The fourth boss was killed in 107.18 s alone, yet the same policy lost 12/12 with a stale runner roster and six-unit formations. This suggests that escort load controls the encounter. No inferred final roster can claim canonical status. Test one mechanic at a time before tuning health. See [boss plan](BOSSES.md) and [difficulty experiments](DIFFICULTY.md).

