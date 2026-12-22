# How much pressure does the laser create?

**Historical experiment.** The owner approved the existing boss order, a substantially expanded Sweeper with two enrages and slow traps/arced waves, and reward progression in the [current campaign specification](../CAMPAIGN_SPEC.md). This experiment remains evidence for tuning; earlier alternatives are not a mandate to reopen that order.

The designer confirmed that the interruption is an escape opportunity. The third encounter was never finished or fully playtested. This experiment asks whether crossing a moving beam can sustain a fight after the player learns the opening. The original game still deals zero special damage here.

**Recommendation for a playable comparison.** Keep the electric fight second for now. Test a 60 px/s introductory pass against 90 and 120 px/s passes, with a visible break on the player line. Start with the existing 100 px interruption in muzzle travel. Try the faster return only after showing its speed during wind-up. Measure whether there is enough time to shoot while staying clear. Decide on order after testing both encounters with comparable equipment.

## What changed in the lab

[Run the experiment](tools/sweep.cjs) with `node research/tools/sweep.cjs` from the project root. Compare to [recorded output](results/sweep.json). There are 13 conditions × 40 seed indices × 2 control periods = 1,040 direct encounters. Each index from 1 to 40 is multiplied by 2654435761 modulo 2³² before seeding the legacy generator to spread the initial spawn positions. This is a different controller and seed set from the earlier full runs.

- Each run starts with 200 HP, zero armor, 155 fuel, ten rounds and 450 ms reload. Clear the opening runner and pending timers, enter the fight directly, keep original escorts unless explicitly removed. Boss three sends groups of eight three-hit gunners. Boss two uses its own regular support. Each fight needs 100 hits. End on lethal damage or at 210 s. No run reached the time limit. Death animations and the approach are excluded.
- The adapter runs the unchanged script at 60 updates/s. For faster variants the fixture adds horizontal travel during the scan, leaving the original power buildup and exit checks in place. The collision layer reconstructs the emitted rectangles independently of the legacy render loop's array mutation. At x = boss.x + 30, y = 155, size 100 × 180, speed 15 px/tick, the simulated beam intersects the player's vertical band on ages 13–22. Strict horizontal overlap with the 80 px player triggers an experimental **50 damage once per continuous contact**, armor first. Leaving and re-entering can hurt again. A killing shot suppresses new laser damage that tick. The wider variant alters only the experimental emission rule.
- The controller sees all coordinates, prioritizes nearby shooters, leads the moving hull and dodges incoming fire. Against electricity it chooses the longer side before the pull. Against the laser it knows the intended break location, makes room at both turnarounds, stays ahead of the beam, then changes sides when the emitter reaches the midpoint of its pause. Early and late variants shift that command by 12 ticks. The controller adjusts aim and clearance for speed and control cadence. A decision every six ticks represents a sampling period, not human reaction time.
- `ignore` skips the entire crossing policy including edge preparation. `inert` uses that policy with no laser damage. `crossNoArmor` clears armor each tick and ignores armor against the new beam. It approximates removing a resource. A genuine boss swap would also change enemies, resource carryover, damage and hit rewards.

## Results

The two wins columns use the same 40 seed indices. Contact and duration columns use the 100 ms controller. First contact counts runs where the first sweep or its trailing segments hit at least once. Time is the median among victories.

| Condition | Wins, every tick | Wins, 100 ms | First sweep contact / 40 | Win time |
|---|---:|---:|---:|---:|
| Electric boss | 0 | 0 | — | — |
| Harmless sweep, ignore it | 40 | 38 | 40 | 78.20 s |
| Damaging sweep, ignore it | 19 | 0 | 40 | — |
| Cross at 60 px/s | 40 | 35 | 11 | 175.35 s |
| Same with 100 damage | 40 | 34 | 11 | 175.35 s |
| Same with armor suppressed | 40 | 22 | 11 | 175.10 s |
| Same without escorts | 40 | 40 | 0 | 118.55 s |
| Cross at 90 px/s | 40 | 34 | 20 | 92.00 s |
| Cross at 120 px/s | 40 | 35 | 23 | 85.95 s |
| 120 px/s, 150 px interruption | 40 | 36 | 19 | 85.95 s |
| 120 px/s, 200 ms early | 40 | 20 | 26 | 84.65 s |
| 120 px/s, 200 ms late | 40 | 35 | 27 | 84.55 s |
| 120 px/s, no escorts | 40 | 40 | 0 | 59.40 s |

## What to take into a playtest

1. **A long safe wait is a bigger risk than free hits.** At the original speed, the slower controller spent 271,499 of 411,405 ticks in the sweep, landing just 237 of 3,910 boss hits there. The faster controller landed 1,850 of 4,000 hits during the same phase. Keeping a narrow firing position is sensitive to how often the player corrects aim. The first complete sweep alone let the every-tick controller land a median 21 hits solo and only 5 with support.
2. **The opening is temporal.** For an interior break, skipping about 100 px of emissions takes roughly 1.67 s at 60 px/s and 0.83 s at 120. The prior beam still occupies the player line for part of that time. A full pass falls from about 19.5 to 9.75 s. Faster motion also increases shot lead over 20 ticks from 20 to 40 px. This can let the player fire from farther outside the hazard. More first-pass contacts and shorter fights can coexist. An omitted interval near the right turn can be truncated. Constrain the whole break to the actual path before balancing damage.
3. **Teach the crossing at the player's position.** At 120 px/s, moving 200 ms early was much more costly for this policy than moving 200 ms late. Mark the last segment clearing the bottom edge. A muzzle cutoff alone can tempt a premature crossing. Keep the player's option to spend boost on a late correction. Test both sweep directions and edge starts with low fuel. Reject sequences with no feasible route under agreed movement assumptions.
4. **Reordering changes the test.** Removing armor cost 13 clears at the slower cadence. The shock fight already challenges this controller much more, but it has a simple escape policy and no human skill. The [earlier controller](results/pilot.json) beat electricity in three complete starts at 60 Hz. This comparison cannot rank human difficulty. The controller was developed against these fixtures. An earlier attempt that failed to leave enough room at the turns even lost solo. Run fresh seeds and human trials before locking any values.

The [earlier stationary opening study](tools/gap.cjs) used a different attack shape. Its 196 px refuge cannot be applied directly to the moving beam. Keep it as a fallback if crossing proves unreadable.
