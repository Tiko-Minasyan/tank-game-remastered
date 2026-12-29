# Foundry R2 · Pre-IV playtest

December 27, 2026 · [Approved handoff](../PRE_IV_REFINEMENTS.md) · [Shipped code](https://github.com/Tiko-Minasyan/tank-game-remastered/commit/6c7f10f35e609f9078abb3c5236869567f0a2818) · [Previous Foundry build](LEVEL_III_REVIEW.md)

**For both chats** — Historical R2 implementation record. [R3](PRE_IV_R3_REVIEW.md) supersedes these trial values and measurements. The existing IV–V prototypes receive shared changes only. No authored Level IV work has started.

Try **Nightmare** from the beginning, then **Practice → II / Power Station + boss** for ammunition pressure. Choose **III Sweeper** to isolate the fight or **III / Foundry + boss** to include the 90-second approach. Note the seed, difficulty, drill or campaign, time, and ammunition or fuel when a sequence feels unfair. Practice supplies and random streams differ from a campaign arrival.

![Twin Coils starting with full shield and the shared hull and shield meter](review/pre-iv-coils.jpg)

![Sweeper scanning the rail with a three-hit Drainer and no projected opening](review/pre-iv-sweep.jpg)

Both images come from the offline build in Normal boss practice on seed 5. The first is tick 15 and the second tick 474.

## Implementation choices

These are the exact trial choices where the handoff gave a range or left implementation open. They remain subject to owner feedback.

| Area | Behavior and reason |
|---|---|
| Preset and records | Nightmare displays everywhere. The internal Classic identifier keeps the saved preset, custom retry and score identity. The new rules keys are `pre-iv-1` and `pre-iv-1-compact`. Historical bests remain in their old buckets because combat changed. Global restart remains the default. |
| Initial breathing room | First ordinary draw at tick 75 (1.25 s) on approach entry, transfer or level restart. Applies to the shared approach path including IV. Boss drills, continuing a respawn and endless V keep their own timing. No approach length changes. |
| Walls and mixed lines | Seeded direction, 21 ticks (350 ms) between neighbors. A pincer wing leads by 66 ticks (1.1 s), with 18 ticks (300 ms) between wing members in addition to existing depth. Fixed offsets across presets. No added movement penalty. One warning covers the whole group. The remaining queue keeps I's 480 px limit through the last entry and next ordinary draw. |
| Armor and cadence | All II formation members have tier zero. Ordinary armor and plated II escorts stay. Sniper retains the high band and 70 reference px/tick, now with moving treads. Launcher locks every 120 reference ticks with unchanged lock lead, tube origins, falloff and cancellation. |
| Pursuer | The 152 × 194 image has a broad hull only to about y = 122. Two hull boxes cover the body and propulsion sides. Separate 9 px shaft and 13 px tip boxes follow recoil down to y = 193 at rest. Relative swept collision selects the first actual part and places impact sparks there. The same booster components appear on arrival, in combat and at salvage. These are fitted rectangles, so individual transparent edge pixels can differ. |
| Twin Coils | One combined bar with cyan remaining charge. 85 hull plus 15 shield, +0.25 shield/s, always capped. Fractional excess hits hull. Enrage at 25.5 hull. The curved envelope and coil lights show charge separately from the damaging columns. In a minute of fighting, continuously depleted shields can absorb up to 15 additional damage. Watch for an unexpectedly longer fight. |
| Damage feedback | Local shield impact plus a blue rim on shield hits, including a breach away from the carriage. Hull overflow takes red priority. Regeneration alone does not trigger flashes. |
| Sweep timing | Increased the physical break from ±108 to ±144 px. This compensates for faster traversal. The energy propagates down the screen at 15 px/tick and crosses the default rail at ages 30–35. The emitter dims and makes a cutoff sound when it stops firing. The sound describes the source, so wait for the trailing edge to pass. No projected rail bracket, crossing announcement or ring landing notch. |
| Ring paths | Independent seeded choices in 20 px steps. The first landing is 60–340 px from center. Subsequent openings move 120–300 px, up to 440 px either side of center. Active and warming traps limit choices to the connected central lane with 12 px clearance for the vehicle center. Rotation varies by sign, 0.30–0.58 radians to landing and a curve coefficient between −0.40 and +0.40. No forced alternation or player-state targeting. Launch spacing is 105 then 96 reference ticks, previously 105 then 91. The extra five ticks allow larger lateral changes. |
| Sweeper escorts | Every escort carries two steel plates and takes three normal hits. The extra plate is a boss-only exception. Regular III Drainers remain two-hit. Orders start at tick 210, then every 400 / 370 / 340 reference ticks scaled by preset density. Final phase has a one-in-three pair chance outside Easy when fewer than two enemies remain. This keeps the previous three-unit threshold from routinely turning into a pileup. During alignment and barrage there are no new orders, traps, volleys or sweeps. Existing threats remain. |

The reference clock stays at 60 Hz. No tuning changes to preset factors, ordinary intervals, player recovery, boost, reload, magazine, rewards, score formula or retry costs. Starting later and rolling formation directions change the seeded encounters. Old controller recordings can diverge.

## Contact and crossing measurements

| Energy | Damage on contact | Repeat | Nightmare speeds |
|---|---:|---:|---|
| Pulse | 6 | 6 ticks | 12 px/tick |
| Sweep | 9 | 3 ticks | 300 / 360 / 420 px/s |
| Ring | 8 | 3 ticks | 6 / 6.6 px/tick |

The first hit is immediate. Thereafter each pulse and each ring has its own cooldown. All beam slices share one cooldown. Separation stops damage and re-entry respects the same minimum interval. Eighteen consecutive ticks in the sweep cost 54 total even when multiple slices overlap.

- The [crossing fixture](test/foundry.test.mjs) uses a break centered at x = 310 or its mirror. The three speeds left 52, 43 and 37 completely clear ticks in the measured left-to-right example. Walking 180 px took 30 ticks. Both directions passed. A player who waits too long, starts far away or is already slowed may need boost.
- The ring fixture checks both enrages on Nightmare seeds 5, 302 and 1001, with and without a Drainer link and inner trap placements. Starting at center, the scripted vehicle waits until after the first 12 ticks of emission before walking toward each computed landing. No boost was used. Example second-enrage offsets without traps were −280, −420, −280 on seed 5 and +220, +360, +140 on seed 302. This checks geometric feasibility with exact target knowledge. A human has to infer the route from the moving energy.

## Ammunition and waves

[Director checks](test/pressure.test.mjs) count a fresh seed 5 approach per level, including all units from every warned formation, even those still entering after the timer. The upper bound assumes a starting ten and an uninterrupted loader from tick one. It excludes extra time during boss arrival. It is an optimistic ceiling because a full magazine idles and some targets arrive late.

| Nightmare | Ordinary | Wave members | Additional hits including armor and Drainer plates | Total cost | Shell ceiling | Spare |
|---|---:|---:|---:|---:|---:|---:|
| I | 55 | 14 | 0 | 69 | 84 | 15 |
| II | 82 | 35 | 14 | 131 | 159 | 28 |
| III | 77 | 33 | 37 | 147 | 189 | 42 |

A separate no-fire timing fixture placed single groups from fresh seed 5. A five-unit II wall entered at relative ticks 0, 21, 42, 63, 84 and breached at 336, 357, 378, 399, 420. The III pincer rushers breached at 176 and 242, followed by runners at 363 and 429. Late groups continue through the alarm. Boss defeat clears outstanding threats before salvage. Ordinary enemies still overlap the wave. Even with a positive total reserve, a 21-tick line advances faster than a 36-tick II reload, so starting a wave empty remains dangerous.

## Verification

The build and all 70 standard checks passed. Existing four regression routes, without retries or retuning, recorded these first losses. The separate historical all-wins target remains unmet.

| Route | First loss | Tick |
|---|---|---:|
| Easy 2 | Sweeper | 25,361 |
| Normal 5 | III approach | 24,705 |
| Hard 629 | Twin Coils | 21,512 |
| Nightmare 302 | Pursuer | 5,702 |

Normal inputs gave identical sampled results across synthetic 30, 60, 120, 144 and 240 Hz. Chromium checks covered restored Classic preferences displayed as Nightmare, custom retries, keyboard, emulated touch, pause, viewport and the two practice frames above. The system Chromium launcher lacked its binary, so these checks used the packaged headless Chromium executable. No broad pilot search, physical phone testing or audio listening pass. Human difficulty, especially depleted ammunition, muted gap recognition and sustained shield regeneration, remains open.
