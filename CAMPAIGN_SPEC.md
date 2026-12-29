# Campaign implementation specification

**Owner-approved design, 2026-12-22 (Yerevan).** This is the current creative source of truth for the remaster. It consolidates the separate design discussion and supersedes earlier gameplay proposals where they conflict. The original 2022 game remains preserved unchanged; measured legacy behavior is documented in [GAME_DESIGN.md](GAME_DESIGN.md), [BALANCING_ANALYSIS.md](BALANCING_ANALYSIS.md), and [BOSSES.md](BOSSES.md). Only the first two original levels were finished. These are implementation requirements, not claims that the remaster is already implemented.

**[Foundry R5](remaster/PRE_IV_R5_REVIEW.md) · 2026-12-30.** The owner requested a Sweeper follow-up after R4. The new review records the current behavior and trial values pending play. Level IV remains on hold.

**[Foundry R4](remaster/PRE_IV_R4_REVIEW.md) implemented 2026-12-30.** The [final polish handoff](PRE_IV_FINAL_POLISH.md) changes Twin Coils’ shield appearance, Sweeper’s ring crossings and hull, and the armed runner’s appearance. All other R3 rules stand. Proceed to Level IV design discussion. Authored IV–V work awaits an agreed handoff.

**Prior owner review, R3:** [PRE_IV_TUNING_R3.md](PRE_IV_TUNING_R3.md) is implemented in [Foundry R3](remaster/PRE_IV_R3_REVIEW.md) following the owner's play of [Foundry R2 / pre-iv-1](remaster/PRE_IV_REVIEW.md). Twin Coils drops to 60 hull + 20 shield; Sweeper has a narrower real sweep opening, faster rotating/expanding rings, more frequent Drainer escorts and a charged, visibly launched slow-trap projectile without a target hint. R3 fits armor to the Drainer rotor, increases eligible ordinary II armor to 35%, slightly increases uniform hull recovery, trials 200 fuel with 0.5/tick recharge, and moves Sweeper's laser capacitors onto the heavy-shell cannon. Defer further escort armor, mechanical reward changes and authored IV–V changes until review. [PRE_IV_REFINEMENTS.md](PRE_IV_REFINEMENTS.md), [LEVEL_III_DESIGN.md](LEVEL_III_DESIGN.md), [PLAYABILITY_PASS.md](PLAYABILITY_PASS.md) and older handoffs still govern unchanged rules. Implementation deviations must be recorded for both chats.

**Status language:** Requirements below are settled concepts; a "first test" or "provisional" value is a starting point, not a balance commitment. The owner granted discretion over detailed design and vetoes to protect playability. Do not reopen the four boss concepts, order, or basic reward progression based on old research notes. Revisit only with actual playtest evidence and record any changes in [OPEN_DECISIONS.md](OPEN_DECISIONS.md).

## 1. Core game and progression

- The player defends a stationary base/defensive position behind the battle line; one shared hull/integrity pool represents the defense. After each boss salvage technology and visibly redeploy to the next position. Keep horizontal-only player movement along the bottom defense line, upward shooting, interception of enemies threatening the whole line, finite shell magazine, per-shell reload and tactical choices about when to shoot, reposition, spend boost or absorb damage. This is *not* a generic bullet hell. Enemy breaches and overlaps should matter even when the player is attacking a boss.
- Preserve strong challenge, timing anticipation, learned attack patterns, accurate play rewarding recovery, and the intentionally helpful conversion of shock damage into boost fuel in Boss II. Maintain clear, truthful damage boundaries and audiovisual cues. A recoverable unavoidable hit can be an intentional tradeoff; avoid forced death from ordinary campaign random overlaps. Shield becomes a renewable resource to strategically spend.
- Four complete approaches and boss fights in fixed order. On defeating IV, mark campaign success, award the final survival upgrade, then advance explicitly into bossless Level V endless survival (not the legacy undefined stage-five bug). Further authored bosses, rewards, campaigns and other modes are deferred until the four-boss game is actually playable and enjoyable.
- Current field approved after comparison: 1512 x 672 logical world at fixed 60 Hz simulation (previous 1350 x 600 baseline retained only for comparison), 200 starting HP, zero shield, ten-shell magazine, 800 ms continuous per-shell reload (approved North Pass reference) and original recoil/breach rules, subject to tuning; use the same slow hull recovery rules throughout the campaign (R3 trial base 0.22 HP/hit and 0.06 HP/s passive, current difficulty modifiers). On boss defeat restore 30% of maximum hull once, capped. Preserve legacy separately. Fix projectile-slot reuse, fuel under/overflow, clock dependence, boss-transition/death defects, and runtime lifecycle bugs; don't reproduce bugs as Classic mechanics.

