# Owner review and decision log

**Updated 2026-12-22, Yerevan.** The separate creative design discussion is complete enough to implement. [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md) is authoritative. Historical behavior and experimental findings remain in the preserved branch and research. No production runtime change was made by this documentation handoff.

## Approved / delegated choices

| Choice | Decision and reason | Affected |
|---|---|---|
| Boss order | I Pursuer, II Electromagnet, III Sweeper, IV Juggernaut. Preserve first two identities, redesign III to justify escalation instead of swapping. | Bosses, approach schedule |
| Enrages | I & II at 30%; III at 70%/30%, one then two persistent slow traps, new arced / multiple-wave attacks, stronger escorts. Juggernaut escalates via power routing and descent, candidate thresholds in spec. | Encounter state, telegraphs, escorts |
| Final boss | Modular descending fortress, fixed core/engines/doors, finite intermittent interchangeable modules, finite reserve, damage persists, no core invulnerability, capped advance/final stand. Direct kill and dismantling viable. Rejected standalone simple descending turret, commander-only/trinity/nemesis alternatives. | Boss IV, status/rocket systems |
| Player rewards | I boost/reload; II regenerating armor; III explosive special, reload and recovery. Piercing rejected (wave trivialization, weak boss benefit); Overdrive deferred. After IV owner delegated decision: one modest survival armor capacity/recovery upgrade chosen, not recurrent stat progression. | Player, HUD, score |
| Enemy expansion | New distinct families approved, older-family armor rises with level (up to L−F), weighted low tiers. At V: L1 0–4, L2 0–3, L3 0–2, L4 0–1. Existing movement policies preserved where useful; patrol/follow fixed per family or data-driven at implementer's discretion. | Roster, waves |
| Additional attacks | Rockets mark fixed ground area then fast impact with distance falloff. Sniper marks player then very fast shot, can be intentionally unavoidable close up; prioritize or accept damage, boost dodge possible far away. Range-limited Drainers: no stacking irrespective of count, stop when too far, slightly slow and drain/block recovery. | Shared attacks, enemy AI |
| Formations | Original bomber triangles stay (larger or smaller armored), mixed geometry/squad composition based on level/formation; escort escalation. | Spawn director |
| Difficulty & retry | Combat difficulty and retry policy independent. Presets support respawn, level reset, limited restarts, whole-run reset. Score reduced or rolled back on death; reward deathless. Deliberate survivable damage okay, campaign forced defeat not goal. | Settings, checkpoints, records |
| Beyond IV | Mark campaign complete, enter Level V bossless endless mobs, pressure escalates until unsustainable. All further authored content deferred until playtested. | Lifecycle, level 5 |
| Presentation | Clear timed visual/audio cues, actual boundaries, recognizable states. Environments may change per level, assets optional; semi-realistic direction candidate and vehicle need not be a tank. | Art / UI |

## Resolve through implementation and playtesting (not prerequisites to starting)

- **Tuning.** First use legacy-style resources/pressure as reference; exact enemy intro distribution, armor weights, spawn patterns, threat budgets, timings, damage, shield capacity/recovery, explosive cooldown/radius/damage, laser geometry, trap duration, enrage modifier rates, all IV modules/HP/slots/reserve/deployment timing, descent cap and endless curve remain provisional. Use human clears and replay tests, compare variants with matched resources; a bot result is not a human difficulty ranking.
- **Input.** Held fire resumes on refill recommended; define held boost after depletion, independent special binding; test controls and touch access. 
- **Checkpoints.** Select restart snapshot, safe respawn grace, retry count, seed and score penalty/floor details. Separate records by config, track deaths and deathless. Level V terminal-on-death first test; prevent score farming and campaign-clear revocation.
- **Damage.** Explicitly resolve same-tick lethal events, armor bypass where applicable (original shock behavior), and cleanup of previously fired boss shots/escorts upon kill. Recommended boss lethal disarm and favorable same-tick tie, verify with owner/playtests. Preserve shock-to-fuel gain under bounded capacity. Don't stack drain/slow sources into forced lethal combinations.
- **Art and platform.** No fixed final art style, level environment list, character/vehicle design, asset clearance, touch release requirement or release platform. Start with temporary graphics, clear cues and stable dimensions. Strict TypeScript/Canvas 2D/60 Hz architecture is the prior recommendation; validate technical choice in foundational implementation.
- **Beyond Level V.** Defer actual fifth boss, full campaign expansion, meta progression, new vehicles, ghosts/other modes, networking and score services.

## Decision history

| When | Choice | Basis |
|---|---|---|
| 2026-12-22, Yerevan | Separate remaster and unchanged original | Owner mandate |
| 2026-12-22 | Original SHA on legacy-2022 and research on main | Reversible branch convention chosen for pre-production |
| 2026-12-22 | 60 updates/s reference and seed 1 | Requested baseline and verified complete early-game trace; intended original refresh rate unconfirmed |
| 2026-12-22 | Preserve shock-to-fuel recovery, original laser escape, acknowledge incomplete stages III and IV; original assets optional | Owner clarification |
| 2026-12-22 | Four boss concepts, progression, armor, formations, modulated difficulty, and endless Level V approved; authorize implementation | Owner design discussion and explicit handoff request; [full specification](CAMPAIGN_SPEC.md) |

Reconsider settled mechanics only if playable evidence warrants it, with reason, affected files, rejected alternatives and date recorded here. Numerical tuning is expected; do not re-open the concept plan simply because an older experiment suggested an alternative.
