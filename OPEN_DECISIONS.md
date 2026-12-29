# Owner review and decision log

**Updated 2026-12-30, Yerevan.** The separate creative design discussion is complete enough to implement. [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md) is authoritative. Historical behavior and experimental findings remain in the preserved branch and research. The [playable alpha](remaster/README.md) now provides a first pass at the delegated details below.

## Pre-IV R5 implemented

[Foundry R5](remaster/PRE_IV_R5_REVIEW.md) records the owner's post-R4 Sweeper request. The sweep deals 1.5× damage (13.5 every three ticks). Traps ignore player position, active fields stay apart and each impact excludes the previous site. The stolen packs now indicate readiness. Review the trial two-special streak limit, 304/640 px trap separation, 15% slower spin and 140–460 px follow-up jumps. Check whether consecutive barrages are readable on a phone and whether boosting through the beam is still too cheap. No authored IV work until the design handoff.

## Earlier R4 review

[Final polish](PRE_IV_FINAL_POLISH.md) is in [Foundry R4](remaster/PRE_IV_R4_REVIEW.md). Sweeper has 120 hull and still fires from center. The first crossing can move up to 560 px from center on the default field and 480 on Compact. Later gaps move up to 220 or 200 px respectively. These limits and the spin direction rule are implementation choices for review. The exact 84/36 thresholds, fading honeycomb and rusher-mounted cannon follow the handoff. Keep the current armor, trap, boost and salvage rules. Discuss IV next and wait for its design handoff.

## Earlier R3 review

The owner has played [Foundry R2](remaster/PRE_IV_REVIEW.md); Twin Coils should be easier, Sweeper remains too weak. [PRE_IV_TUNING_R3.md](PRE_IV_TUNING_R3.md) is implemented in [Foundry R3](remaster/PRE_IV_R3_REVIEW.md). Review the ±76 px break, the −0.40 to 0 spin curve for Compact clearance, the 36-tick trap charge and the two capacitor latches. These remain trials.

- Does the much narrower real sweep break work with the faster rotating rings and more frequent three-hit Drainers? Increase escort armor only if these changes still leave it trivial.
- Does the unmarked trap charge and visible projectile make the source, actual impact and field readable?
- Check the 60 hull + 20 shield Twin Coils, 35% eligible ordinary II armor chance and small uniform healing increase in a real run.
- Trial a 200-unit boost cap and slower 0.5/tick recovery with unchanged boosted movement and consumption. Check Drainer pressure and Electromagnet's shock-to-fuel escape.
- The heavy shell reward stays mechanically unchanged; in R3 visibly extract and repurpose Sweeper's laser power assembly into the player's cannon. IV–V authored work remains on hold.

## Approved / delegated choices

| Choice | Decision and reason | Affected |
|---|---|---|
| Boss order | I Pursuer, II Electromagnet, III Sweeper, IV Juggernaut. Preserve first two identities, redesign III to justify escalation instead of swapping. | Bosses, approach schedule |
| Enrages | I & II at 30%; III at 70%/30%, one then two persistent slow traps, two then three rotating rings, stronger escorts. Juggernaut escalates via power routing and descent, candidate thresholds in spec. | Encounter state, telegraphs, escorts |
| Final boss | Modular descending fortress, fixed core/engines/doors, finite intermittent interchangeable modules, finite reserve, damage persists, no core invulnerability, capped advance/final stand. Direct kill and dismantling viable. Rejected standalone simple descending turret, commander-only/trinity/nemesis alternatives. | Boss IV, status/rocket systems |
| Player rewards | I grants propulsion and a faster feed. II, III and IV raise shield capacity to 60, 120 and 200 with only the increment charged. III also grants heavy shells and faster reload. Each clear repairs up to 60 hull once. Hull recovery is constant across levels. Shield restores 1.5/s continuously. | Player, HUD, score |
| Enemy expansion | New distinct families approved, older-family armor rises with level (up to L−F), weighted low tiers. At V: L1 0–4, L2 0–3, L3 0–2, L4 0–1. Existing movement policies preserved where useful; patrol/follow fixed per family or data-driven at implementer's discretion. | Roster, waves |
| Additional attacks | Rockets mark fixed ground area then fast impact with distance falloff. Sniper marks player then very fast shot, can be intentionally unavoidable close up; prioritize or accept damage, boost dodge possible far away. Range-limited Drainers: no stacking irrespective of count, stop when too far, slightly slow and drain/block recovery. | Shared attacks, enemy AI |
| Formations | Original bomber triangles stay (larger or smaller armored), mixed geometry/squad composition based on level/formation; escort escalation. | Spawn director |
| Difficulty & retry | Combat difficulty and retry policy independent. Presets support respawn, level reset, limited restarts, whole-run reset. Score reduced or rolled back on death; reward deathless. Deliberate survivable damage okay, campaign forced defeat not goal. | Settings, checkpoints, records |
| Beyond IV | Mark campaign complete, enter Level V bossless endless mobs, pressure escalates until unsustainable. All further authored content deferred until playtested. | Lifecycle, level 5 |
| Presentation | Clear timed visual/audio cues, actual boundaries, recognizable states. Environments may change per level, assets optional; semi-realistic direction candidate and vehicle need not be a tank. | Art / UI |

