# Pass B — Level III / Sweeper rework

Owner-approved design discussion, 2026-12-24 (Yerevan). **Implement only after Pass A ([PLAYABILITY_PASS.md](PLAYABILITY_PASS.md)) has been implemented and the owner has confirmed the I–II difficulty/feel.** This document supersedes the earlier provisional Level III portions of [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md). It records decisions, not completed code. Preserve North Pass and Twin Coils shared family/visual/controls/reward work and the expanded field, as tuned in Pass A. Do not start the authored Juggernaut / IV–V rework.

## 1. Approach identity and player balance

Level III is about battlefield control: the player now has a shield and boost, but must maintain mobility, aim, ammo and priorities under ranged pressure.

- 90-second approach with stable density/composition, the existing ~15 s reference wave cadence, physical entry and clear localized formation cues. No progressive within-level approach ramp, adaptive difficulty or artificial suppression of accumulated ordinary threats. Use the middle-ground I–II pass as a balance reference, not the failed doubled-density cadence. Derive the III spawn interval from ordinary/wave required shell counts, armor and loader throughput; don't lock the exact numerical interval until the foundation is tested.
- Preserve reviewed behavior of runners, early rushers, rotating conventional gunners, high long-cannon snipers and their newly tuned speed. Don't revert to alpha behaviors or renderers on later stages.
- Preserve original threshold formula: Level I families can have tier 0–2, Level II families tier 0–1, Level III families tier 0, weighted toward low armor. One tier = one additional hit (unless a deliberately different family mechanic is documented). Physically fitted visible plates with break feedback and coherent collision. Family baseline durability is separate from extra armor tier.
- Trial 500 ms continuous reload on entering III (current alpha provisional 450 ms; compare if needed), no further magazine/recoil/movement/boost changes. This accommodates armor and leaves a meaningful reload reward after III. Preserve existing difficulty mods. Use approximate maximum shell budget (10 + 90/0.5 = 190 with this trial) compared with realistically required hits/spawns/waves to avoid compulsory insolvency, not a dynamic shell-budget gate. Leave room for prioritization, missed shots and reserve ammo.
- Initial shield 60 (30% of 200 hull), fixed continuous absolute 1.5 HP/s shield recharge, slow globally consistent hull recovery from Pass A (initial 0.2/hit, 0.05/s before difficulty modifier), boss clear heal 30% maximum hull. Do not increase recovery as a stage reward. Tune via owner play rather than bot success.

## 2. Enemy families

Three new families in III: armed runner, rocket launcher, drainer. **Move shield bearer to Level IV**; keep its distinct periodic self-shield behavior as a future decision, not an early III spawn. Then IV gains three new families (shield bearer, splitter, support drone), coherent with the Juggernaut's protective systems. No premature shield bearer/drone/splitter appearing in III through old shared formation tables. Their debut-based armor tiers and allowed wave compositions must follow their revised introduction stages (shield bearer tier 0 in IV, 0–1 in V).

### Armed runner

Larger descending runner, with a conventional forward-facing cannon firing while it advances toward the defended line. Keep its ordinary downward shots physically dodgeable rather than adding close-range independently aimed shots. Slightly rarer than previously proposed; preserve distinction from the rushing breacher and the persistent strafing gunner. Show actual shooting from the cannon and meaningful muzzle/recoil, and damage at real collision.

### Rocket launcher

- Make it more common than the armed runner in III's ordinary mix, compared with the original proposal. Persistent ranged platform.
- Stops near the upper edge, similar to sniper, rather than descending to the old y ≈168 firing band. Begin targeting/charging soon after reaching it so it has a meaningful opportunity to launch before a player kills it. Killing before launch remains a valid reward, not a reason to fire after death.
- Match actual projectile visuals to the enemy design. Rockets visibly launch from the mounted weapon rack/tubes (e.g. alternate existing ports on successive shots), not from empty space at the center. Show recoil/launch smoke and clear travel to the impact location. Do not use mounted decorative missiles inconsistent with the firing system; physical aim or visible launch origin must agree with simulation.
- Telegraph a fixed ground/defense-lane target area, then fire a very fast but visible rocket at that locked location. Actual damage radius equals the marker; damage falls off with distance from center, so partial escape meaningfully reduces damage, and outside the stated impact area is safe. Use restrained physical ground marker, e.g. ring/center and brief charging cue instead of cartoon warning panels. The marker must be readable even when several threats overlap.
- Destroying the source cancels a pending unlaunched shot/marker. Already-launched rockets continue and can hit normally. Reuse the existing experimental rocket system after correcting these issues; verify actual launch provenance and timing, rather than spawning attacks from dead enemies. Prepare it to be reused by Juggernaut rocket modules eventually; do not implement those modules now.

