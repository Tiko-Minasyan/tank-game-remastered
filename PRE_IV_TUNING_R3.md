# Pre-IV tuning R3 — Twin Coils and Sweeper

Owner feedback, 2026-12-29 (Yerevan). Baseline: [Foundry R2 / pre-iv-1](remaster/PRE_IV_REVIEW.md), implementing [PRE_IV_REFINEMENTS.md](PRE_IV_REFINEMENTS.md). Twin Coils should be easier; Sweeper is still far too weak in actual owner play. The owner also requests a small armor and healing increase and a better slow-trap attack presentation. Level IV is still a provisional prototype and is not ready for authored rework. This is the **R3 handoff**, taking precedence over conflicting older trial values. Exact numerical tuning choices below are proposed starting values implementing the owner's direction, not independently human-tested balance claims.

**Implemented on main, 2026-12-29.** [Foundry R3 review and exact implementation choices](remaster/PRE_IV_R3_REVIEW.md) records the ±76 px break, curvature adjustment for Compact, shot lifecycle, capacitor staging, ammo counts and verification limits. Await owner play before further tuning or Level IV.

## 1. Twin Coils

- Set maximum **hull = 60, shield = 20** (previously 85+15). Start with full shield; keep existing slow shield regeneration 0.25/s, shield-first damage with overflow, visible energy envelope and physical salvage. Enrage remains at 30% of hull, hence 18 HP. This deliberately reduces total initial effective durability from 100 to 80 while making its shield more substantial.
- Preserve eight bolts, magnetic pull, damage-to-fuel shock, enrage and existing escort behavior, boss rewards and the overall attack cadence. Do not compensate for less hull with more attacks or regeneration in this pass.

## 2. Sweeper — sharpen the skill check

### Sweep crossing

- The previous omission radius is 144 px (288 px emitter break before strip width), much too generous relative to the 80 px player body. Shrink the physical break substantially: first trial **72–78 px omission radius on either side** of the break center (144–156 px total emitter interruption, approximately 108–120 px geometric opening after 36 px strip width). The intended usable opening is only modestly wider than the player's full body, not the old broad corridor. Do not make the actual opening exactly 80 px with zero timing or positioning clearance.
- Sweep speeds remain 300/360/420 px/s by phase before preset scaling; preserve the stronger repeating contact damage (9 HP per 3 ticks) and real traveling strips. No projected marker or safe-position help. The actual interruption and visible trailing energy must truthfully convey when a crossing is possible.
- Check real rail contact timing after shrinking the gap, including the delay for old laser strips to clear. The player should have to anticipate and move, often boost; do not allow a nominal gap that is physically never traversable in an otherwise clean state. Trial the sharper opening first before further increasing sweep speed.

### Circular waves

- Current ring expansion is 6 / 6.6 px/tick and rotation spans only about 0.30–0.58 radians from emission to nominal landing. They are too slow and easy to predict. Make the rings **expand and visibly rotate more violently**, requiring the player to extrapolate the moving opening rather than simply follow a largely stationary gap.
- Suggested initial expansion: **11 / 12.5 px/tick** (660 / 750 px/s at 60 Hz) in first / second enrage, before preset speed scaling. Owner requested this stronger trial before implementation, superseding the earlier 8.5 / 9.5 proposal. Retain rotation excursion ~0.8–1.2 radians over the now-shorter expansion (so actual angular motion also speeds up), with varied seeded direction and smooth angular velocity/curvature. Keep movement legible and shaped by a real trajectory; don't jerk to a new randomly chosen location halfway through a ring. Ensure the actual hit geometry supports the chosen angle range; if a gap rotates beyond the lower semicircle the current tangent-based collision cannot be blindly reused.
- Trial tighter emission spacing (e.g. 90 / 80 reference ticks versus 105 / 96), only if successive actual rail crossings still permit a meaningful path. Preserve two/three rings and existing gap angular width initially; make them challenging via real motion, not invisible geometry or a projected safe marker. A player may need to calculate and spend boost. Do not guarantee a clean exit after mistakes or while trapped, but avoid authored unavoidable lethal sequences from healthy, prepared starts.
- Preserve 8 HP per 3 contact ticks, 70%/30% phase thresholds, normal 6 HP/6 tick pulse damage, and no new conventional boss attacks or traps during an active barrage. Existing escorts remain dangerous. Do not increase Sweeper's 100 hull simply to make the fight longer.

