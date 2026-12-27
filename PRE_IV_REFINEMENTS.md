# Pre-IV refinements — Foundry playtest correction pass

Owner-approved, 2026-12-27 (Yerevan). Reference build: [Foundry / sweeper-b1](remaster/LEVEL_III_REVIEW.md). Owner playtesting found Nightmare's predecessor Classic too often impossible before reaching Boss II, especially broad simultaneous waves and armored Level II formations, while Boss III itself was trivial. Fix these problems before starting the authored Level IV approach/Juggernaut rework.

**Implemented in Foundry R2, 2026-12-27.** See [the implementation record](remaster/PRE_IV_REVIEW.md) for exact trial values, decisions left open here, screenshots and limitations. Owner playtest pending.

This document records the approved scope. It supersedes conflicting values in [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md), [LEVEL_III_DESIGN.md](LEVEL_III_DESIGN.md), [PLAYABILITY_PASS.md](PLAYABILITY_PASS.md) and older handoffs. Preserve approved shared mechanics, visual quality, 1512 × 672 default, fixed 60 Hz, settings, transitions and resource/retry semantics. Numeric proposals are trial values for human review, not guarantees of balance. Do not redesign Level IV or V in this pass; shared fixes must carry forward when their systems are reused.

## 1. Difficulty and formation fairness

- Rename the visible **Classic** preset to **Nightmare**. Easy, Normal, Hard and Nightmare. Keep the existing combat factors and default whole-run restart policy, and ensure stored Classic preferences/scores map coherently to the renamed mode (a stable internal identifier or migration is fine). The new gameplay rules need a new rules/score version as usual. Do not call it Impossible: the highest difficulty should be realistically masterable.
- Keep existing ordinary intervals initially (65 reference ticks on I–II, 70 on III) and current difficulty factors, reload rates, boost, hull and shield regeneration, armor progression for ordinary enemies, and appropriate per-level approach lengths. First address the wave problems and reassess Nightmare through owner play rather than another blanket density or difficulty change.
- Horizontal and pincer waves currently spawn wide formations of enemies with almost identical arrival/breach times. Their demand on lateral traversal plus ammunition plus ordinary concurrent threats is disproportionately higher than a compact triangle. Maintain varied wave shapes, gold wave markings and physical entrance, but stagger the **actual entry and breach times**, not just warning graphics.

| Formation | First trial |
|---|---|
| Triangle | Preserve current geometry and timing |
| Column | Preserve sequential geometry and timing |
| Large horizontal wall / mixed line | ~300–400 ms between neighboring units' entries, sequential left-to-right or right-to-left, randomized direction |
| Pincer | One wing leads the other by ~0.8–1.2 s; randomize leading wing. Stagger members within a wing if needed rather than making opposite-side rushers breach together |

- Staggering may use real sequential entrance timing or depth offsets that produce equivalent visible entry/arrival. Units must smoothly enter from above; no abrupt materialization in the battlefield. If slower broad-wave movement is necessary, tune that shape modestly. Rusher windup should not expire entirely before its delayed visible entry. Keep the shape recognizable, with attached markings and a single coherent localized group warning; do not announce each member as a separate wave. Preserve current shared width/position constraints, particularly all Level I formation members and neighboring ordinary spawns respecting the 480 px reach rule. A broad footprint should not force a teleport, stack units by clamping, or invalidate its legal center.
- **All Level II approach waves are unarmored (tier 0)**. Ordinary Level II enemies retain their approved armor chances. Level II's Boss II armored escorts remain armored, unaffected by the wave rule. From Level III onward armored waves are permitted according to allowed family tiers; the heavy shell unlocked after III helps against them in IV. Do not remove normal armor rules elsewhere.
- Brief initial breathing period: first ordinary enemy enters ~1–1.5 seconds after starting an approach, including entry from a level transfer, not on the first simulation tick. Maintain the overall approach duration as a starting reference. No need for an additional warning at start.
- Arithmetic/functional review: include all formation members/armor and ordinary overlap when checking available shells, and inspect actual breach times of staggered walls/pincers. Difficulty does not need to guarantee a flawless run, but avoid frequent impossible sequences even with accurate shooting. Don't solve by adaptive spawn algorithms or new population limits. Preserve simple, deterministic seeded scheduling and existing damage tradeoffs. Check that level-end cleanup doesn't delete delayed wave members arbitrarily or let them attack during the transition.

## 2. Pursuer appearance and collision

