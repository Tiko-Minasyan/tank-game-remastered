# Four encounters, four different decisions

The designer confirmed that only the first two levels were finished. Shock replenishing fuel was intentional. The laser was meant to leave a way across. Descent was a sketch. The owner has now fixed the order and approved the expanded III/IV concepts, rewards and enrages in [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md). **This document is historical reconstruction and early experimental design; it is subordinate to that spec.** Earlier proposals below (including staged descent variants and alternate fight order) are evidence, not implementation requirements. The first two can be beaten in the [recorded run](research/results/replay.json). The other two were entered with controlled initial state. The working names describe the job of each fight.

## 1 · Pursuit — when to leave the firing lane

![Pursuit with a shot in flight](research/screens/pursuit.jpg)

**Original.** The blunt red hull follows the player's center at 180 px/s, then 450 for 100 ticks after 300 ticks of buildup (5 s normal, 1.67 s surge). It corrects only outside a small tolerance. A single 35 × 50 shell drops at 1800 px/s every second for 30 damage. One bullet triggers two closely spaced restarts of the same firing sound. The green bar and yellow power line track health and surge. Regular spawning stops, existing units and formations remain. The hull takes 60 hits, 2.5 each, and each heals once.

**Counterplay.** Fire while the hull follows, then cross its center just before the beat. Moving at 360 outpaces ordinary pursuit and loses to the surge. Let it catch up on purpose to land a burst. Keep three shells or a replenishment plan when the wave warning sounds. A perfect escape from center is nearly impossible on visual reaction to the projectile alone.

**Earlier proposed finish (historical).** Preserve the 1 s rhythm and 60 hits in Classic. Show barrel compression and an audible click 200 ms before fire. The click forecasts the beat, with the muzzle still tracking as in the baseline. Convey surge by a widening track imprint and two short exhaust pulses. Give the last shot a distinct clank. Delay any speed change until measurements show the cue fails.

**Pass when** the aligned 60 Hz test still exercises both directions, attack cadence never drifts through a surge, a wave warning can coexist with the boss bar, the click corresponds to exactly one projectile and the stage-two reload period applies to the first new load after the transition.

## 2 · Twin coils — which side to reserve

![Discharge and the reachable field](research/screens/discharge.jpg)

**Original.** Horizontal patrol at 240 px/s. Every 1.5 s it releases eight alternating 40 × 40 bolts in 100 ms increments. Each falls at 480 px/s for 10 damage and adjusts x by roughly 180 px/s using two successive comparisons. From y 155 the first overlap can occur after 41 steps, about 683 ms. An ID 5 gun periodically adds crossfire. Ordinary formations pause. A 150 HP kill needs 100 hits at 1.5 each. Two heal calls reward each shot.

Power rises 0.15 per update. At 120 (~13.33 s) normal firing is interrupted, the charge sound starts and the boss follows at 150 px/s while dragging the player toward it at 120. At 150 (~16.67 s) the main field begins for about 2.5 s. The area is [boss.x−175, boss.x+360], tested against the full player width. Each inside tick removes 1 HP and adds 3 fuel. Visible electricity scatters across a different width. The regular shooting timer restarts after the field. Already queued bursts can continue. The recorded controller took most damage here.

**Counterplay.** Lead the moving hull by about 80 px at normal shot flight. Cross guided bolts early. Clear lateral shooters before the pull. Choose the side with runway while there is time, and save boost for changing sides. The visible twin bolts do not describe the entire hazard.

**Earlier proposed finish (historical).** Keep the moving pressure. Draw floor hatching on the actual damage interval, plus a tick mark at each safe player-center boundary. Signal the pull with inward chevrons. Replace jitter with coherent energy filaments. Use a rising tone, a brief gap at lock, then a distinct release. Preserve the intended fuel gain while taking shock damage. Test clamping fuel to 0–155 and marking the first moment a boost becomes available. Test the original asymmetry against a centered field before committing. The demo deliberately simplifies this into a locked strip.

**Pass when** the last volley is canceled or allowed to finish by a documented rule, a stationary centered target receives exactly the specified tick budget, both screen edges have a tested exit from approved starting states, the overlay and damage agree, death clears the field and stage three gets a fresh clock and full boss HP.

## 3 · Sweep — where the opening will be

![Direct-entry sweep](research/screens/fixture-3.jpg)

**Original.** Orange pointed hull, 240 px/s patrol. Six 70 × 130 pulses start at 0, 200, 400, 700, 900 and 1100 ms in a 1.5 s loop. Each drops at 600 px/s, reaching a stationary aligned player in ~400 ms. It deals 2.5 each overlapping update until removed. Audio reuses the second shoot cue. ID 6 escorts enter eight at a time with 200 ms spacing, then 45 s off. Every 5 s of ordinary power buildup the hull stops its recurring volley, seeks an edge, then moves at 60 px/s across the arena while emitting 100 × 180 laser segments except across a random 100 px span. A full pass takes about 19.5 s. It receives 1.5 damage per hit with double healing.

