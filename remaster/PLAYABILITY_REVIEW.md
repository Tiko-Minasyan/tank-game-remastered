# Pass A · Playability review

**2026-12-24 · Awaiting owner playtest.** [Approved changes](../PLAYABILITY_PASS.md) · [Previous Pressure build](PLAYTEST_II_REVIEW.md) · [Controls and test setup](README.md). Rules are `playability-a1` on the accepted 1512 × 672 field. The old dimensions are available with `?field=compact` under `playability-a1-compact`. No viewport or refresh rate selects a ruleset.

**Follow-up.** Sniper speed now uses 70 px/tick before difficulty scaling. The timing and replay results below describe the earlier 76 px/tick build. The mobile control pad also suppresses iOS text selection and touch callouts. These two changes shipped without a test run.

## What to try

1. Start a Classic campaign. Compare the shells and hull you have left when Pursuer arrives with your previous run. Is the last triangle still catchable while the gun comes on screen?
2. Try **Practice → II / Power Station + boss** with `?seed=5`. Check whether a distant sniper lock still invites a timed boost and whether you have to prioritize close ones. Compare the same drill on Normal. A fresh drill starts with full supplies and its own seed. A campaign carries the spawn stream forward.
3. In Twin Coils practice, leave one plated gunner alive through the pull. Then clear the next reinforcements before committing to the boss. Are the enraged pairs worth the shells? Does shock still buy a useful escape?
4. Compare one full transfer with Skip. Check muted audio and a custom retry limit after reopening the same page. On a phone, use landscape and slide between the movement arrows with Fire held.

Report seed, difficulty, retry setting, practice or campaign, time, hull and shells if a particular overlap seems impossible. Keep [Level III](../LEVEL_III_DESIGN.md) on hold pending approval. Its existing encounter remains playable. No new families, authored III–V balancing or Sweeper changes are in this pass.

![Station practice, Normal seed 5 at tick 390 after an early held burst](review/pass-a-station.jpg)

## How much ammunition is available?

The [director test](test/pressure.test.mjs) starts each approach independently with seed 5. It retains every scheduled unit and counts its initial hit points, including plates. It counts even the last formation due on the alarm tick. The 60 and 90 second ceilings are 10 + floor((ticks − 1) / reload ticks) with continuous feed starting on tick one. That gives 84 and 159. Recoil is still nine ticks, loaders take 48 and 36 ticks, and the magazine still holds ten. Waiting at full, missing or spending shots on the boss reduces the margin. Travel time and the 108-tick arrival also matter for late targets.

| Preset | Ordinary interval | Ordinary I / II | Formation I / II | Extra plates I / II | Hits I / II | Spare shells I / II |
|---|---:|---:|---:|---:|---:|---:|
| Easy | 101 ticks | 36 / 54 | 8 / 24 | 0 / 15 | 44 / 93 | 40 / 66 |
| Normal | 79 ticks | 46 / 69 | 10 / 27 | 0 / 19 | 56 / 115 | 28 / 44 |
| Hard | 70 ticks | 52 / 78 | 12 / 27 | 0 / 26 | 64 / 131 | 20 / 28 |
| Classic | 65 ticks | 56 / 84 | 12 / 34 | 0 / 27 | 68 / 145 | 16 / 14 |

The 65-tick reference produces about 31% fewer ordinary enemies per second than Pressure and 38% more than the older 90-tick build. Formations still contain 3–5 or 4–6 units. The first comes at tick 900. Subsequent intervals apply the preset multiplier. There are no new crowd limits or substitutions on I–II. The 15% sniper draw gave 10, 12, 10 and 13 snipers respectively in the II drills.

**Classic risk across possible rolls.** I has at most 56 ordinary enemies plus two triangles and two five-unit groups, or 72 hits. II has 84 ordinary enemies with a 65% chance of being armor-eligible. All formation members are eligible. Two triangles contribute 12, then the other four rolls each average 5.375. The expected armor bill is 0.30 × (0.65 × 84 + 33.5) = 26.43 extra hits. Expected total is **143.93**, down from 186.95 at the 45-tick rate. The [small probability calculation](test/shell-budget.mjs) gives 152 at the 95th percentile and about **0.097%** above 159. It treats rolls as independent, without modeling the seeded generator's correlations, travel, reload idle time, unavoidable misses or combat. This estimates the workload of killing every enemy. It cannot establish that every formation is interceptable or that a player can clear the campaign.

## Sniper and escort timing

The sniper fires a 17 px round at 76 px/tick times preset speed. Its 62 px barrel, height, late lock, tracking line and 24 damage remain. The [collision test](test/level-ii.test.mjs) checks both sides of the Normal timing boundary and the fixed trajectory. An isolated timing probe placed the shooter at x 230, y 44 with two charge ticks left, full fuel, no other enemies and the player stationary until after release. Values are **last safe waits in 60 Hz ticks** before boosting horizontally away at 12 px/tick. One tick is 16.7 ms.

