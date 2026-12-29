# Pre-IV final polish — R4

Owner feedback, 2026-12-29 (Yerevan). Baseline: [Foundry R3 / pre-iv-3](remaster/PRE_IV_R3_REVIEW.md), implementing [PRE_IV_TUNING_R3.md](PRE_IV_TUNING_R3.md). Owner's four targeted corrections before authored Level IV. Preserve all other R3 rules, including Twin Coils 60 hull + 20 shield, Sweeper's narrowed crossing, rapid rotating rings, Drainer escort durability/frequency, projectile traps, boost economy, recovery and physical salvage. This is the immediate small implementation pass; do not redesign the Level IV/V prototypes yet. Level IV design discussion can proceed while this polish is implemented.

**Implemented 2026-12-30.** [R4 playtest notes](remaster/PRE_IV_R4_REVIEW.md) document the crossing limits, spin choices, visual checks and remaining human review. **Update after owner play.** [Foundry R5](remaster/PRE_IV_R5_REVIEW.md) supersedes the R4 Sweeper timing, sweep damage, trap placement, ring selection, spin and capacitor cues. Keep other R4 changes. Level IV awaits a separate handoff.

## 1. Twin Coils shield appearance

- Make the existing shield envelope visually substantial at high charge. Cover it with **many small, filled opaque/strongly visible hexagonal cells**, not a handful of oversized outline polygons or a sparse decorative pattern. Keep the shield's recognizable curvature, coherent honeycomb spacing, energy coloration and actual hit effects. Avoid obscuring the boss's entire silhouette, attack cues or projectile readability.
- Overall visibility/opacity and cell illumination scale smoothly with actual remaining shield charge. Strong, clearly visible dense honeycomb near full; progressively fainter as depleted; barely visible near empty, disappears at zero. Recharging restores the look. A hit can briefly illuminate affected hexagons/local ripple. This interprets the owner's request for a more opaque shield with a barely visible almost-empty state as more opacity when charged and increasing transparency when depleted.
- This is a visual change only: keep the existing 20 maximum shield, 0.25/s recharge, shield-first overflow, hull HP/enrage and damage rules. No extra effective durability or collision envelope introduced by the art.

## 2. Sweeper circular barrage escape gaps

**Owner clarification, 2026-12-30:** Keep Sweeper's existing central launch position. The problem is that the safe openings almost always cross the rail near the middle, not that the boss fires from the middle. This explicitly supersedes the original R4 suggestion of varying the emitter.

- Preserve the current physical alignment to `CENTER` in `boss.ts`, charging and firing each circular barrage from the actual central emitter. Do not introduce alternate launch positions.
- Change gap/rail-crossing selection in `hazards.ts` so that meaningful openings can land across the playable rail, including left and right sections as well as the middle. Use seeded variation in both the first and successive ring openings, with actual rotating geometry, legal player center bounds, active traps and reachable paths accounted for. Avoid a systematic central bias or habitual near-center fallback. Do not force opposite-edge crossings between rings that the player physically cannot reach, and do not reveal the safe spots.

- Preserve the R3 expansion velocities 11 / 12.5 px/tick, rotating/curved opening, two then three rings, actual ring width/damage and rapid spacing unless a narrow documented geometry adjustment is needed for honest reachable paths. Ensure successive gaps can be reached from a reasonably prepared position with realistic movement/boost; never require an arbitrary full-width dead sprint between consecutive rings. No player-HP/performance-adaptive safety and no rail projection or marked safe position. Real attacks may cost health after a mistake, but not a geometrically impossible pattern.
- Continue suppressing new conventional pulses, sweeps, trap shots and escort orders during alignment/barrage, with existing hazards and Drainers active. Keep R3's no-target-hint trap behavior unchanged.

## 3. Armed runner visual redesign

The owner strongly dislikes the current shooting enemy. Make the existing armed runner (`armed` family, sometimes called shooting rusher) visually resemble the already-approved rusher chassis/silhouette, **with a clear physical cannon mounted to it**. Use the same coherent vehicle family, convincing animated propulsion, front-facing cannon with muzzle/recoil and visibly correct projectile origin. Retain its distinct armed silhouette while keeping breacher/rusher identity. Do not make it an unrelated tank or featureless rectangle. Carry the art into all future levels using this family, including armor variants.

This is visual only: preserve the armed runner's existing advancing movement, ordinary forward firing, damage, cadence, base durability and spawn weighting. Do not add sprinter acceleration or turret tracking merely because its appearance now resembles a rusher.

## 4. Sweeper hull

Increase maximum and starting hull from **100 to 120**. Enrage thresholds remain 70% / 30% of hull (now 84 and 36 HP). Preserve damage rates, sweep opening/cadence, ring/trap and three-hit Drainer escort rules, score/rewards and existing difficulty scaling. This gives the strengthened mechanics more encounter time; no additional blanket damage increase or attack redesign during R4.

## 5. Review gate

Keep this pass quick. Use focused geometry/visual/lifecycle checks and build; no broad bot sweeps or forced pilot wins. Verify visible shield charge states, a fixed central emitter and varied noncentral openings on several seeded barrages in both logical fields, believable cannon placement/shot origin, 120 HP and both percentage enrages. Retain mobile readability and all other approved I–III systems. Document any implementation-side deviations in the same GitHub update, link review notes from the handoff, update live README/decision log, rebuild shipped playable HTML and use a new rules ID for the gameplay change.

After this pass, owner intends to proceed with Level IV design. Further broad I–III rebalancing is deferred unless human play identifies a concrete issue. Do not assume automated losses alone call for another tuning loop.