| Reached by defeating | Player capability | Starting balance proposal |
|---|---|---|
| None | Basic cannon, movement, health recovery | 10 shells, 800 ms continuous reload, 200 HP |
| I | Boost and faster reloading | 600 ms continuous reload; R3 boost trial: 200 fuel capacity, 0.5/tick unboosted recharge, 2/tick moving boost cost and unchanged movement speeds |
| II | Regenerating armor/shield | 30% max hull capacity (60 at 200 HP); shield-first overflow to hull, 1.5 HP/s continuous fixed-rate initial trial; shock exception below |
| III | Explosive heavy shell special, faster reload, expanded shield | 60% max hull shield capacity; tune reload in Level III review. Unchanged hull and absolute shield recovery rates |
| IV | Final survival armor upgrade | 100% max hull shield capacity; unchanged hull and absolute shield recovery rates. No repeated permanent upgrades during endless survival; tune to prolong, not trivialize, escalating pressure. |

Terminology: shield and armor mean the player's regenerating protective pool, while enemy armor tiers denote extra hits to kill, except temporary shields which form a separate protection layer. Shield regenerates continuously without a no-damage delay, with a fixed absolute rate rather than a percentage of capacity; do not scale either hull or shield recovery with level progression. Give distinct HUD and charge-dependent world effects. Exact trial rates remain tunable by human play. Weapon and shield upgrades are in-run, not persistent stat grinding.

### Player explosive heavy shell

- A distinct player-activated special unlocked after Boss III, independently charged/reloaded, not consuming the standard magazine. Slow projectile, long cooldown, substantial single-target damage and area damage with distance falloff. Valuable against bosses, fortress components, and dense armored formations; choose when to spend it rather than making every wave free.
- Initial test only: equivalent to 6–8 normal hits at center, 150–180 logical px radius, 20–25 s cooldown, about 60% normal bullet speed; calibrate against boss HP, enemy density and actual play. Ensure one impact does not damage the same entity multiple times accidentally. A single explosion may affect distinct adjacent fortress modules.
- Telegraph readiness/cooldown on HUD; choose keyboard/touch binding later. Overdrive (temporary firing/reload acceleration) is a good potential *future* upgrade, not necessary for these four bosses. Piercing shells are **not** the chosen reward: too effective at trivializing waves and weak usefulness against bosses.

## 2. Enemies, armor and formations

### Enemy families and first implementation placement

Preserve the original families; plan the full set of new behaviors, phasing them in with explanations and playtests rather than flooding Level I. Introduction levels in this table are initial content defaults and may be tuned. Original "bombers" in waves are the legacy rushing/breaching units (called runners in the research), distinct from a new ranged area-bomber/rocket-launcher behavior.

| First level | Family | Tactical behavior / first movement policy |
|---|---|---|
| I | Legacy bomber/runner | Descends toward defense line, intercept before breach; classic base one-hit unit |
| I | Sprinter | Descends slowly first, clearly winds up then accelerates toward the line |
| II | Strafing gunner | Descends to firing band, then patrols side to side and fires; armor variants |
| II | Sniper | Near top edge; long independently rotating cannon, late aim lock and fast visible nonhoming shot. At long distance boost dodge is possible; close range favors killing first |
| III | Armed runner | Rusher chassis with a fixed forward cannon. Descends while shooting at its usual steady speed. |
| III | Area bomber / rocket launcher | High firing band near top; shoots from visible mounted tubes at pre-marked locked rail areas; more common than armed runners |
| III | Drainer | Two base hits (one baseline plate), range-limited nonstacking EM slowdown + boost recovery block, follows player in bounded engagement band |
| IV | Shield bearer | Periodically front-protected/invulnerable; cue vulnerability windows, not permanent invulnerability |
| IV | Splitter | On destruction splits into two smaller, interceptable runners; controlled spawn positions/timing |
| IV | Support drone | Protects/heavily assists nearby enemies; follows a local squad rather than chasing player across the entire rail, never creates mutual indefinite invulnerability |

