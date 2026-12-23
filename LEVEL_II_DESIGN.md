# Level II — Electromagnet rework and campaign refinements

Owner review, 2026-12-23 (Yerevan). Level I / North Pass is approved in human play. This is the next focused implementation handoff, not a report of completed work. It refines [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md) and [LEVEL_I_DESIGN.md](LEVEL_I_DESIGN.md); the newer decisions here take precedence on conflicting points. Use [the North Pass review](remaster/LEVEL_I_REVIEW.md) as the established visual, simulation and feel benchmark.

**Scope:** polish Level II's approach, Electromagnet, reward and transition, plus the small Level I/global corrections below. Do not implement or redesign III–V in this pass. Their existing concepts remain; later reward capacity and recovery rules are settled now so the shared code has a coherent direction. Artwork and audio production belong to the implementation chat. Exact trial numbers are starting points and must be tuned after human play, not by optimizing bot wins.

## 1. Keep Level I; apply these targeted corrections

- The owner played North Pass and loved it. It is the quality benchmark. Preserve its current encounter, controls, pacing, continuous loader, hit feedback, viewport, wave entry, and general balance apart from the explicit changes below.
- The terrain has visible gaps on the sides that the player/boss/enemies can drive over as if flying. Extend traversable ground/bridge/track geometry to every legal vehicle position, including side margins. Do not shrink the approved movement/collision area to accommodate art.
- The Pursuer's 30% enrage should be more challenging. Make regular tracking/movement, firing and special cadence noticeably faster; keep the existing surge and upgraded escorts, no unrelated new attack. Initial normal-to-angry trial: ~25% higher movement speed, ~25% shorter shot interval, ~20% shorter special recovery. Values are relative to the same boss's normal phase, not an additional multiplier on top of the current enrage. Preserve dodge windows and readable physical cues; confirm in play.
- Retain the actual North Pass slow hull recovery rules across **all** levels: base 0.5 HP per successful hit, base passive 0.15 HP/s, current difficulty modifiers (Normal 1.15, etc.). Do not reduce them after shield unlock or increase them as later rewards. Retain fractional recovery feedback. These baseline rates may be tuned globally after owner playtesting, never stage by stage just because the player progressed.
- On every boss defeat restore **30% of maximum hull**, capped at maximum, once. At 200 max hull this is up to 60 HP. The current North Pass transition grants +30 HP; update it deliberately to the owner's clarified percent rule. Retain the existing score, ammo/fuel refill, skip equivalence and carryover semantics unless separately approved.

## 2. Campaign premise / physical progression

A mobile player weapon defends an established base/defensive position behind it. It fights along a horizontal defense line, not an advancing two-axis battlefield. This explains why a runner passing the player and breaching the rear line costs integrity even when it did not collide with the player vehicle. Retain one shared main HP/integrity pool rather than adding independent base HP and a new fail condition. Impacts on the player and successful breaches should visibly occur at their respective physical locations. Make the defended position legible without filling the combat area with decoration.

After each assault/boss, the defender salvages its technology, installs it, then travels/redeploys to the next defensive position. No continuous forward movement during combat. Keep the brief, skippable physical victory/upgrade/redeployment already working for North Pass; adapt the staging to the base premise where practical. Suggested progression: wreck destruction/quiet, salvage/install (hardware visually changes), short scrolling travel, new sector and restored controls. Do not teleport, reset the run, expose the player to leftover attacks during the transition, or apply rewards twice. Level II's approach starts only after arrival. No lore dump or mandatory long cutscene.

- Pursuer propulsion/feed hardware -> boost + faster loading.
- Electromagnetic coils/energy hardware -> shield.
- Sweeper heavy energy/weapon tech -> heavy explosive shell special and faster loader, expanded shield capacity.
- Juggernaut components -> final expanded shield/armor upgrade for bossless endless survival.
- Later-stage-specific art, animations, loading rates, etc. remain subject to their own review.

## 3. Level II approach and player

The mechanical identity is mobility management and prioritization of persistent ranged threats alongside classic interceptions.

| Rule | Initial reference |
|---|---|
| Approach | 90 seconds, no progressive ramp |
| Formation cadence | Existing 15-second base interval with difficulty modifiers |
| Standard magazine/recoil | Preserve North Pass 10 shells and 150 ms recoil |
| Continuous reload | Try 600 ms per shell (from 800 ms in I); compare previous 450 ms if necessary |
| Movement and boost | Preserve 360/720 logical px/s reference, fuel cap 155, moving boost consumes 2/tick, idle/unboosted recovery 0.7/tick at 60 Hz |
| Hull recovery | Identical rules to Level I |