- The propulsion/boost modules must already be attached to the Pursuer during its entry animation, not appear abruptly at the end. Align entry, patrol and destruction rendering with the physical components later salvaged by the player. Preserve speed behavior and surge; artwork must visibly match it.
- Correct the boss's hitbox and projectile contact so shots visibly reach actual hull/cannon/physical parts before damaging them. The owner reports hits occurring in empty space below the model. Check renderer geometry vs. collision (including cannon and moving body) and use coherent hurtboxes rather than a generous rectangle with a large invisible extension. Preserve continuous/swept collision and avoid unintentionally reducing the visible hittable machine to an unfairly small target. Abstract health remains unchanged. Ensure contact effects occur at the visible impact location.

## 3. Electromagnet shield technology

Give Boss II a real, readable energy shield powered by its existing electromagnetic coils, so the visual salvage reward (player's regenerating shield) follows naturally from an ability the boss has demonstrated.

- Initial trial redistribute the existing 100 effective HP: **85 hull + 15 maximum shield**, starting charged. Shield absorbs damage before hull; excess carries into hull. A hit on shield produces distinct energy impact/weakening; its visible envelope/coils reflect remaining charge, collapse or fade at zero, and restore coherently as charge returns. A slow continuous regeneration trial (~0.25 HP/s, capped) is suggested; if it creates an unwanted difficulty increase lower/disable regeneration rather than add arbitrary invulnerability or another full bar. No full refill on every pull/discharge, no hidden extra armor. Boss II should not become substantially harder from this thematic change.
- Enrage at 30% of hull after redistribution; preserve existing attacks, homing bolts, magnetic pull, actual discharge bounds, shock-to-fuel conversion, escort cadence and reward. Shield must not invalidate normal shots or already approved counterplay. The visible intact/shattered shield is distinct from the boss's damaging electrical field.
- Salvage the actual coil/shield-generation hardware, and show its installation/activation on the player. Keep the current 60 max shield reward and existing 30%-of-max-hull boss-clear heal.

## 4. Sweeper — make the fight a substantial skill check

Owner finds the current encounter trivial. Keep 100 base hull, two enrage thresholds (70% / 30%), the existing attack identities, one then two persistent slow traps, and physical salvage/reward. Focus the difficulty increase on laser exposure, faster sweep, unpredictable real gap geometry and meaningful Drainer escorts rather than HP inflation.

### Damage and speed (reference trial at 60 Hz)

The owner asked for slightly more damage than the discussion's initial rework proposals. Use the following starting values; exact exposure depends on collision duration and relative motion.

| Attack | sweeper-b1 baseline | New trial |
|---|---|---|
| Conventional laser pulses | 2 HP per 6 contact ticks | **6 HP per 6 contact ticks** (100 ms) |
| Sweep | 50 HP once per continuous contact | **9 HP per 3 contact ticks** (50 ms; ~180 HP/s) |
| Sweep rail travel speed | 195 / 219 / 240 px/s | **300 / 360 / 420 px/s** (normal / first enrage / second enrage, before preset speed scaling) |
| Circular ring contact | 32 HP once per ring | **8 HP per 3 contact ticks** (50 ms; ~160 HP/s) |

- All laser damage should be periodic while **actually in contact**, not a single large amount or repeated every simulation tick at render-dependent frequency. Give immediate/early impact feedback, continue damage at the specified interval until separation; no arbitrary max of 50, single-hit immunity for a ring, or permanent contact flag. A player who remains in a sweep for ~0.3 s risks ~50 HP; lingering is substantially more dangerous. A brief clipped contact may deal less. Conventional lasers should make going under a firing boss a meaningful risk without one or two brief pulse contacts killing a healthy player outright.
- Use coherent per-hazard damage intervals: overlapping simultaneous slices of the same sweep are one beam/contact, not ten separate damage sources. Each actual independent ring/pulse can deal damage, but no duplicate damage due to geometry segmentation or render interpolation. Keep actual visible collision geometry, shield-first damage and re-entry behavior intuitive. Damage rates are trials, not proof of full-contact outcomes. Tune after owner's practice and campaign play.
- Check the faster sweep doesn't erase the real interruption/crossing window; update beam timing, visible strip lifetime and crossing duration/width as needed. It should feel rapid and demand anticipation, while skillful repositioning (even without full boost) remains feasible from reasonable starts. Preserve clear emitter windup and direction, no regular pulse spam during specials, and avoid artificial safety that hides an invalid real hitbox.

### Remove projected safe-position hints

- Remove the sweep's gold/green rail brackets and explicit safe-gap marker/announcement and the rings' projected mint notch/aiming guide showing the future safe location. Do not tell the player exactly where to stand or announce correctness through a separate crossing UI.
- Keep the **physical** attack readable: obvious emitted laser energy, actual break/open sector in the visible arc, clearly discernible direction and motion, natural charge/beam interruption/impact sounds. No invisible hazard or misleading gap that is safe only at the emitter while earlier segments still block the rail. The player should read the actual attack, not a rail hint.
- Circular waves remain real expanding rings emitted from the center of Sweeper (two then three successive rings in the enrages), with rotating/moving openings. Current gaps alternate small offsets of ±112/132 px near center, making the entire sequence predictable. Replace with **substantially varied seeded gap positions, rotation directions/speeds and trajectories**, including farther left/right positions. Do not predetermine left/right alternation or force the same offsets repeatedly. Select a reasonable range of physically usable openings and spacing; don't make random successive gaps require an impossible full-rail traverse. No adaptive safety based on current hull or skill, just a valid set of varied patterns. Check real horizontal rail intersections and player movement, body width, active existing traps and limited boost. Make the openings visibly traceable from the ring itself, without projection. Existing escorts/slow traps may demand preparation; intentional mistakes can cost damage.
- Preserve mutually exclusive attack windows. No regular boss lasers, fresh sweep, new trap placements or new escort orders during an active circular barrage. Existing launched attacks resolve naturally and previously deployed escorts/traps remain dangerous. Do not solve unpredictability by stacking every boss attack at once.
- Preserve larger persistent slow zones, meaningful physical source/true boundaries and one/two simultaneous limit; no additional trap damage or stack multiplication without a separate decision.

### Reinforcements

Replace Sweeper's ordinary gunner escorts with **double-armored Drainers**. Two visible armor plates in total, three standard hits to destroy (Drainer already has one baseline plate/two hits, add one extra plate for authored escorts). This is an explicit boss-escort exception: the ordinary Level III Drainer remains two-hit and the family debut/armor tier progression stays unchanged. Implement a coherent authored extra plate/ward rather than silently clamping the extra hit away or globally upgrading all Drainers.

- Drainers retain a visible range-limited, nonstacking slow/boost-regeneration block. No direct damage, no extra active fuel drain or global range. Their presence becomes dangerous when a player needs boost for a sweep or moving opening.
- Keep existing reinforcement timing as first reference, with faster/stronger pressure in first and second enrages as appropriate. Prefer cadence/occasional additional escorts over multiple new families simultaneously. Do not routinely pile up forced-death combinations. No new escort orders during the ring barrage, existing ones remain. Use natural physical entry without pretending a lone escort is a formation.
- Correct the Drainer's misplaced armor art and ensure extra visible plating follows chassis orientation and matches remaining hits. Ordinary and boss variants use the same fixed family art/behavior.

## 5. Shared enemy and feedback refinements

- Sniper must have visible animated wheels/tracks or a believable locomotion assembly when sliding/descending into its high firing band. Its 70 px/tick reference projectile speed and current aim behavior stay. Keep independently rotating long cannon and high position.
- Rocket launcher should create sustained area pressure and not simply resemble a second sniper. Shorten its 216-reference-tick (~3.6 s) fire interval to **120 reference ticks (~2 s)** initially, scaled by preset interval as usual. Preserve high firing band, quick first lock, visible physical tube origins, actual fast launched rockets, locked nontracking impact area, damage falloff and cancellation if killed before launch. Keep current launch warning/lead and damage/radius initially; fired rockets survive destruction normally.
- Shield hits must be obvious even when no hull damage occurs: restrained blue screen-edge flash/tint and local shield impact/ripple, including distant shield-absorbed base breaches. Red signifies hull damage; when a hit overflows shield into hull retain appropriate red hull feedback, without a misleading double screen obscuration. Keep fractional bars, shield capacity-dependent visuals and existing independent shield regeneration. Don't pulse the damage effect just because the shield is regenerating. Effects must be readable on mobile without blinding players during rapid laser damage.
- All changes to the same family/hazard/feedback systems carry forward into IV–V; their authored roster and boss mechanics remain deferred. Do not reintroduce obsolete render/movement branches by stage.

## 6. Implementation and review

Keep scope limited; owner requests fast work and minimal bot testing. Implement this pass in the original development chat. Use targeted functional checks/build and brief playable checks only where useful, not broad simulations, lengthy captures or tuning until an automated pilot wins. Check both old complaint cases: scarce ammunition on the highest difficulty and trivial Sweeper. Check shield feedback, true hurtbox, speed modules entering attached, practical staggered waves, no armored II formations, no artificial gap hints, randomness with valid actual gaps, repeat contact DPS and nonstacking Drainer escorts. Verify mobile and saved difficulty mapping. Record any changed trial values and limitations; don't claim balance based on automated runs.

Update affected build notes/rule ID, rebuild and commit the shipped portable HTML. Preserve original game and compatible practice mode. Present owner a playable build; wait for owner feedback before starting Level IV proper. Do not implement the authored Juggernaut redesign yet.