### Drainer reinforcements

- Increase Sweeper's reinforcement frequency substantially. Current base delays 400 / 370 / 340 ticks; first trial **270 / 235 / 200 reference ticks** in the three phases, with the existing difficulty density multiplier. Keep the current arrival/order rules, maximum three active escort units as the initial authored boss cap, occasional final-phase paired arrivals, and no new orders during ring alignment/barrage. Do not add arbitrary ordinary-enemy caps elsewhere.
- Existing Drainer escorts require three hits (two fitted armor plates); retain that for the first faster-cadence trial. Owner is considering even more armor; **defer a fourth hit** until the more frequent reinforcements are played. Ordinary III Drainers remain two-hit. Their range-limited slowing and boost-recharge block stay nonstacking, no direct damage. Neglecting them should meaningfully compromise sweep/ring escapes.

### Slow-trap attack: charge, projectile, field

Replace the current pre-highlighted trap-area warning with a physically emitted attack.

1. A clearly visible emitter on Sweeper charges a trap shot (suggest ~36 reference ticks / 0.6 s; sound and visual energy on the boss itself). **No ground target marker, no hint about the eventual placement while charging.**
2. On release, lock a real ground location (based on player position and the existing placement rules that leave a usable crossing corridor) and fire a fast, visible energy projectile toward it from the actual emitter. Suggested travel speed ~36 logical px/tick; tune so it is fast but perceivable. No hidden homing or placement after release.
3. On impact create the actual electrical slowing field immediately, with appropriate impact/persistent energy visuals, no additional long warning. No extra direct hit damage is requested. Preserve the 284 px field width, 11 s lifetime, 35% movement while inside, clear true boundaries and one/two simultaneous trap limits initially.
- Count reserved/pending shots and live traps against the phase limit so charging cannot cause extra simultaneous traps. Do not start another trap shot during a sweep or circular barrage; ensure any pending shot resolves before a new barrage chooses geometry based on existing trap locations. Cancel unlaunched shots on boss defeat; preserve existing clear-time cleanup. Charge, projectile and field appearance must make the source obvious without showing a ground-target prediction. Use this as a well-defined shared hazard behavior only where approved; do not redesign Juggernaut yet.

## 3. Shared armor appearance, armor chance, and small healing increase

- **Drainer armor:** Like the earlier gunner correction, fit the plate(s) to the actual player-facing/front part of the Drainer chassis, not a side/back or an untransformed overlay. Ensure visible orientation stays coherent while it moves/follows the player. Ordinary and boss escort Drainers share the same fitted art; extra plates accurately reflect remaining hits.
- **Level II armor probability:** current code has separate values by stage, not one global constant (30% on II, 37% later, escalating separate rule in V). Increase the eligible **ordinary Level II roll to 35%** as the small first trial. Preserve level-debut eligibility (only earlier families can have tier 1 in II); retain unarmored Level II waves and plated boss escorts exactly as approved. Do not raise later levels' separate 37% or endless curve just because II changes. Recheck shell arithmetic without changing existing 65/70 reference ordinary intervals.
- **Small hull healing increase:** suggest base passive recovery **0.05 → 0.06 HP/s** and direct successful-hit recovery **0.20 → 0.22 HP/hit**, with existing preset multipliers. Apply equally across the entire campaign, not a level-by-level boost. This is deliberately small; 100 successful hits and 90 s of passive recovery yield only ~2.9 additional hull before multipliers. Preserve shield regen 1.5/s, 30%-max-hull boss victory repair, shield capacity progression, no on-hit shield repair and slow overall hull economy.