Enemy movement is delegated: implement data-driven family-specific descent, patrol, follow/track or fixed behavior as appropriate; not every enemy should home on the player. Use original motion as a baseline for existing types. Armored versions of earlier families remain relevant rather than being replaced.

**Armor rule:** in Level L, a family introduced in level F (F <= L) may have armor tier 0 through L−F inclusive. Each additional tier initially adds one required normal hit (family-specific base durability may differ; historical variants are baseline, not double-counted). Weighted toward low tiers; max tiers uncommon. Armor appearance must show meaningful tiers at a glance. Use the same rule in campaign and the Level V pool, for waves as well as ordinary spawns, while allowing authored encounters and enrage upgrades to select specific permitted tiers.

| Family's debut | L1 | L2 | L3 | L4 | L5 (endless) |
|---|---|---|---|---|---|
| L1 | 0 | 0–1 | 0–2 | 0–3 | 0–4 |
| L2 | — | 0 | 0–1 | 0–2 | 0–3 |
| L3 | — | — | 0 | 0–1 | 0–2 |
| L4 | — | — | — | 0 | 0–1 |

### Sniper

Mark the player, then wind up and fire a very fast shot aimed at the marked/locked position. **It may be intentionally unavoidable from close range.** A long-distance sufficiently early boosted dodge can sometimes avoid it; otherwise kill the sniper before the shot, accept the clearly signaled hit, or spend shield. First test: track during the mark/windup, lock just before release with a clear lock cue; do not make the mark a stationary target for the entire delay if that makes every dodge trivial. Tune distances, aim lock, delay, damage and flight speed. Do not impose a per-family active cap or sniper lock overlap cap in Level II; neglecting persistent threats has consequences. Tune rarity and actual aim/flight timing to avoid routine forced death. Do not silently turn the sniper into a standard easily dodged projectile.

### Drainer

- EM ray slightly slows and prevents boost recovery (basic first test); stronger variants may actively drain fuel or have longer uptime. Beam is range-limited: if player moves sufficiently far away the effect ends, no global influence. Show an actual connecting ray and unmistakable active effect.
- **Nonstacking:** one or two (or more) in-range active Drainers have the same effect as one; use one aggregate status rather than summing slow/drain/regen-block effects. With differing variant strength, apply at most the strongest single effect, not additive effects. Removing one source does not clear the aggregate while another valid source remains. If all are out of range/destroyed, neutralize the status immediately (unless an explicitly short, visible recovery is tuned).
- Do not confuse this with Boss II's intentional damaging field which **restores** boost fuel, or the Juggernaut's temporary global EM module. Avoid compounding multiple slow/drain statuses into forced campaign death.

### Rocket attacks

Universal reusable attack system: telegraph a ground/rail target area, lock it, then a very fast visible projectile arrives and explodes at that **pre-shown** location. Actual impact zone equals the marked zone. Damage falls toward the outside based on distance to impact (full near center, partially mitigated nearer the edge, zero outside); do not punish escaping with hidden extra radius. A partial dodge is useful even when a full escape isn't possible. Use impact timing, lock cue and concentric warning boundaries to communicate relative risk. Can author single targeted shots, sequential barrages, carpet patterns and staggered delays. Apply to enemy area bombers and Juggernaut rocket modules; reuse simulation, not bespoke collision logic. Initial damage/radius/delay are playtest values.

### Formations

Prior waves contained only original bombers in triangles; evolve into authored, telegraphed geometric and tactical squads, mixed species according to family introduction and armor tiers. Keep original triangles (small armored or growing larger as levels progress); don't just increase size every time. A triangle can share a firing column, which preserves the original ammunition/movement tradeoff.

| Shape | Examples |
|---|---|
| Triangle | Legacy bombers; large soft units or compact armored units |
| Wall | Runners/sprinters spread across the rail |
| Column | Heavily armored sequential units, high ammo demand |
| Pincer | Fast attackers from both sides |
| Protected squad | Support drone plus bombers; no mutually invulnerable support loop |
| Assault squad | Armed runners/snipers or launchers in III; shield bearer variants only from IV |
| Mixed swarm | Splitters, bombers, armed runners |

Use clear pre-spawn marker(s) and warning sound; actual footprint agrees with warning. Weight sets by stage, difficulty, phase and pressure budget; use family-specific squad behavior rather than indiscriminate random mixing. Phase-specific escorts can upgrade in armor/type/count or cadence as bosses enrage. Balance finite ammo demand through spawn cadence and composition; do not hard-cap ordinary active gunners or snipers in Level II. Use authored constraints for complex later boss modules and encounters where necessary. A dangerous campaign pattern may cost health/shield, not demand a physically impossible sequence of kills to survive.

