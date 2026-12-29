# Foundry R3 playtest

29 December 2026 · [Owner handoff](../PRE_IV_TUNING_R3.md) · [Implementation](https://github.com/Tiko-Minasyan/tank-game-remastered/commit/91d7341480c0bb1f47ba92673994562203af29e2) · [R2 measurements](PRE_IV_REVIEW.md)

Open the root **index.html** and look for **Foundry / R3**. Practice → III Sweeper starts with full resources. Try the same preset with III / Foundry + boss to see how a depleted reserve changes the encounter. For the second boss, compare II Electromagnet to II / Power Station + boss. Report the seed, preset, starting resources and which attack felt too easy, unreadable or unavoidable.

**Next decision belongs to the owner.** Review the relative difficulty of II and III, the fuel tradeoff and whether the capacitor transfer explains the heavy shell. Keep escorts at three hits while evaluating this change. No authored changes to IV or V. The shared boost, healing, fitted armor and carried weapon art continue into the existing prototypes.

## Trial values in the playable build

All values use 60 simulation ticks per second. The record keys are `pre-iv-3` and `pre-iv-3-compact`. The preset, sound, retry settings and earlier score buckets are preserved.

| System | R3 behavior |
|---|---|
| Twin Coils | 60 hull, 20 shield at entry, 0.25 shield/s, overflow into hull, enrage at 18 hull. Initial effective durability falls from 100 to 80. Same eight bolts, pull, discharge, escorts and reward. |
| Ordinary II armor | 35% for runners and sprinters, previously 30%. No armor on II formations or debut families. Twin Coils still deploys plated gunners. The 37% later roll and endless curve stay separate. |
| Recovery | 0.06 hull/s and 0.22 per direct hit on every level, scaled by preset. 100 hits in 90 seconds now restore 27.4 instead of 24.5 before multipliers and cap. Shield still recovers at 1.5/s. Each boss repairs up to 60 hull once. |
| Boost | 200 fuel, 2 per moving boost tick, 0.5 per unblocked idle or walking tick. 100 boosted ticks cover 1,200 of the 1,432 px rail. Refilling from zero takes 400 ticks. Holding boost through exhaustion still waits for 12. Pull takes 1.5/tick and shock still returns 3/tick in exchange for hull. |
| Sweeper | 100 hull, thresholds 70 and 30. Pulses deal 6 every 6 contact ticks. Beam and rings deal 9 and 8 respectively every 3 contact ticks. No projected escape guide. |
| Drainers | First order at tick 210, then 270 / 235 / 200 ticks times density. Three-unit cap, occasional final pairs outside Easy, no orders during alignment or barrage. Two hits for ordinary III, three for escorts. One visible curved plate per extra hit turns toward the player on the rotor, independent of the tread pivot. The link still blocks recharge and reduces movement to 85% without stacking. |

## Implementation choices for both chats

- **Sweep.** Chose ±76 px inside the requested range. The 152 px interruption less the 36 px strip leaves a nominal 116 px opening for an 80 px body. Discrete emitter positions affect edge clearance. The emitter moves at 5 / 6 / 7 px per tick before preset scaling. Old energy travels 15 px/tick and contacts the default rail at ages 30–35. The cutoff sound signals the interruption at the source. Watch the trailing edge reach the rail.
- **Rings.** Two at 11 px/tick spaced 90 ticks, then three at 12.5 spaced 80, before speed and interval scaling. The first starts 42 ticks after alignment. Angular half-widths remain 0.26 and 0.235 radians. Each gap turns a seeded ±0.80–1.20 radians to its nominal crossing. Kept the prior connected-lane offsets and 12 px center clearance from traps. No new pulses, traps or sweeps during a barrage.
- **Spin adjustment.** The old +0.40 curve extreme at 1.20 radians could hit a centered vehicle on Compact. One example used a 60 px offset, final phase, Easy speed. R3 samples curvature from −0.40 through 0 in 0.01 steps, so the opening turns fastest early and has more clearance around contact. After landing the angular clock eases from 1 to 1.30 over another 60% of the original flight time. Rays past the horizon explicitly include or exclude the rail half-plane to avoid a false opening from tangent wraparound. Review readability at close range.
- **Trap.** Violet muzzle charge lasts 36 ticks across presets. The reservation contains only a release tick. At release the target uses the player's current side, at least 302 px from center and 142 px from the edge. The capsule moves in a straight line from the moving gun at y = 155 to the rail center. Flight takes distance divided by 36 rounded up to whole ticks. No homing, ground preview or direct damage. Impact immediately creates a 284 px field for 660 ticks at 35% movement. The visual impact fades over 14 ticks. Existing induct, zap and arc sounds mark the three events.
- **Ordering.** One muzzle handles one reservation or flight at a time alongside live fields, up to one total slot then two. A due special waits for the capsule to land before selecting its path. No new volley starts during that wait. A kill or level reset clears the whole hazard. Respawn clears a launched capsule with other loose projectiles and retains an in-progress boss charge and active fields. The fortress still uses its previous timed warning.
- **Salvage.** Two copper-wired packs feed the laser. On the wreck each plug retracts for 16 ticks before extraction at transfer ticks 72 and 82. The same packs fly to the cannon and latch at 151 and 161. Each lights cyan and pulses into the breech for 25 ticks. The 300-tick transfer remains skippable. The heavy shell still costs no magazine round, travels at 540 px/s, deals 7 central damage with 175 px falloff and recharges in 22 seconds.

## Verification

The TypeScript check and offline build passed. The [focused fixtures](test/foundry.test.mjs) cover the real strip delay, pulse and ring contacts, charges and fixed trajectories, slot handling, escort timing, resource changes and reward cleanup. A Chrome preview showed the R3 menu and controlled render frames for charge, flight, field, armor bearings, ring, wreck, extraction and fitted packs. These were isolated states, including a forced defeat for salvage. No physical phone or listening test, extended recording, full device matrix or broad bot sweep.

- A clean Nightmare sweep at x = 310 and its mirror left **26 / 21 / 17 fully clear rail ticks** in the three phases. A 180 px boosted crossing took 15 ticks and 30 fuel, passing in both directions. These are specific alignments. Waiting for the rail to clear before deciding can leave very little margin.
- Nightmare seeds 5, 302 and 1001 passed both ring phases from center with full fuel, both clean and with a Drainer and inner traps. The fixture waited 12 ticks after each emission and used the computed landing position. Human players have to infer it visually. No claim of a guaranteed route from an arbitrary starting position.
- [Seed 5 Level II counts](test/pressure.test.mjs) include late formation members. The optimistic 159-shell ceiling is ten starting shells plus 149 reloaded before the alarm with no idle time. The ordinary intervals remain 65 for I–II and 70 for III before density scaling.

| II preset | Ordinary | Wave members | Extra plates | Total shells | Spare |
|---|---:|---:|---:|---:|---:|
| Easy | 49 | 23 | 9 | 81 | 78 |
| Normal | 64 | 21 | 15 | 100 | 59 |
| Hard | 73 | 27 | 16 | 116 | 43 |
| Nightmare | 82 | 35 | 16 | 133 | 26 |

The four existing [route fixtures](test/run.test.mjs) ran once each at 60 Hz without retries. The pilot's fuel estimate now reads the same capacity and recharge constants as gameplay. No steering or targeting changes. The first losses were Easy 2 at Sweeper (24,396), Normal 5 at Sweeper (27,150), Hard 629 at Twin Coils (20,050) and Nightmare 302 at Pursuer (5,702). These are regression baselines only. Human balance and a natural full clear remain open.