### Drainer

- Persistent upper/mid-band enemy slowly pursuing player horizontally. Give visible **one baseline armor plate / two total normal hits** at its introduction (family-specific base durability, separate from extra armor tier). It should survive long enough to matter and look distinct from ordinary one-hit units. Future armor tiers add on top.
- A coherent visible EM beam connects only when within range. First trial: ~15% movement slow plus blocked boost regeneration. No direct damage or active fuel depletion initially; those are potential stronger variants, not required in III. Player can escape by moving far enough or destroying the enemy. Range/slow choices are playtest values.
- Strictly nonstacking: one or more in-range sources apply at most one effect (strongest if future variants differ), not an additive slow/drain. Removing one source doesn't remove the effect while another is active; neutralize when no valid link remains. Avoid indefinite whole-map reach and arbitrary delays; make active/inactive state readable. Preserve Boss II's separate shock-to-fuel mechanic.

### Mix and wave composition

Earlier illustrative weighting with shield bearer included is superseded. Initial proposal for a later trial: 30% runner, 12% rusher, 15% gunner, 12% sniper, 9% armed runner, 15% rocket launcher, 7% drainer. This is a starting point only: keep older families dominant, snipers frequent enough, armed runner less common than launcher; tune ordinary cadence and ammo budget after Pass A. No arbitrary gunner/sniper cap; neglected persistent threats can accumulate. Drainer effects are nonstacking even if multiple sources are alive.

Keep real multi-unit triangles, walls, mixed formations/pincers, and introduce armored columns (sequential hits, physical ammo demand) and formation complements such as armed runners with a high-band launcher or drainer if balanced. Minimum three units in announced waves, initial 4–6 size as in II, variable mix/spacing. No shield bearer or Level IV family in ordinary pool, waves or escorts. Larger armor tiers rare. Spawn from beyond the upper edge, readable localized cues, no in-battle teleport.

## 3. Sweeper / Boss III — design principle

Distinctive high-energy sweeping weapon machine. The fight controls safe horizontal positioning, not random-shaped hitboxes or inflated hit points. The owner rejects the alpha's very slow movement/sweep, rectangular shots and unconvincing malformed arcs. Art and mechanics must match, with real emitted beam geometry and a consistent one-dimensional traversable escape route. Normal patrol should move convincingly at a useful speed; avoid long inactive transits. Preserve base collision honesty and existing difficulty structure.

### Regular attack — conventional laser pulses

Replace the oversized rectangular pulse blocks with convincing luminous laser pulses/short beam segments emitted from the actual cannon. Touching the active energy deals frequent small damage increments rather than a single large fixed projectile hit; e.g. ~2 HP per 100 ms of genuine overlap as a **trial** (tune actual contact time, cadence and total damage). Keep fixed-step collision independent of render rate; projectiles/beam visibly move or sweep as designed. Distinct charge/flash/sound. Avoid chunky rectangles, excessive warnings and broad invisible hitboxes. Ordinary attacks can coexist with escorts during normal patrol.

### Sweep special — faster real beam

Retain the moving sweep with an actual crossing opportunity (brief beam interruption / safe opening as originally intended). A coherent laser cannon sweeps across the lane; visually show charge, rotation/movement, the true hazard and escape/gap. Beam collision and gap must match what actually reaches the player's rail, including travel/decay timing if the effect persists. No arbitrary pause at the emitter while old energy still blocks the purported escape.

Trial sweep speed **180–240 logical px/s** initially, substantially faster than the alpha's 60 px/s, with increased speed/reduced recovery in enrage where human testing supports it. Minimize long inactive movement toward an edge. Provide an achievable crossing opportunity with lateral movement/boost and meaningful anticipation, not unavoidable death behind the beam. Normal firing is suspended during the sweep itself.

### Persistent slow traps

At 70% enrage up to one simultaneous trap, at 30% up to two. Make the affected ground area approximately 50% wider than alpha as an initial trial (clear boundaries; validate against the wider field). Use a visually identifiable laser/energy source and lingering energized ground, not an unexplained rectangular fill. While occupying it, player speed is substantially reduced; poor positioning can make other incoming damage unavoidable. Existing initial 70–80% slow concept is provisional; tune severity/duration, boost escape and trap placement to avoid forced lethal combinations. When outside, recover mobility; no accidental additive effect from two overlapping zones unless separately approved. Show which surfaces are active, source, hit geometry and eventual dissipation.