## Alpha 0.1 defaults for playtesting

These are implementation decisions. Keep them distinct from approved design. See [parameters and measured runs](remaster/README.md).

- **Inputs.** Held fire resumes on refill. Hold Shift while moving. Holding through depletion waits for 12 units before re-engaging. E fires the independent heavy shell. Keyboard and multitouch controls share one intent per tick.
- **Damage.** A killing shot wins a same-tick trade. Disarm queued attacks and clear escorts at victory. Shock bypasses shield, restores 3 fuel for 1 HP per contact tick and respects the fuel cap. Coil gunners carry a one-hit ward so their permanent tier stays within Level II rules.
- **Checkpoints.** One to three limited retries across the campaign, with two as the Hard default. Level retry restores entry supplies, stats and random streams with a cumulative 50-point penalty per attempt, floored at zero. Respawn clears rounds and rockets, restores hull, ammunition and fuel, grants 165 grace ticks and retains 80% of score rounded down. Survival death always ends the run. A deathless campaign adds 500. Local records are grouped by rule version and settings. Practice is excluded.
- **Encounters.** First-pass laser damage and gaps, phase timing, escort caps, module costs, heavy shell values, survival armor and the pressure curve are adjustable. Easy bolt steering is 2.3 px per tick after a matched-seed comparison showed that slower homing rounds could make evasion harder. Check actual players before tuning further.
- **Engineering and presentation.** Strict TypeScript, Canvas, fixed 60 Hz and an offline HTML build. Temporary rail vehicle, generated title illustration, procedural arena art and synthesized cues. Final art, cross-device support and publication remain open.

## Questions to resolve with play

- Is the steep drop at the Electromagnet an enjoyable skill check? Can players time the moving beam interruption and follow ring openings around traps without projected markers?
- How often do players dismantle engines or utility bays instead of rushing the core? Are reserve swaps, attack states and weak spots obvious without reading the manual?
- Do the retry penalties, survival pressure and shield upgrade feel right once people reach them? Can a new player read the field on a phone?
- Keep expansion beyond bossless Survival deferred.

## Decision history

| When | Choice | Basis |
|---|---|---|
| 2026-12-22, Yerevan | Separate remaster and unchanged original | Owner mandate |
| 2026-12-22 | Original SHA on legacy-2022 and research on main | Reversible branch convention chosen for pre-production |
| 2026-12-22 | 60 updates/s reference and seed 1 | Requested baseline and verified complete early-game trace; intended original refresh rate unconfirmed |
| 2026-12-22 | Preserve shock-to-fuel recovery, original laser escape, acknowledge incomplete stages III and IV; original assets optional | Owner clarification |
| 2026-12-22 | Four boss concepts, progression, armor, formations, modulated difficulty, and endless Level V approved; authorize implementation | Owner design discussion and explicit handoff request; [full specification](CAMPAIGN_SPEC.md) |
| 2026-12-23 | Merge the [first level review](remaster/LEVEL_I_REVIEW.md) into `main`. Keep later reviews open. | Owner requested merge after the Level I handoff and seeded trials |
| 2026-12-24 | Accept the wider field, reduce early pressure, retune snipers, recovery and escorts, improve damage and travel cues | [Owner feedback and trial values](PLAYABILITY_PASS.md). [Pass A](remaster/PLAYABILITY_REVIEW.md) baseline. |
| 2026-12-24 | Start III, separate presets slightly, constrain waves in I and distinguish wave units visually | Owner request. [Foundry build](remaster/LEVEL_III_REVIEW.md) has trial numbers pending play. |
| 2026-12-27 | Pre-IV corrections, Nightmare, rebalanced formations and stronger Sweeper | [Owner-approved handoff](PRE_IV_REFINEMENTS.md) and [implementation record](remaster/PRE_IV_REVIEW.md) |
| 2026-12-29 | R3 targeted Twin Coils and Sweeper tuning; small armor/heal trials; larger/slower-recharging boost; revised physical salvage | [Owner handoff](PRE_IV_TUNING_R3.md) and [implemented trials and open review](remaster/PRE_IV_R3_REVIEW.md) |
| 2026-12-30 | Final polish before Level IV design | [R4 choices and verification](remaster/PRE_IV_R4_REVIEW.md) |
| 2026-12-30 | Sweeper timing, beam, traps, ring movement and salvaged charge displays | [R5 handoff and verification](remaster/PRE_IV_R5_REVIEW.md) |

Reconsider settled mechanics only if playable evidence warrants it, with reason, affected files, rejected alternatives and date recorded here. Numerical tuning is expected; do not re-open the concept plan simply because an older experiment suggested an alternative.
