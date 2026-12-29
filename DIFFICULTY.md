# Difficulty as decisions per second

**Current owner decision:** [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md) supersedes the old preset defaults below. Combat difficulty and death policy are independent: Easy defaults to respawn, Normal to level restart, Hard to limited restarts, Nightmare to global restart. See [Foundry R3](remaster/PRE_IV_R3_REVIEW.md) for the current fuel, healing and encounter trials and [the R2 record](remaster/PRE_IV_REVIEW.md) for the retained Classic storage key and updated wave timing. Custom settings can select these independently. Death reduces score or rolls it back with penalty; deathless completion rewarded; records separated by configuration. Exact combat values and retry details remain open. Deliberately unavoidable but survivable hits can be legitimate (notably sniper). Boss IV is modular Juggernaut and Level V is intentional endless escalation until defeat.

The older numerical study below is a tuning proposal, not current preset/retry definitions. No parameter in the shipped 2022 game was changed. First establish one reference mode that can be cleared. Preserve the legacy branch separately as an exact historical record, including its bugs.

## Earlier three-preset numerical study (historical candidate values)

Keep hull size, player speed, recoil, boss HP and hit values constant. This keeps aim and learned burst lengths transferable. Add the following switches as data. Each column is an experiment. Keep a versioned configuration ID with every result.

| Variable | Recruit | Veteran | Classic |
|---|---|---|---|
| Intended player | Learning interception | Comfortable with horizontal shooters | Returning experts and score chasers |
| First runners | 1.9 s gap, ≤600 px jump | 1.65 s, ≤725 px | Original 1.5 s, ≤800 px |
| Approach 2 mix, IDs 1 / 2 / 4 | 60 / 25 / 15% | 50 / 30 / 20% | 40 / 30 / 30% |
| Stage 3 heavy escorts | Start 2, teach one pattern | 4 per cluster | Try the original 8 after clearance tests |
| Wave size before / after boss 2 | 3 / 3 | 3 / 6 | 3 / 6 |
| Wave warning / period | 1.6 s / 18 s | 1.25 s / 16 s | 1 s / 15 s |
| Boss 1 windup, shell speed | 450 ms, 70% | 300 ms, 85% | 200 ms, 100% |
| Boss 2 bolts | 4 at 90 px/s steering, stop tracking at y 370 | 6 at 135, stop at 440 | 8 at 180, original tracking and timing |
| Electric pull | 60 px/s, teach with wider exit | 90 px/s | 120 px/s, bounded fuel |
| Sweep opening, initial lead | 280 px, 3.5 s | 240 px, 3 s | 196 px, 2.5 s with path validation |
| Final gun | Three shots, no flank overlap | Five, one controlled flank | Five, staged descent and validated interference |
| Empty reload interval, first stage | 480 ms | 550 ms | 600 ms |
| Later reload factors vs Classic | ×0.85 | ×0.95 | 450 then 300 ms after repair |
| Fuel recovery | 55/s | 48/s | 42/s |
| Recovery from mistakes | Stage retry and one practice checkpoint at each boss | Retry approach after defeat | Single continuous score run |
| Arrival controls | First encounter hints with safe warm-up | Concise visual cues | Same cue grammar, original deadlines where playable |

Use per-event tracking cutoffs. No hidden adaptive easing on score runs. Practice access, reduced flash, screen shake, UI scale, color cues and remapping are independent of difficulty. Start with no mandatory persistent upgrades. Reducing reload time may remove all reason to conserve rounds. If that happens, restore Classic reload and give beginners a longer warning instead.

## Moving laser and an alternative opening

Start with the [timed crossing study](research/SWEEP.md). The designer intended a break in laser fire so the player can cross. The opening widths in the table above and the experiment below refer to an earlier stationary refuge concept. Keep those values separate from the duration of the moving laser’s interruption.

### Earlier stationary opening test

The [gap solver](research/tools/gap.cjs) tests a proposed rail crossing, independent of legacy bugs. Run `node research/tools/gap.cjs` and compare [results](research/results/gap.json). Enumerate all legal moves each 60 Hz tick. Keep the best fuel reserve at every reachable horizontal center. Higher fuel always permits the same action here, so pruning inferior reserves is safe. The 80 px hull must fit fully in the opening for 31 ticks. One optional 25 px escort projectile occupies a lane for 17 ticks overlapping the opening. A second can be mirrored. Assume a neutral first 12 ticks (200 ms) then precise input, clamped fuel and no unrelated hazards.

| Opening | Lead | Shots crossing the opening region | Cases with at least one legal escape / 120 |
|---:|---:|---:|---:|
| 196 | 1.5 s | 0 | 101 |
| 196 | 2 s | 0 | 114 |
| 196 | 2.5 s | 0 | 120 |
| 196 | 3 s | 1 | 120 |
| 180 | 3 s | 1 | 115 |
| 196 | 3 s | 2 | 70 |
| 240 | 3 s | 2 | 92 |
| 300 | 3 s | 2 | 119 |

The 120 cases share seeded gap centers and aim offsets, five initial positions and three fuel levels. Two symmetric shots can block the entire legal interval. Even 300 px failed once. **Schedule the escorts around the crossing.** Widening the graphic alone cannot guarantee fairness. One mathematical path can still demand an impractical last-tick dodge. Keep margin and test players. This model omits the rest of the sweep, current held input, tracking fire, latency jitter, walls outside the rail, aiming and kill requirements.

## How to tune without losing the original challenge

1. Freeze baseline clocks and run identical inputs at 30, 60, 120, 144 and 240 render FPS. Require identical simulation state at the same tick. Give presentation randomness a separate seed.
2. For curated patterns, require a witnessed route through every mandatory lethal hazard under the mode's reaction and initial-fuel assumptions. Count consecutive safe ticks, viable entry width and whether the player can identify the route. For generated overlaps, first reject impossible schedules, then shift one spawn or delay a shot within a bounded window. Log original and amended seeds. All modes may allow deliberate survivable damage within the agreed balance. Level V is intentionally eventually unsustainable, not subject to the campaign's perpetual route guarantee.
3. Test scenarios in isolation, then the whole run. Record time to first breach, hit source, time empty, reload interrupts, shots lost to end-of-wave transitions, boost remaining at charge, percent of incoming formations cleared, boss time to kill, death phase and attempt count. Use no assistance for scored runs. Keep attempts local unless players agree to share.
4. Recruit target for the first small test is 7–9 of 10 newcomers reaching boss one by attempt three. Veteran target is 4–7. For Classic, prioritize recognition by the original author, a repeatable four-boss clear by a practiced player and an identifiable cause after each death. Report actual counts, not population estimates from ten people.
5. Compare at least two variants on identical seeds in counterbalanced order. Change one family at a time. If players understand a death and improve, retain the pressure. If they cannot tell what hit them, fix the cue before weakening the attack. If a controller cannot survive, inspect its policy before declaring an encounter impossible.

Only promote these values after the Classic build exists. A clear path and a fun encounter are separate acceptance checks.
