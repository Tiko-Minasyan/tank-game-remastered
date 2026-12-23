# Pressure · Levels I and II

December 24, 2026 · [Owner handoff](../PLAYTEST_II_FOLLOWUP.md) · [Previous build](LEVEL_II_REVIEW.md)

## Try this first

Open the repository root **index.html**. Play Normal on the default field. For a faster comparison use **Practice → II / Power Station + boss**. Choose the separate **II Electromagnet** button to check the volley and armored escort alone. Landscape supports simultaneous movement and fire. On a phone, slide onto either outer arrow for boost.

For a repeatable comparison, append the following query to the game address. The root preserves it. Use the same starting mode and seed in both trials. A campaign reaching II has already consumed random draws, so its II layout will differ from direct practice.

| Trial | Query | Logical size | Score key |
|---|---|---|---|
| A · Density only | `?seed=5` | 1350 × 600 | `pressure-1` |
| B · Same rules, expanded field | `?seed=5&field=wide` | 1512 × 672 | `pressure-1-wide` |

The trial has its own menu and pause label. Remove the query to return to A. No field preference is saved. A seed keeps the random stream reproducible, while the changed bounds map draws to different coordinates. Older records remain separate.

| A · Standard | B · Wide |
|---|---|
| ![Standard station](review/pressure.jpg) | ![Wide station](review/pressure-wide.jpg) |

Normal station practice at tick 318, identical stationary input with fire held through tick 100. Compare the aiming line, tank size and how close the rusher is to the rail.

## What changed