**Missing.** No contact code for the special. A skip in firing positions is ambiguous because of shot width, flight and slope. The player can currently follow the vulnerable sweeping hull. The sampled controller won every isolated trial even while spending much of the fight on the escorts.

**Earlier proposed finish (historical).** Keep the original moving hazard and its brief interruption. The player stays ahead of the beam, crosses when the last segment clears the rail, then fires from the other side. Mark the break at the bottom edge with two moving lights that separate as the last segment clears. Use the same segment times for damage. Give the first crossing room to teach the move, then let the player clear threatening gunners before the next return. Keep the break within the actual traverse, even when it spawns near the turn.

[Moving sweep trials](research/SWEEP.md) support testing a brisk return. With 100 ms decisions both 60 and 120 px/s produced 35/40 clears, but the faster variant halved median winning time. Suppressing armor reduced the slow variant to 22/40. Compare both fights with both resource sets before swapping them. The old [stationary gap study](DIFFICULTY.md) remains a separate alternative.

1. Test the sweep alone. Compare 60, 90 and 120 px/s passes, then a slow introduction with a faster, clearly signaled return. Record idle time and free hits.
2. Compare the original multi-tick ordinary pulse to a capped 3 × 7.5 pulse with visible pulses. Mark each damaging tick, and retain armor-first absorption.
3. Add four escorts, then eight. Start with the 2022 cadence and move spawn timing only where recorded crossfire removes the route. Below half health, try a reversed approach direction with an equally early cue. No hidden acceleration.
4. Reward lining up with the moving hull between threats. Use a descending scanner tone, a clean break at the gap and a short stagger when the emitter fails.

**Pass when** an automated path solver witnesses a safe route for every accepted pattern at the specified latency, the beam damages outside and never inside its opening, the indicator remains accurate at each refresh rate, no pulse survives reset, and a normal clear reaches the fourth stage once.

## 4 · Final press — how long to hold position

![Direct-entry fourth boss](research/screens/fixture-4.jpg)

**Original.** Circular red turret and heavy single barrel. Sweeps at 240 px/s and descends 0.6 px/s. Fires five 40 × 40 shells at 0/100/200/300/400 ms every 800 ms. Speed 600 px/s, 10 damage per impact, first aligned contact after 29 ticks (~483 ms). A full burst moves the muzzle about 96 px horizontally. No implemented power phase. The red body takes 150 one-point hits and heals once per hit. The shot sound is shared with the first boss. Current death plays explosions without the earlier score or healing, increments to an undefined stage and never ends the game.

**Counterplay.** Lead the muzzle on the outbound pass, dodge the line of shells it leaves behind, save a burst for the reversal and intercept runners when the gun is moving away. The prototype’s 300 ms reload can recycle ammunition before impact. This upgrade and all later rewards were undecided in the legacy prototype; the current reward plan is in [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md). The fourth solo fixture won. The same policy failed with regular enemies and waves. Establish a real roster before drawing conclusions.

**Earlier proposed finish (historical).** Test the existing gradual advance first. At 0.6 px/s, a 107 s fight takes roughly 64 px off the starting distance, reducing first contact from 29 ticks to about 23. Set a minimum safe firing distance and test whether slower players get trapped. For a first prototype, expose a side drive during a longer pause every fourth burst. A drive hit briefly stalls the descent at the cost of a shot on the hull. Show which side will open before the pause. The original shell takes about 333 ms to reach the hull, so the normal 400 ms lull leaves little time to read and act. No new control is required.

**Earlier alternate design (superseded by modular Juggernaut).** Keep the five-shot cadence and move in discrete steps. The first pass uses y −5. At 2/3 and 1/3 HP, retract the barrel and advance 36 px during a clearly marked 1 s ceasefire. This shortens nominal contact from 29 ticks to 25 and 22. Sound a distinct ratchet per step. Resume from a clearly indicated firing point. Alternate a brief runner flank and a duel window with time to unload. Begin without summons in the final window. Test one formation only after the player has learned the shorter dodge.

A clear should stop spawns, disarm remaining hostile fire, preserve the final frame for a short hull breakdown and show score, elapsed time, accuracy, breaches and restart. Whether a simultaneous death wins remains open. Log that tick explicitly. No fifth boss. The earlier no-fifth-level idea is superseded: owner approved explicit campaign victory followed by bossless Level V survival.

**Pass when** the gun pattern is predictable and survives direction reversals, the chosen descent stops at its safety limit (each step triggers once in the staged variant), movement never covers the rail, escorts obey the explicit budget, the win state freezes scoring and movement, and Enter restarts directly. Complete one unmodified four-boss run at each supported difficulty before release.

## Historical campaign acceptance (extend using current specification)

Require clean start → four approaches → four fights → victory and a second fresh run in the same tab. Include snapshots at warning, charge, lethal hit and restart. Kill each boss during a volley, during a special and while the player is losing HP. No previous-phase timer, effect or projectile may affect a later stage without an explicit carryover rule. Keep favorable and unfavorable seeds and at least one human-completed Classic replay as regression evidence.
