# Foundry · Level III playtest

December 24, 2026 · [Playable change](https://github.com/Tiko-Minasyan/tank-game-remastered/commit/42e3ce2602c26f91d229346219ef9d5ad52adae6) · [Design](../LEVEL_III_DESIGN.md) · [Prior build](PLAYABILITY_REVIEW.md)

Open the root game, select **Normal → Practice → III / Foundry + boss** for the 90-second approach. Choose **III Sweeper** for the fight alone. Both start with 60 shield and boost. Try the approach with sound off. Look for the point where staying on a target costs you your escape. For a report include seed, mode, campaign or drill, armor, ammunition, boost and what fired together. Practice has a fresh random stream and full equipment. Identical seeds in campaign and practice can produce different encounters.

![Sweeper's first scan approaching an announced break on the Foundry rail](review/foundry-sweep.jpg)

*Normal 5, boss practice at tick 470, captured from the offline game. Gold brackets predict the opening. Cross against the scan when they turn green.*

## Before the Foundry

- **Level I.** Fit the entire formation inside the ±480 px limit around the last ordinary spawn. Use the player's position at warning time during Pursuer, when ordinary draws have stopped. Pick a legal center for the full footprint so the wings keep their spacing. An intervening ordinary draw and the first one after entry must also be within reach of all members. This is a placement constraint. Walking away from the last spawn can still cost an interception.
- **All formations.** Gold chevrons distinguish wave members. Wave runners have a gold charge and advance at 2 reference px/tick versus 3 for solo unplated runners. Rushers retain their orange engines and sprint. Regular armor also slows ordinary runners.
- **Presets.** Keep Classic as the reference. Give Easy the largest increase in time between threats, Normal a smaller increase and Hard the smallest. Enemy HP, boss HP, retry options and warning factors stay unchanged. The table shows the new factors. Larger interval factors mean longer delays. Shield recharge stays at 1.5/s for every preset.

| Preset | Spawn interval factor | I–II ticks before → now | III ticks | Attack interval factor | Speed factor | Hull recovery factor |
|---|---:|---:|---:|---:|---:|---:|
| Easy | 1.68 | 101 → 109 | 118 | 1.48 | .74 | 1.62 |
| Normal | 1.29 | 79 → 84 | 90 | 1.21 | .90 | 1.23 |
| Hard | 1.12 | 70 → 73 | 78 | 1.09 | .96 | 1.10 |
| Classic | 1 | 65 → 65 | 70 | 1 | 1 | 1 |

![Three gold-marked wave runners at left, ordinary runner and rusher at right](review/wave-markings.jpg)

*Staged comparison of Level I units using the production renderer.*

## Approach

![The two launchers show a rocket in flight and a charged tube while a Drainer holds the player](review/foundry-units.jpg)

*Staged Normal drill, 69 ticks after placing the units. Two armed runners flank the launcher, sniper, Drainer, gunner and second launcher. The orange ellipse is fixed at the original target.*

- **Armed runner.** Shoots straight down from the cannon as it advances. The 10-damage round travels at 6 reference px/tick. The shooter stops firing within 155 px of the rail.
- **Launcher.** Stops at y = 44. Locks the carriage center for 47 reference ticks before launch. A shell that destroys it on the launch tick cancels the target. In flight the rocket survives its source. Four alternating tubes share coordinates with the artwork. After 18 reference ticks a direct hit deals 38, half-radius takes 19, and 130 px or farther takes zero. Move after the lock or shoot the platform before launch.
- **Drainer.** Stops at y = 168 and tracks horizontally. One base plate, two hits. Within 295 px, speed falls to 85% and fuel stops recharging. No damage or active fuel loss from the link. Multiple links have one effect. Moving out of range or removing the last source clears it.
- **Composition.** Independent draws of 30% runner, 12% rusher, 15% gunner, 12% sniper, 9% armed runner, 15% launcher and 7% Drainer. No suppression of accumulated threats. Every 900 reference ticks a group of 4–6 enters. Triangles, walls, mixed lines, pincers, armored columns and supported assaults share the same family restrictions. Guard now debuts in IV with splitter and drone.

### Shell budget

At 60 Hz a continuous 500 ms loader gives ten starting shells plus at most 179 reloads before the 5,400-tick cutoff. Full-magazine idle time lowers available supply. Each older family rolls a 37% chance per additional armor layer, capped at two layers for I families and one for II. The expected ordinary cost is 1 + .42 × (.37 + .37²) + .27 × .37 + .07 ≈ 1.38 hits. A 70-tick interval allows 78 Classic draws or about 108 ordinary hits. That leaves about 81 for formations, misses and unused capacity. The tighter 65-tick cadence would add six ordinary draws.

The [seed 5 schedule check](test/foundry.test.mjs) starts from fresh streams and counts every scheduled enemy through tick 5,400, including a formation arriving exactly at the alarm. It retains all enemies to check the absence of crowd suppression. No aiming or collisions enter this count.

| Mode | Ordinary | Formation members | Extra tiers | Drainer plates | Total hits | Theoretical spare |
|---|---:|---:|---:|---:|---:|---:|
| Easy | 46 | 16 | 23 | 4 | 89 | 100 |
| Normal | 60 | 22 | 31 | 5 | 118 | 71 |
| Hard | 70 | 29 | 31 | 5 | 135 | 54 |
| Classic | 78 | 33 | 39 | 7 | 157 | 32 |

Classic seed 5 needs 83% of the theoretical supply to remove everything. This leaves little room to waste reload time. A short burst of demand can still exhaust ten shells. Record the first local shortage, especially when an armored column overlaps a sniper lock. No seed sweep or adaptive spawn correction was used.

## Sweeper

| Hull | Scan speed on Classic | Rings | Concurrent traps | Gunner reinforcement |
|---|---:|---:|---:|---|
| Above 70 | 195 px/s | 0 | 0 | Single |
| 70 through 31 | 219 px/s | 2 | 1 | Plated |
| 30 and below | 240 px/s | 3 | 2 | Plated plus ordinary, plated alone on Easy |

Patrol fires up to five short pulses ten ticks apart. Each moving 14 × 94 pulse deals 2 damage on first contact and every six ticks of continuing overlap. A scan interrupts ordinary fire. Each 36 px wide slice travels 15 px per tick from y = 155. On the default field it crosses the player at ages 30 through 35. The crossing cue and sound wait for the last slice to clear. Contact costs 50 once until separation. At a test break centered on x = 310, the three Classic speeds yielded 61, 54 and 50 green ticks. Walking 240 px takes 40 ticks. The last phase rewards lining up early.

![Expanding ring with mint endpoints, landing notch and violet ground trap](review/foundry-rings.jpg)

*Controlled boss drill at 25 HP, with reinforcements disabled for visibility. The notch shows the center of the coming opening. The player shown at left has missed it.*

Sweeper centers itself and waits for old pulses before the barrage. The first ring launches after 42 ticks. Classic intervals are 105 ticks in the first enrage and 91 in the second. Opening centers alternate 112 or 132 px either side of center. The next mint notch appears while the boss charges. Contact uses the actual 16 px circular band outside the rotating opening against the full 80 × 80 player. Each ring can hit once for 32. Patrol, new trap placement, new escort orders and sweeps pause during the barrage. Deployed units remain dangerous.

Violet traps energize after 84 reference ticks and last 11 seconds. The player's center inside the 284 px zone gives 35% speed. Overlap does not multiply the slow. The middle stays clear for crossing and sweep breaks avoid trap zones. In isolated Classic trials both mirrored patterns could be walked from center or escaped by immediately boosting from the opposite edge inside an active trap. Staying at center was hit by every ring. These tests assume early correct input and a full fuel tank for the edge escape. They do not guarantee a path after a late reaction or with depleted boost.

Salvage installs the paired weapon cells. The clear repairs up to 60 hull once. Transition adds 60 charged shield to what remains, up to 120. The independent heavy shell deals up to 7, has a 175 px radius and recharges in 22 s. The existing 300 ms IV reload is provisional. Authored Juggernaut and Survival work remains on hold. Shared families, preset changes and the guard debut carry forward.

## Verification

- Node 24, npm test and build. All 65 standard checks passed. All three compact-field checks passed separately. [Focused checks](test/foundry.test.mjs) cover reach, schedules, rocket timing and tubes, Drainers, pulses, scan windows, moving gaps, phase changes, escorts and the skipped reward.
- [Four existing routes](test/run.test.mjs) ran without retuning or retries. Easy 2 and Normal 5 reached III with 200 and about 106 hull respectively, each with 60 shield and ten shells. They cleared Sweeper at ticks 27,328 and 27,165, then cleared IV and eventually lost in Survival. Hard 629 and Classic 302 lost against Pursuer at ticks 6,604 and 7,127. The separate strict historical all-wins target remains unmet. Identical Normal inputs matched sampled state at synthetic 30, 60, 120, 144 and 240 Hz.
- Offline Chromium checks via [pressure.py](test/pressure.py) and [ui.py](test/ui.py) covered both field choices, Foundry and boss practice, resource displays, transfer, failure, resume and touch layout. No physical phone, device speaker or hardware refresh-rate validation. The three staged images use the actual renderer with manually arranged state. The normal scan capture uses the shipped unmodified practice entry.
- Scores use new keys sweeper-b1 and sweeper-b1-compact. Earlier records stay separate. Wait for owner feedback on ammunition, positioning, difficulty separation and boss order before further tuning.
