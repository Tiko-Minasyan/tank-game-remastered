# Owner review and decision log

**Updated 2026-12-24, Yerevan.** The separate creative design discussion is complete enough to implement. [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md) is authoritative. Historical behavior and experimental findings remain in the preserved branch and research. The [playable alpha](remaster/README.md) now provides a first pass at the delegated details below.

## Foundry awaits owner playtest

The owner requested [Pass B](LEVEL_III_DESIGN.md). See [measurements and examples](remaster/LEVEL_III_REVIEW.md) for the 500 ms III reload, 70-tick cadence, ring crossings, and new preset factors. [Pass A](remaster/PLAYABILITY_REVIEW.md) remains the earlier reference.

- Is a full Level I wave reachable without boost when another enemy spawns during its warning? Are gold chevrons legible on a phone?
- Does Normal leave enough spare shells to change targets when a Drainer, launcher and armored column overlap? Are Hard and Classic noticeably different?
- Is Sweeper a step up from Twin Coils? Check the last three rings from an edge with low boost. Review trap severity and the gap marker before changing boss HP.
- Review the IV reload and heavy shell in context later. Hold IV–V redesign pending owner feedback.

## Approved / delegated choices

| Choice | Decision and reason | Affected |
|---|---|---|
| Boss order | I Pursuer, II Electromagnet, III Sweeper, IV Juggernaut. Preserve first two identities, redesign III to justify escalation instead of swapping. | Bosses, approach schedule |
| Enrages | I & II at 30%; III at 70%/30%, one then two persistent slow traps, new arced / multiple-wave attacks, stronger escorts. Juggernaut escalates via power routing and descent, candidate thresholds in spec. | Encounter state, telegraphs, escorts |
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

- Is the steep drop at the Electromagnet an enjoyable skill check? Can players see the safe interval on the rail and plan the late Sweeper reversal around traps?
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

Reconsider settled mechanics only if playable evidence warrants it, with reason, affected files, rejected alternatives and date recorded here. Numerical tuning is expected; do not re-open the concept plan simply because an older experiment suggested an alternative.