- Keep simple constrained ordinary spawn sampling, somewhat wider maximum separation than Level I's 480 px because boost exists. Try ~650–700 logical px as a starting point, not the old 1050 px extreme. Keep infrequent hard/far situations possible. No health/performance-dependent adaptive scheduling, distance-dependent warning extension or consecutive-spawn enforcement. Ordinary play must not assume fuel is always full.
- Regulars and rushers retain Level I behavior, including earlier rush wind-up/launch rather than reverting to the slow alpha behavior. Mix in gunners and snipers from the start, without a progressive approach ramp.
- Level I families may have armor tier 0–1. Trial approximately 25–35% of eligible older enemies at tier 1, one extra normal hit. Show a visible armor plate/sturdy silhouette and break feedback (sound and effect) on the first hit; color alone is insufficient. Level II's new families normally start at tier 0, with boss escort variants as exceptions. Preserve the established later-stage armor-tier formula.
- Formation variety is delegated: retain recognizable triangles/walls/mixed entry, with occasional wider/opposing formations now boost is available. Physical entry from the top, not squares that materialize into units. Keep localized ordinary-wave cues; no need for separate warning on spawning ordinary escorts.
- **No artificial per-family concurrent limit** on gunners or snipers, and no special overlap cap for sniper aim/shot locks. Neglecting persistent enemies should allow them to accumulate and become dangerous. Use ordinary frequency, rarity, timings, damage and geography to make this fair; do not endlessly emit from a defeated enemy or engineer frequent unavoidable death from ordinary spawns. Evaluate priority mistakes through play, not by automatically removing threats or capping the active count.

### Gunner

Descend to an upper/middle firing band, patrol horizontally and periodically fire at the player, remaining an active threat until destroyed. Use recognizable cannon geometry, visible aim/muzzle feedback and actual projectile travel. Keep regular gunner pressure meaningfully moderate; tune patrol and firing cadence. Multiple ignored gunners should become a serious problem. Avoid adding another movement/status mechanic here.

### Sniper

- Rare persistent enemy positioned high near the top of the battlefield (only descends slightly into its firing band). A longer, mechanically readable cannon that rotates independently to track the player. Charge and aim are communicated on the weapon; no cartoon alert overlay.
- Track until shortly before firing; lock a real position and emit a very fast but visibly traveling shot with no homing after launch. Do not stop tracking so early that any normal movement always dodges. Slow the alpha shot sufficiently that a far-away player has actual time to dodge, especially using boost.
- Directly underneath/near the sniper, a shot should be nearly impossible to escape after release; at substantial horizontal separation, its longer travel time permits a well-timed dodge. The player can either approach/kill quickly, or create distance and evade rather than ignore proximity. Derive this from positioning, aim timing, projectile speed and actual collision, not a scripted unavoidable-hit conditional. Test both close and far scenarios with human reaction/boost timing. Tweak telegraph/damage if ordinary accumulation becomes too punishing; no arbitrary per-family hard cap.

## 4. Boss II — Electromagnet / Twin Coils

Preserve the original mechanically distinctive encounter. Start with the current patrol, eight partially homing electrical projectiles, armored strafing gunner escorts, magnetic pull then damaging field, and intentional damage-to-boost-fuel conversion. Preserve the inherited collision rules and timings as initial evidence, then tune this boss in isolation and after a genuine Level II approach.