- [Spawn director](src/enemies.ts) uses a constant 45-tick base interval on I–II, previously 90. Same difficulty multipliers, 60/90-second approaches and 900-tick first wave. Subsequent waves use the existing density multiplier. I–II no longer check an active-count budget. Ordinary spawns sample uniformly from the intersection of legal centers and the last center ±480 on I or ±675 thereafter. The first draw can be anywhere legal. No adaptive spacing or streak prevention.
- II draws 45% runners, 20% rushers, 20% gunners and 15% snipers, up from 5% sniper weight. Snipers and gunners can accumulate and aim simultaneously. Boss schedules, enrages, rewards, shock fuel conversion, HP, recovery, magazine, recoil, loader and movement rates are unchanged.
- **Single-enemy waves.** I found no one-unit generator in the old I–II approach plans. A pincer previously put just one enemy on each side. Another possible source was the point of a triangle crossing first. The exact reported incident remains unconfirmed. Warned groups now contain 3–5 on I and 4–6 on II. Pincers show separate warnings for two or three vehicles on each flank. The director fits the entire footprint before choosing a center. Triangles use 72 px lateral and 76 px row spacing with the point first. The middle column can hit all three vehicles in I and four of six in II. Lone and paired boss escorts have no wave alarm. Fortress doors retain local deployment cues.
- **Shared behavior.** Rushers spool at age 49 and launch at 73. Gunners patrol at y=204 and snipers stop at y=44. Both aim using their actual barrel pivot and launch nonhoming rounds at 7.4 and 64 px/tick before speed modifiers. The final tick uses the previous mark. III–V use these behaviors, the same player, ammo, effects, armor and warning path. Later rosters, ordinary cadence, overall budgets, boss and reward designs remain provisional. No authored Level III work began.
- **Presentation and provenance.** Original Canvas drawing code in [units](src/pass/units.ts), [machines](src/pass/machines.ts), [station](src/pass/station.ts) and [effects](src/pass/effects.ts) reuses the [existing assets](LEVEL_II_REVIEW.md#assets-and-reproduction). No new third-party media. Belt and wheel movement follows displacement, the gunner turns onto its patrol line and the barrel aims, flashes and recoils independently. Runners carry an exposed breach charge, rushers also have twin thrusters. Plate pairs attach at the nose, flanks and rear. An impact throws fragments and triggers the armor and clang samples. The Coil escort has a physical plate. Later external wards retain cyan rings. Alternating sockets emit short electrical pulses with the existing 40 × 40 collision body, steering and damage.

| Before impact | First armor hit |
|---|---|
| ![Two nose plates](review/plated.jpg) | ![Plate fragments and three points](review/stripped.jpg) |

![Twin Coils and compact electrical pulses](review/pulses.jpg)

## What was measured

The [director test](test/pressure.test.mjs) starts each approach independently at seed 5. It advances the real schedule and queue without moving or removing enemies. This deliberately stresses suppression. Every due ordinary spawn and formation arrived. Counts include a group due at the alarm boundary. These figures measure offered threats, not simultaneous living targets or victory rates.

| Preset | Interval in ticks | Ordinary I / II | Wave units I / II | II snipers | Hits to destroy all I / II |
|---|---:|---:|---:|---:|---:|
| Easy | 70 | 52 / 78 | 6 / 23 | 14 | 58 / 126 |
| Normal | 54 | 67 / 100 | 9 / 30 | 15 | 76 / 155 |
| Hard | 49 | 74 / 111 | 9 / 29 | 15 | 83 / 165 |
| Classic | 45 | 80 / 120 | 14 / 35 | 15 | 94 / 180 |

At 60 Hz Normal now spawns every 0.90 s instead of 1.82 s. Holding fire from tick 1 gives at most 10 + floor((approach ticks − 1) / load interval), **84 shells on I and 159 on II**. The HUD and simulation both went from 10 to 9 on the first shot, to zero at ticks 91 / 100 and back to one after release at 97 / 109. The numeric count shows usable shells. The partial segment shows the next load. No ammo mismatch was found.

Normal II's 155 HP of targets would leave four misses if fired entirely within the approach. This is a pressure estimate. Early idle time can waste loads, distant enemies cost time, late arrivals can survive into the alarm and boss, and the player can take damage or leave a ranged enemy alive. Hard and Classic II exceed the approach-only shell supply on this seed. An overfull schedule can be intentional. If human play shows repeated forced breaches, review formation workload and competing firing deadlines before raising HP or changing player speed.

The [original](../original/js/main.js) moved 6/12 px per update. Here it is 6/12 per fixed tick, matching 360/720 px/s at 60 updates per second. Original update frequency depended on display timing. Normal enemy speed is 0.9×. Bounded separations, continuous reload and the previous 1.21× interval also affect perceived speed.

## Field trial

[Geometry checks](test/field.test.mjs) use Normal, fixed starting positions and no pilot. Values are simulation ticks. Shot measurements count movement updates after emission.

| Measurement | Standard | Wide |
|---|---:|---:|
| Player center limits | 40–1310 | 40–1472 |
| Full walk | 212 | 239 |
| Unarmored ordinary runner from y=0 to breach | 197 | 223 |
| Regular shell from muzzle to top boundary | 33 | 38 |
| Aligned Pursuer shot to first damage | 11 | 13 |
| Sweeper damaging ages before increment | 13–22 | 18–27 |
| Sweeper horizontal limits | 90–1260 | 90–1422 |

Wide adds 0.45 s to a full walk and about 0.43 s to a runner's descent. It also extends warning time after launch for hostile shots. The 480/675 jump bounds stay fixed, so most consecutive ordinary targets gain little extra lateral separation. Formations and distant persistent threats can use the extra room. **Keep A as the default** until the owner compares both. At a fixed viewport, a vehicle in B appears about 11% smaller. The world is chosen once at load. Screen size and refresh rate do not select difficulty.

## Verification and limits

From `remaster/` with Node 24, dependencies installed and Chromium available for the Python checks:

```sh
npm run build
npm test
CENSUS=1 node --test test/pressure.test.mjs
FIELD_TEST=standard node --test test/field.test.mjs
python test/pressure.py
python test/ui.py
```

The 54 regression tests passed, including transitions, retry policies, shield/reward handling and the wide field. The three geometry checks also passed in standard mode. Short offline Chromium checks covered Normal on both fields, a scored first armor hit on seed 3, gunner travel, Twin Coils, a later gunner, keyboard, emulated two-thumb input, pause, practice restart, root forwarding and viewport fit. [Capture script](test/pressure.py) accepts a Chromium path and an optional screenshot directory. The five screenshots above are from the portable page.

**Historical win fixtures changed.** The original no-retry checks passed only on Easy. No pilot was rewritten. [Regression tests](test/run.test.mjs) now pin the following observed results. [Strict victory checks](test/clear-routes.mjs) remain available via `node --test test/clear-routes.mjs` and are expected to fail for the three losses. The Normal input trace matched across simulated 30, 60, 120, 144 and 240 Hz schedules.

| Existing route | Outcome on standard |
|---|---|
| Easy 2 | Dismantled both engines, cleared I–IV and entered Survival |
| Normal 5 | First death fighting Sweeper at tick 26,599 |
| Hard 629 | First death on II approach at tick 9,504 |
| Classic 302 | Run ended on I approach at tick 3,000 |

Full trace tooling now selects Easy 2. No long browser replay, recording or broad seed sweep was run for this pass. No physical phone, listening test or human completion claim. Next review should compare ammunition left entering each fight, missed interceptions during sniper locks, readability of moving armor and whether Wide helps on a real phone. Hold the Level III roster, reload and new Sweeper decisions for the owner.
