# Production roadmap

## Current position

The original game remains playable at the root; original repository and legacy-2022 are unchanged. Pre-production evidence and the owner-approved campaign design are committed; the production remaster has not yet been implemented. **The owner explicitly requested starting implementation.** Read [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md) before coding. Creative concepts are settled; exact balance, art and engineering details need iterative playtests, not another broad design review.

## Dependency order

| Gate | Work | Evidence needed to exit |
|---|---|---|
| 0 · Preserve and observe (done) | Baseline branch, asset audit, original replay/fixtures, art studies, clock/sweep experiments | [Legacy](https://github.com/Tiko-Minasyan/tank-game-remastered/tree/legacy-2022), [research](research/README.md), [design](CAMPAIGN_SPEC.md) |
| 1 · Clean playable foundation | Set up separate production source/build; fixed 60 Hz simulation, stable logical field, input, world state, independent ammo/projectiles, contacts, clock, seed streams, pause, fresh restart, resource rules, event cleanup, placeholder visual cue contract. | Reference approach matching agreed rules; known legacy bug regression tests; deterministic snapshots across render rates, no draw mutations |
| 2 · First two stages | Port Pursuer/Electromagnet, original families, boost/shock, armor and rewards, updated enrage phases and bounded escorts. Introduce data-driven armor tiers, formations and pressure budget in shared systems. | Natural B1 and B2 clears, proper stage III entrance, both enrage thresholds once, correct resources, accurate fields and warnings |
| 3 · Enemies and common hazards | Implement planned roster incrementally, especially rocket ground-target/falloff, priority sniper and finite-range nonstacking Drainer, armor visuals, mixed waves. Build shared status/hazard engine. | Individual behavior tests, no duplicate armor/score, range cutoff/overlap tests, marked impact geometry, formation deadlines and bounded campaign pressure |
| 4 · Sweeper | Real damaging moving sweep and crossing gap, original pulses and escorts, arc/multiple waves, two enrages (70/30), one then two persistent slowing zones, explosive reward + reload/recovery. Test with matched resources and temporary art. | Safe readable crossings under reasonable assumptions, counterplay at both directions, trap cap, phase cleanup, natural Level IV entrance; test actual human attempts |
| 5 · Juggernaut | Fixed core/engines/sliding doors, bounded deploys, 4 provisional modular bays, finite reserves with persistent damage, special power routing, compatible modules, descent limit, phase pressure. Implement core rush and module-target routes, final clear and one-time shield upgrade. | Parts track independent HP, destroyed instances never return, no unlimited stacks/modules, both routes viable, natural campaign victory with no phantom timers |
| 6 · Bossless Level V | Explicit victory marker and endless survival handoff. All current families, armor 0–4/0–3/0–2/0–1 by debut, escalating density/armor/formation/attack pressure; no fifth boss or infinite power rewards. | Clear persists through eventual survival loss, escalating pressure ultimately defeats a player, no undefined stage transition, record final survival score |
| 7 · Difficulty, retries, scoring and presentation | Build combat config + independent respawn/level/limited/global restart, presets, baseline/death penalty/deathless records, cues, UI and audio, suitable stage environments; practice as appropriate, responsive controls, access options. | Score rollback/penalties, no retry farming, separate records, hardware/sound-off usability; complete and repeat the game |
| 8 · Release review | Cleared/replaced assets, visual consistency, human playtest and tuning, device/performance matrix, packaged release decision. | Actual four-boss clears and Level V entry, reliable restart/pause/resume, no hidden forced lethal campaign pattern from scheduler, task-specific playability and rights checks |

Stage 1 foundation need not implement future systems all at once. Extend typed data definitions and add targeted tests as content arrives. Establish configuration, retry/score state, phase events, and render contract early enough to avoid rewriting. One reviewable commit per coherent change or milestone. Don't touch the preserved original repository. Keep research scripts and legacy fixtures usable separately.

## Next working session

1. Read the current specification, open tuning decisions and [engineering proposal](ARCHITECTURE.md). Check latest git status. Establish the fixed-step production prototype and test core movement, shooting, reload and deterministic state before expanding content.
2. Port the first approach/Pursuer and then Electromagnet in small increments; make the already-finished levels playable in the new runtime, with known defects corrected, using placeholders if needed. Preserve original reference data.
3. Add shared mechanics and the later stages in dependency order. Compare real gameplay at each slice. Don't return to the unresolved-order debate: the owner approved the existing boss order with a substantially improved third boss.
4. Record actual playtest values/decisions in [OPEN_DECISIONS.md](OPEN_DECISIONS.md). Keep score and safety distinctions between a difficult winnable campaign and intentionally unsustainable endless survival.

## Out of scope for now

After defeating IV, only Level V endless mobs is planned. Don't build a fifth boss, larger campaign, roguelite upgrade economy, permanent power grind, multiplayer, online score services or other expansion before evaluating the completed gameplay. Further suggested modes/features may be reopened after the four-boss game works. Player and level graphics can change, but art selection must not block playable progress.