## 3. Four boss fight specifications

Existing attack numbers in [BOSSES.md](BOSSES.md) are historical baselines, not new requirements. Enrages trigger once at downward HP crossings (each threshold is its own phase); show activation visibly and audibly, and avoid unexpected cadence jumps without warning. A killing shot should clean up attack/escort state under the selected transition rule. No boss attacks persist into a new stage accidentally.

### I — Pursuer (timing)

Keep the completed tracking boss: fast, predictable single shell, periodic acceleration faster than normal player motion, ordinary formations still arriving. Original 60 hits, nominal one-second cadence, 30 damage, and surge are first reference values. Preserve the player's timing challenge; add barrel compression/audio click before the shot, obvious charge/surge cue and coherent wave warnings.

- 100–30%: standard rhythm.
- At 30%: noticeably faster movement, firing and special recovery (initial trials +25% movement, −25% fire interval and −20% special cooldown relative to the normal phase); upgrade formation escorts, e.g. occasional armored wave units or slightly more pressure.
- Reward: boost + 600 ms continuous reload from 800 ms initial (Level II trial).

### II — Electromagnet / Twin Coils (position)

Twin Coils has a real coil-powered shield; R3 reduces hull to 60 and increases shield capacity to 20 (from 85 + 15), with existing 0.25 HP/s shield recovery and enrage at 18 hull. See [PRE_IV_REFINEMENTS.md](PRE_IV_REFINEMENTS.md) for shield feedback, overflow and physical salvage. Level II approach waves have no extra armor; Boss II's plated escorts remain. The separate eligible ordinary II armor chance is a 35% R3 trial, up from 30%; later stage rolls are unchanged.

[Pass A](PLAYABILITY_PASS.md) trials ~25% shorter escort spawn delay and occasional paired reinforcements during the enrage. Preserve the core pull/discharge and shock-to-fuel mechanic.

Keep original patrol, partially homing eight-projectile electrical volley, armored strafe-gunner escorts, pull then damaging electrical field. **Shock increases fuel while damaging the player, intentionally**; clamp to tank capacity and allow boost-assisted escape. Telegraph actual field bounds, pull direction, charge/lock/discharge with coherent graphics and cues. Preserve recoverable mistakes and runway choice.
- 100–30%: established existing pattern.
- At 30%: modestly faster volleys and special recovery; stronger escorts (e.g. upgraded gunner armor, controlled recruitment). Do not erase the intended fuel-to-escape interaction.
- Reward: regenerating armor/shield at 30% max hull capacity. Field bypassed armor historically; stage-II player doesn't yet have armor; replay/practice behavior and later EM damage should be documented and tested.

### III — Sweeper (planning, terrain and timing)

Sweeper starts at 120 hull with enrages at 84 and 36. [Foundry R5](remaster/PRE_IV_R5_REVIEW.md) varies attack order and timing, separates randomly placed slow traps, and makes larger jumps between openings with slightly slower spin. The emitter stays centered. Left and right capacitors indicate sweep and ring readiness respectively, then both track heavy cannon cooldown after salvage. The R5 review takes precedence for these rules.

Use [LEVEL_III_DESIGN.md](LEVEL_III_DESIGN.md) for the approved design implemented in Foundry, with [R2](PRE_IV_REFINEMENTS.md) and then [R3](PRE_IV_TUNING_R3.md) taking precedence in that order. Real laser pulses do periodic overlap damage (new trial 6 HP/100 ms); a faster sweep (300/360/420 logical px/s trial by phase) and expanding circular rings deal repeated contact damage (13.5/8 HP per 50 ms respectively), not a one-off hit. No projected markers showing the safe position; the actual visible beam interruption or moving angular gap must be readable, match collision and create reachable crossings along the horizontal rail. The R3 pass makes the actual sweep gap only modestly wider than the player's body and speeds the rings' real expansion and rotation, with varied gaps. Suspend regular boss attacks throughout circular barrages. Increase the cadence of double-armored Drainer escorts (three normal hits; authored exception) and preserve their nonstacking range-limited effects. Slow traps now charge visibly at the emitter and launch a fast visible projectile, creating the real field on impact without an advance ground marker. See [R3 handoff](PRE_IV_TUNING_R3.md) for provisional timings and geometry.