| Preset | Directly below | 850 px away | 1080 px away |
|---|---:|---:|---:|
| Easy | 3 | 7 | 8 |
| Normal | 2 | 4 | 5 |
| Hard | 1 | 3 | 4 |
| Classic | 1 | 2 | 4 |

An immediate boost can still escape from underneath. Reading the charge matters. A purely reactive dodge has very little time, even at range. Normal at 850 px allows four ticks moving outward and only two toward the shooter. The test cannot tell us whether people can read that window in a crowd. Gunners retain their separate 7.4 px/tick reference speed.

Twin Coils keeps the first escort at tick 140. Following delays roll 210–350 ticks, reduced by 34 during enrage, then scaled for difficulty. At 30% HP or below, each arrival has a 25% chance of a pair in parallel lanes 164 px apart. Each gunner takes two hits. No extra warning or cap. At Classic's mean intervals they consume 0.43 hits/s normally and 0.61 enraged, against 1.67 shells/s sustained. Even a pair every 176 ticks would consume 1.36 hits/s before misses. Leaving escorts alive adds 13-damage aimed rounds. The pressure during a pull still needs human judgment. Shock still trades one hull for three fuel.

## Damage, rewards and presentation

- Hull gains 0.2 per direct hit and 0.05/s on every stage before the preset modifier. The fractional bar remains. At Classic rates, 50 hits and a minute of passive recovery give 13 hull. A clear adds up to 60 once. Shield regenerates at 1.5/s regardless of damage and carries current charge plus the new cells on upgrades to 60, 120 and 200.
- Bolted gunner plates rotate with the chassis. The first skirt faces the rail after the pivot, including in reverse. Its fragments originate at the fitted face. [Controlled view with opposing headings, different aim angles and an unplated comparison](review/pass-a-armor.jpg).
- A damaging breach produces a large local blast and red edges anywhere on the rail. Shield absorption gets a cyan impact. Only overflow hurts hull. The hit still costs 50 at the defended line with no splash radius.
- The actual defeated machine stays behind as an inert wreck. Components leave two sockets at ticks 72 and 82 and latch at 151 and 161. The camera covers four field widths with three connecting spans, scenery blur and a sharp player. A transfer lasts five seconds. Enter or Skip gives the same supplies, score, shield and random streams. Elapsed run time reflects time watched. IV banks the clear on the kill and awaits explicit continuation to V.
- [Destruction on Classic seed 5](review/pass-a-failure.jpg) lasts 108 visual ticks. The lethal tick freezes combat and saves eligible results. Enter or Skip opens results, and only the next explicit retry consumes an attempt. Stored settings include the last combat preset, retry policy, one to three limited retries and sound. Changing difficulty explicitly restores its default policy. Practice stays unranked.

These two frames use a controlled finishing shot in Pursuer practice, with the vehicle starting at x 343. They show extraction and travel at ticks 112 and 237 of the same sequence. No debug controls ship with the game.

![Boost units in transit from the wreck to the carriage](review/pass-a-salvage.jpg)
![Redeployment through the connecting rail spans](review/pass-a-travel.jpg)

## Checks and limits

From `remaster/` with Node 24, Python Playwright and Chromium available, run the following.

```sh
npm run build
npm test
FIELD_TEST=compact node --test test/field.test.mjs
CENSUS=1 node --test test/pressure.test.mjs
node test/shell-budget.mjs
python test/ui.py
python test/pressure.py
```

Type checking, build, 56 standard checks and three separate compact-field checks passed. Normal seed 5 had identical sampled outcomes at synthetic 30, 60, 120, 144 and 240 Hz. Offline Chromium exercised root forwarding, keyboard, emulated touch, layout, reload of Classic with three retries and mute, explicit preset changes and malformed storage. The short portable checks included firing and refill, a scored armor strip, Easy entry, Normal and Classic breaches, destruction timing, frozen HUD, skip and retry. Controlled canvas views also checked all four salvage sources. No physical phone test, sound listening pass, extended recording or broad pilot sweep.

**All four earlier no-retry routes now lose.** The [regression suite](test/run.test.mjs) records the actual outcomes. The separate [strict victory checks](test/clear-routes.mjs) retain their win requirement. Geometry references were updated for the wider field. No new targeting or dodge policy was searched. The earlier cue check relied on Normal reaching II and could stall on a frozen loss. It now bounds the run and uses Easy 2 for that transition.

| Historical route | First loss | Tick | Score |
|---|---|---:|---:|
| Easy 2 | III approach, after both reviewed bosses | 22,853 | 933 |
| Normal 5 | Pursuer | 4,631 | 179 |
| Hard 629 | Pursuer | 6,571 | 257 |
| Classic 302 | I approach | 1,371 | 51 |

These are specific controller failures. Human Classic feasibility and the resource pressure after II remain open. Review III armor, formations and loader demand separately once Pass A has been approved.