- Replace the poor alpha silhouette with a substantial heavy electromagnetic machine, suggested hovering platform with prominent coil assemblies (final art/motion delegated). Horizontal movement must look physically intentional. Electrical bolts should have clear bright cores/trails, emerge from actual weapon/coil locations and steer smoothly instead of being random squares.
- Visibly communicate phases via energizing coils and subdued electrical build-up/hum. On pull, show coherent attraction effects (flow of particles toward the boss, magnetic arcs or similar, reaction at the player) that represent the actual direction/action. Readable with sound off.
- Discharge is distinct from pull. Show the actual damage field's boundaries and intensity, not a misleading plain rectangular overlay. Use electrical effects grounded on the affected lane, with a convincing discharge sound. Preserve the original field damaging hull and **restoring fuel**, clamped to tank capacity. The player can use boost to escape; do not remove this intentional interaction or make a hit automatically fatal. During replay/practice, explicitly verify the established shock armor-bypass exception rather than letting a later shield change the original stage-II fight.
- At 30% hull: modestly faster firing volleys and reduced special recovery, plus stronger escorts (e.g. better armor or cadence). Show the machinery's visible state change. No additional attack required at this stage. Keep normal attack, special, escort and audio effects distinguishable.
- Escorts physically enter from above. No separate escort warning is preferred; a subtle mechanical cue may be used if clarity requires it. Do not materialize them on the field. Use the existing campaign difficulty structure and preserve the natural risk of accumulated gunners.
- Environment candidate: industrial/power facility, grounded visual design, coherent terrain and atmospheric industrial music distinct from North Pass. Use convincing gunfire, mechanical motion, electrical hum/charge/discharge, impacts and explosions instead of arcade tones. Keep important audio cues audible in the mix. Exact assets and music delegated.

## 5. Shield from Boss II — shared progression contract

- Shield is a separate renewable pool; normal damage consumes shield first and any excess reaches hull, including breaches for the shared defense integrity. Do not make a nonzero fraction of shield negate a whole hit. Explicit historical special exceptions (e.g. Boss II discharge) remain documented/tested.
- After II maximum shield equals 30% of maximum hull; after III 60%; after IV 100%. At 200 max hull: 60, 120, 200. These planned capacity milestones replace earlier full-bar/recovery proposals. No repeated upgrades in endless.
- Regenerate at a low **constant absolute** rate continuously, even while under attack; no no-damage delay. Starting trial 1.5 HP/s in active simulation time across all stages after unlock. No increase simply because capacity increases. A completely depleted 60/120/200 shield would need ~40/80/133 s to fill unimpeded. Tune this rate with the owner after play; preserve pause rules. No shield recovery from successful shots.
- Hull recovery stays at the same slow rates as Level I. No additional hull recovery bonus for beating III or IV. The separate boss-clear 30%-of-max-hull heal still applies exactly once.
- Provisional reward charge policy: on first unlock grant the initial capacity charged; later upgrades add only the newly earned capacity to existing charge, capped, rather than granting unrelated instant full refills. Review this with the later bosses if necessary; do not add later-stage gameplay in this pass.
- HUD has distinct shield and hull indicators. Show shield charge visibly on the player/defense hardware itself: a restrained energy envelope/emitter glow and hit pulse; fuller shield reads as coherent/stronger, low shield visibly weakens or flickers on impacts, zero shield loses its protective effect and subsequent hits read as hull damage. Keep the effect proportional to current fraction (tier/capacity reflected by hardware and HUD), not constant full-brightness visual noise; keep incoming projectiles and the rail readable. Convey an intercepted base breach at the breach position too. No effect implying invulnerability or expanding the collision area.

## 6. Acceptance checks and handoff

- Regression: North Pass approved look/feel except the explicit fixes, both sides supported by terrain, perceptibly stronger 30% enrage, consistent recovery and 30%-of-max boss heal. Reward/transition replay and skip semantics unchanged.
- Naturally play I -> II, verify boost, continuous 600 ms trial loader, HUD, input, consistent recovery, and load/arrival resources. Isolated Stage II practice helps tune but cannot replace a campaign run.
- Check mixed waves, early rushers, occasional armor and break, gunner accumulation, both sniper strategies, true projectile motion, sound-off cues, and absence of projectiles/scheduled attacks from destroyed sources unless already launched. Confirm ordinary spawns aren't routinely unreachable.
- Check boss normal/enraged attack rhythms, smooth bolts, visible attraction and actual discharge bounds, fuel restoration/clamping + boost escape under pressure, escorts entering naturally, and legitimate clear into III. Try difficult overlaps; not all damage needs to be avoidable.
- Verify exact shield absorption/overflow, continuous regeneration at fixed simulation rates (including fractional charge), proportional shield visuals, unlock/clear heal once, pause/retry/skip/resource carry, and no unintended change in stage I/II hull recovery. Distinguish intended damage from unavoidable-death bugs.
- Update focused build/review notes, tests, shipped portable HTML and asset provenance after implementation; don't claim human difficulty from synthetic runs. Provide the owner a playable Normal campaign and practice path plus short recording as useful. Wait for owner playthrough before beginning Level III.