### Circular energy-wave barrage — signature enrage attack

- Real expanding circular rings/arced energy waves originate from the boss's center/visible emitter (boss may hold position during barrage for clarity). The ring should look circular in world geometry, not a malformed decorative curve or a disconnected horizontal zone. The actual damaging arc must match the visible ring, including thickness and the break in it.
- Each ring contains a conspicuous open angular sector/gap that moves/rotates as the ring expands. First enrage: trial two successive rings; second enrage: trial three (staggered emission, distinct gap movement). Player must anticipate and move toward usable gaps/positions before energy crosses the defense rail.
- The player can move **only horizontally**; check actual ring/rail intersections over time and the motion limits including boost/slow states. The open sector must actually create opportunities on the rail. Do not make a pretty rotating gap that never intersects the reachable lane, or make the gap travel faster than any viable escape over several rings. Tune ring speed, spacing, rotation and gap width in a focused physical check and then actual play. Some mistakes may cost damage, not unavoidable death; do not script safety based on player HP.
- Suspend regular boss attacks for the entire barrage (not only its firing frame); don't start a new sweep or conventional laser volleys while rings are active. Schedule so pre-existing boss fire has time to resolve without arbitrarily erasing a launched shot. Ordinary escorts/previously placed traps may remain meaningful, but avoid spawning a new trap/other major attack precisely during the signature barrage if it destroys all valid escape routes. No simultaneous indiscriminate spam. Resume regular patrol/attacks clearly after the last wave resolves.
- Physical visual/charging/audio cues rather than noisy warning overlays. Render the actual moving gap and real energy at the rail; no mismatch between player hit and artwork.

### Phase plan

| Hull phase | Boss mechanics | Escorts |
|---|---|---|
| 100–70% | Regular laser pulses + faster base sweep | Baseline |
| 70–30% | First enrage; 2-ring barrage, one simultaneous slowing trap, more aggressive base attacks | Upgraded armor/pressure |
| 30–0% | Second enrage; 3-ring barrage, up to two traps, faster/more frequent special cycles or alternating sweep returns where playable | Further upgraded escorts |

Enrages trigger once at downward threshold crossings, visibly/audibly. Upgrade escorts at each, via armor/type/count/cadence choices without all axes multiplying at once; no IV family. Keep gunner escorts familiar and improve composition only if useful. Phase attacks have coherent mutually exclusive windows and clear recovery; don't let multiple queued specials coexist accidentally. Preserve destroyed-source rule and clear-time cleanup.

## 4. Reward / transition after III

Salvage identifiable heavy energy/weapon technology from the Sweeper itself; visibly install heavy explosive special and loader hardware. The already approved special is user-activated, slow-moving, high-damage and explosive with distance falloff, independently long cooldown, not piercing or a normal-magazine drain. Preserve prior trial concept (~6–8 normal hits at center, ~150–180 px radius, ~20–25 s cooldown), tune in the IV context; one explosion may hit distinct targets/components but not duplicate damage to one entity. Keep a readable special readiness cue and mobile access eventually.

- Earn shield capacity 60% of maximum hull (120 at 200) rather than higher recovery; add newly earned capacity charged to existing charge, no unconditional shield full refill. Hull still receives 30%-of-max clear repair exactly once and slow recovery thereafter.
- Faster standard reload after III remains a reward; final exact interval belongs to IV's balance review (e.g. ~400 ms from a 500 ms III trial, compare existing faster alpha). Do not pre-commit IV tuning.
- Use the Pass A physical salvage/installation and quick motion-blurred redeployment between distinct bases, short/skippable, no attacks during transfer; record clean reward/carry/score/retry state. Do not redesign the final boss as part of this pass.

## 5. Acceptance / scope

- Owner-approved Pass A build first. Verify naturally reaching III from I–II with carried resources as well as a convenient III approach/boss practice entry. Test ammunition budget, actual wave/spawn armor/rarity and no prematurely introduced families.
- Verify rocket mount alignment, locked area damage falloff and source-death cancellation, meaningful two-hit ranged drainer/nonstack/out-of-range behavior, inherited sniper/gunner/armor/runner mechanics, all attack visuals match collision, sweep and multiple circular rings yield usable paths on the real widened rail, phases/trap caps/escort upgrades/cleanup, reward and transition.
- Use small focused checks/build and short human-facing playable review; no large seed sweeps or bot-policy optimization. Report numerical trials and limitations. Preserve fixed simulation and mobile input, update shipped HTML/review notes/score rule version and commit. Await owner playthrough before Level IV work.
