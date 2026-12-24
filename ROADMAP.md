# Production roadmap

## Current position

**[Foundry / Pass B](remaster/LEVEL_III_REVIEW.md) is ready for owner play.** The [Level III design](LEVEL_III_DESIGN.md) is implemented alongside closer I waves, formation markings and modest difficulty changes. Next, check missed interceptions in North Pass, III ammunition after a column, whether Drainers force useful target choices, then the sightline to the rotating openings. Compare Sweeper with Twin Coils on the same preset. Record specific overlaps and resources before changing timings.

The [playable alpha](remaster/README.md) includes all four fights and survival. The two old routes that now clear are Easy 2 and Normal 5. Hard 629 and Classic 302 lose to Pursuer. These are regression examples only. **Wait for owner feedback before starting authored IV–V work.** Human tuning, hardware tests and release clearance remain open.

## Dependency order

| Gate | Work | Evidence needed to exit |
|---|---|---|
| 0 · Preserve and observe (done) | Baseline branch, asset audit, original replay/fixtures, art studies, clock/sweep experiments | [Legacy](https://github.com/Tiko-Minasyan/tank-game-remastered/tree/legacy-2022), [research](research/README.md), [design](CAMPAIGN_SPEC.md) |
| 1 · Clean playable foundation | Set up separate production source/build; fixed 60 Hz simulation, stable logical field, input, world state, independent ammo/projectiles, contacts, clock, seed streams, pause, fresh restart, resource rules, event cleanup, placeholder visual cue contract. | Reference approach matching agreed rules; known legacy bug regression tests; deterministic snapshots across render rates, no draw mutations |
| 2 · First two stages | Port Pursuer/Electromagnet, original families, boost/shock, armor and rewards, updated enrage phases and uncapped Level II escorts. Introduce data-driven armor tiers, formations and pressure budget in shared systems. | Natural B1 and B2 clears, proper stage III entrance, both enrage thresholds once, correct resources, accurate fields and warnings |
| 3 · Enemies and common hazards | Implement planned roster incrementally, especially rocket ground-target/falloff, priority sniper and finite-range nonstacking Drainer, armor visuals, mixed waves. Build shared status/hazard engine. | Individual behavior tests, no duplicate armor/score, range cutoff/overlap tests, marked impact geometry, formation deadlines and bounded campaign pressure |
| 4 · Sweeper | Real damaging moving sweep and crossing gap, original pulses and escorts, arc/multiple waves, two enrages (70/30), one then two persistent slowing zones, explosive reward + reload/shield capacity. Test with matched resources and temporary art. | Safe readable crossings under reasonable assumptions, counterplay at both directions, trap cap, phase cleanup, natural Level IV entrance; test actual human attempts |
| 5 · Juggernaut | Fixed core/engines/sliding doors, bounded deploys, 4 provisional modular bays, finite reserves with persistent damage, special power routing, compatible modules, descent limit, phase pressure. Implement core rush and module-target routes, final clear and one-time shield upgrade. | Parts track independent HP, destroyed instances never return, no unlimited stacks/modules, both routes viable, natural campaign victory with no phantom timers |
| 6 · Bossless Level V | Explicit victory marker and endless survival handoff. All current families, armor 0–4/0–3/0–2/0–1 by debut, escalating density/armor/formation/attack pressure; no fifth boss or infinite power rewards. | Clear persists through eventual survival loss, escalating pressure ultimately defeats a player, no undefined stage transition, record final survival score |
| 7 · Difficulty, retries, scoring and presentation | Build combat config + independent respawn/level/limited/global restart, presets, baseline/death penalty/deathless records, cues, UI and audio, suitable stage environments; practice as appropriate, responsive controls, access options. | Score rollback/penalties, no retry farming, separate records, hardware/sound-off usability; complete and repeat the game |
| 8 · Release review | Cleared/replaced assets, visual consistency, human playtest and tuning, device/performance matrix, packaged release decision. | Actual four-boss clears and Level V entry, reliable restart/pause/resume, no hidden forced lethal campaign pattern from scheduler, task-specific playability and rights checks |

## Next working session

1. **Play the campaign on Normal.** Record the seed shown in Pause or Results, preset, retry policy, device, first death and resources on entering II and III. Compare against the same seed on Classic. Watch whether players understand the pull, how to commit to a side and how to use the fuel return. Keep the original timing challenge. Check the contrast between the second and third fights before changing either.
2. **Isolate II in Practice.** Compare the full Power Station drill to a direct Electromagnet start. Check snipers at distance, overlapping gunners, both exits, boost after shock, fitting the shield and the first few hits after transfer.
3. **Reproduce difficulty reports.** Use the [alpha tools](remaster/README.md) for matched-seed comparisons. Examine lethal overlaps of breaches, sniper locks, slows and rockets. Add regression cases for individual reports. Keep the early-game baseline and separate human outcomes from the privileged pilot. Review local records and restart behavior across browser storage policies.
4. **Test delivery and readability.** Profile dense survival and simultaneous warnings on real 60 Hz and high-refresh hardware, low-end phones and Safari. Check held inputs, multitouch, focus changes, sound levels and legibility. Choose the player silhouette and stage treatment from actual play. Confirm replacement rights before shipping.
5. **Retune and package.** Update the rules ID, playtest notes and [decision log](OPEN_DECISIONS.md) for material changes. Rebuild the offline page, repeat browser and simulation checks, then decide where to publish.

## Out of scope for now

After defeating IV, only Level V endless mobs is planned. Don't build a fifth boss, larger campaign, roguelite upgrade economy, permanent power grind, multiplayer, online score services or other expansion before evaluating the completed gameplay. Further suggested modes/features may be reopened after the four-boss game works. Player and level graphics can change, but art selection must not block playable progress.