## 4. Boost resource economy — larger reserve, slower recharge

Owner requests a larger maximum fuel reserve and slower recovery to make boost planning, exhaustion and Drainer interference matter. First trial at fixed 60 Hz:

| Parameter | Previous | R3 trial |
|---|---:|---:|
| Maximum fuel | 155 | **200** |
| Unboosted recharge | 0.7/tick | **0.5/tick** |
| Moving boost consumption | 2/tick | unchanged |
| Normal / boosted travel speed | 360 / 720 px/s | unchanged |
| Continuous full-reserve boost | ~1.29 s | ~1.67 s |
| Empty-to-full unblocked recharge | ~3.69 s | ~6.67 s |

The new cap permits a longer emergency movement (roughly 1200 logical pixels of uninterrupted boosted travel) but not a full 1432 px rail traverse solely under boost. Frequent careless usage leaves it depleted longer. Drainers still block ordinary recharge while in range (nonstacking); larger capacity is not immunity. Preserve existing exhaustion/re-engagement, the Electromagnet's intentional damage-to-fuel shock (+3/tick) and pull fuel drain, and separately authored EM effects. Clamp all sources against one shared new capacity constant, including shock restoration, new-run/upgrade/level refill, HUD, practice, retry/respawn and later stages. Do not leave old 155-based UI or restoration limits. No boost before earning it. Check the slower recharge against rapid rings and traps so a prepared escape remains feasible. This is a provisional economy trial, not a new movement control or permanent upgrade.

## 5. Sweeper reward — revised salvage animation, unchanged mechanics

The owner wants to try the new salvage now. Keep the heavy explosive shell special, its values, cooldown, unlock and other rewards unchanged. Redesign the visual explanation of its acquisition in the existing short skippable transfer:

- Make an identifiable high-energy capacitor/power-conditioning assembly a physical part of Sweeper's laser weapon, visible during combat and on the wreck. Give it convincing connected power hardware (e.g. capacitor housing, cables and brackets) consistent with the industrial art, not arbitrary decorative cylinders.
- After the kill, show that exact matching assembly disconnecting from the wreck and being extracted/transported to the player. Show it installed into or connected to the heavy-shell cannon's charging breech or power unit. A brief electrical charge through the installed hardware can communicate that laser-energy technology has been repurposed to charge a high-power explosive shot. The vehicle retains a recognizable installed component/weapon visual after transfer; no part appears from nothing.
- Keep the heavy shell a high-damage explosive projectile, not a laser replacement. Preserve the physical transfer, control gating, skip/reward idempotence, actual firing behavior and mobile layout. Asset design and staging are delegated to the implementation/art chat. No extra gameplay weapon changes or reward replacement.

Do not begin authored Level IV/V work. The existing prototypes receive shared family/feedback/boost fixes only. Their approach/roster/Juggernaut design remains deferred.

## 6. Handoff and verification

Keep work small and use focused checks/build rather than bot sweeps or extended recordings. Owner play is the balance authority. Verify actual shield/enrage numbers, narrower sweep opening/collision, faster rotating real rings and reachable prepared crossing patterns, faster three-hit Drainer orders, real trap charge/projectile/activation with no target hint, armor orientation, small recovery/armor changes, the new fuel capacity and recharge across all paths, and physical weapon-component salvage/installation. No unintended changes to ordinary spawn frequencies, earlier bosses, recoil/loader, boost movement speeds, field size, difficulty presets, saved settings or score/retry semantics. Update the rule ID, shipped playable HTML and review notes.

**Two-chat consistency:** implementation-side deviations from the values above require a written note in the same GitHub update (what changed, why, exact value and pending owner review), linked from the current handoff and live README/decision log. Preserve earlier historical measurements labeled with their build. Return a playable version and wait for human testing before further escalation or IV.