| HP phase | Behavior |
|---|---|
| 100–70% | Laser pulses, faster basic sweep |
| 70–30% (enrage I) | Two successive circular waves, up to one slowing trap, upgraded escorts |
| 30–0% (enrage II) | Three successive waves, up to two slowing traps, greater escort pressure and faster specials |

New families for III: armed runners, more frequent high-band rocket launchers, two-hit nonstacking drainers. Shield bearers are deferred to IV. Armored waves begin in III rather than II. Reward: explosive heavy shell special, faster reload (exact post-III interval deferred to IV review), expanded shield capacity to 60% maximum hull, and normal 30% hull clear repair. No recovery-rate increase. Physically salvage Sweeper's identifiable laser power/conditioning assembly and install it into the heavy-shell cannon's power unit, without changing the reward mechanics; visually redeploy to another base.

### IV — Juggernaut (modular descending fortress)

**Final boss concept settled.** Replace the incomplete single descending turret idea with a large modular mobile fortress; direct core kill or dismantling are both viable approaches. It patrols while gradually advancing downward, eventually stopping at a minimum distance. At full advance dodging becomes very hard: a high-pressure kill-or-be-killed final stand, not an instant contact loss. Engines can slow the advance, buying time. Do not let the fortress physically overwrite the player's movement rail.

**Fixed chassis:** central vulnerable core + main cannon (always the conventional threat); two edge engines/drive components affect horizontal and/or advance speed (delegate exact split; first test horizontal speed and slower descent when disabled); sliding deployment doors release real enemy squads with visible telegraph. Door destruction/disable behavior needs a first prototype; if doors are attackable they count as finite components. Core must never become totally invulnerable. Give all targetable modules clear HP/damage feedback and location; damage the part actually hit. The explosive shell is useful for adjacent distinct modules.

**Interchangeable bays:** first prototype four clearly visible utility slots plus a finite reserve. A module may retract and swap occasionally; a destroyed component leaves an empty interval before a replacement can slide in. Preannounce swaps, do not make targeting impossible by swapping mid-shot with no cue. Persist each living module's own damage when retracted; destroyed module instances never return in that fight, even if another reserve instance of same family is available. No infinite repairs, respawning or full invulnerability. Limit reserves and expose real strategic choices.

| Module | Ability while powered (unless explicitly chassis/passive) |
|---|---|
| Escort shield generator | Additional protective hits for escorts; capped, no stacking/infinite shield refresh |
| Slow-trap emitter | Persistent ground slowing zones |
| Auxiliary cannon | Extra conventional rounds |
| Global electromagnetic generator | Slightly slows player anywhere, drains boost; telegraph activation and remaining duration; unlike ordinary range-limited Drainer |
| Area-target rocket launcher | Marked locked areas, fast rocket, damage falloff |
| Guidance radar | Improves other weapons' tracking/aim |
| Defensive generator | Temporary, limited protection of nearby components; never total core invulnerability |
| Accelerator | Temporarily increases escort movement speed, cue clearly |

**Power-routing special:** base main cannon remains active. Most utility weapons and support systems are dormant except during announced charge/special windows. Select compatible combinations, visibly energize chosen bays, activate for a bounded duration and recover. First test: 1–2 active modules initially, eventually up to 3 in later enrage; adapt to difficulty and module destruction. Use deployment doors as a controlled spawn action, not infinite spam. Fixed engine effects may remain passive. Examples: doors + escort shields, radar + cannons, slow trap + accelerator, global EM + rockets (test counterplay), rockets + cannons. Avoid stacked slow/drain effects plus forced lethal rocket zones. No indiscriminate all-module simultaneous fire.

**Escalation (provisional initial thresholds):** 100–75% standard movement/power; 75–50% faster advance/stronger barrages; 50–25% heavier attacks, stronger bounded escorts and additional active modules; below 25% final stand aggression. Damage thresholds and physical descent are related but independently tracked; once advance cap is reached, pressure is severe. Module damage alters available abilities and movement instead of magically reviving parts. Tune so target prioritization (disable engines/cannons/support before core) and blitz (core before full advance) both matter. Escorts are capped; phase upgrade types/armor and not all axes concurrently.

**Clear:** record four-boss victory at lethal core hit under explicit tie/death cleanup rule; stop boss modules, disarm boss attack queue; show campaign-clear result before seamless/explicit continuation into Level V. Do not let endless continuation undo the clear.

## 4. Difficulty, retries and score

Combat difficulty and retry policy are independently configurable. Initial mode names/defaults (not locked numerical combat presets):

| Preset | Default death policy |
|---|---|
| Easy | Respawn during current encounter |
| Normal | Restart current level |
| Hard | Limited level restarts |
| Nightmare (formerly Classic) | Whole campaign restarts on death |

Expose custom policy selection including global restart, respawn, level restart and limited restarts; define limit/restore details in config, not hardcoded. Preserve unlock/progression rules correctly. For respawn, resume encounter without restoring score exploits; choose safe respawn grace/reset care during implementation. For level restart, restore the start-of-level snapshot (earned abilities and baseline resources, seed policy), not all earned points from failed attempts. If retries are limited and spent, end run. Nightmare is hardest original-style continuous campaign, not original bugs. Difficulty primarily adjusts encounter behavior, density, cadence, warnings, reaction windows, aggressiveness, resource recovery, and phase/escort pressure; avoid HP multipliers as the sole difficulty axis. Establish a reference rule version first, then tune presets.

Keep scoring and accuracy meaningful, reward deathless campaigns and survival. On a death, score must not simply carry over unchanged: respawn reduces score or disqualifies continued clean scoring, level retry rolls back score to level start with an additional penalty (initial policy; prevent score farming), no-death completion earns meaningful bonus/distinction. Decide floor/penalty and save behavior during tuning. Track deaths/retries, campaign completion separately from endless score, config/rule version, difficulty and retry policy; do not compare incompatible records. Preserve original scoring baseline as reference (hit points, misses, healing, boss awards) but correct accidental explosion counts/duplication. Local records are sufficient; online score service not needed. Pause, restart, clear/failed outcomes, UI and input must be coherent.

## 5. Level V — bossless endless survival

Current post-campaign scope is **only** endlessly spawning mobs after victory, no fifth boss. Level V uses the armor progression above (L1 families 0–4, L2 0–3, L3 0–2, L4 0–1). Gradually ramp spawn frequency, armor distribution (within L5 limits initially), formation mixes, pressure and ability combinations. Ultimately unsustainable pressure is intentional: no player should survive indefinitely, even with the modest final shield upgrade. Maintain understandable death/score; not a sudden arbitrary forced-death timer. The campaign fairness cap differs from the late survival escalation: do not cap endless difficulty at a forever-survivable schedule. Record campaign clear, survival duration, score and results on eventual loss; retry policy for endless first test is terminal run after death, with an explicit fresh endless/practice option only if separated from clean score tracking. No new boss or larger postgame expansion right now.

## 6. Visuals and implementation priorities

- Semi-realistic direction is a candidate; actual original tank may become a rail gun or other horizontal vehicle. Owner allows art and enemy/background style changes per level; keep shapes, hitboxes, meanings and hazard cue grammar legible across styles. Different level environments (examples only: frozen outpost, power complex, weapons laboratory, fortress stronghold); no final art selected, avoid holding rules hostage to artwork.
- Indicate boss fire windup, special charge/phase transitions, tracking/aim locks, actual field width/slow radius, safe gap timing on rail, rocket risk radius, armor tier, escort warning footprint, shield/boost/ammo/special state. Visual and audio cues; support sound-off readability. Temporary/replacement art permitted; use original or cleared assets in released game, no assumed ownership of historical third-party materials.
- Work in a separate remaster production source path, preserve the original repository and legacy-2022 untouched. Start with fixed-step/typed engine, deterministic entities/schedules/collision, distinct projectiles and ammo, shared attack/status/formation systems and clean transitions. A bounded fortress module system with independent instances and attack activation is essential; no need for an overbuilt ECS.
- Test naturally reachable four-boss clear (not just forced fixture) and endless entry. Use temporary graphics when needed. Test ease of reading/avoiding cues, every enrage once, fuel/armor status and no stacking, sniper/rocket deliberate damage, moving gap and trap count, bosses/escort swaps, engine destruction, core-only vs module-target paths, score rollback and repeat attempts, separate RNG streams, resets/multiple render rates. Test individual encounters with fair resources, then full campaign at playable reference difficulty. Automated experiments are not evidence of human difficulty; adjust only when playtested. See [ROADMAP.md](ROADMAP.md) for next steps. No production implementation is claimed by this document.
