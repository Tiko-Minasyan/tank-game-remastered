# Production roadmap

## Current position

Pre-production evidence is committed. The original code still runs at the root. The gallery and a short playable duel are isolated studies. No production port, balancing patch, new level, published build or final creative decision exists. The owner confirmed the intentional shock recovery, the laser escape and the unfinished state of the last two stages. Test combat before selecting final art. See [open decisions](OPEN_DECISIONS.md).

## Priority order

| Gate | Work in dependency order | Evidence needed to exit |
|---|---|---|
| 0 · Preserve and observe | Completed import, branch verification, 45 baseline files, media inventory, input replay, 600 starts, captured screens, two clock models, design studies | [Original](https://github.com/Tiko-Minasyan/tank-game-remastered/tree/legacy-2022), [research](research/README.md) and [comparisons](ART_DIRECTION.md) |
| 1 · Compare encounters | Render the wave, charge and laser with temporary graphics at original collision sizes. Compare boss order and equipment | Identify player, armored runner, gunner, wave footprint, next shell and charged region on a still and a moving clip. Document artist, sources and rights |
| 2 · Prepare test graphics | Use placeholders as needed. One player, runner, plow, gunner, twin-coil boss, friendly and hostile shots, one field, warning, HP/armor, fuel, reload and first six cues | Inspect at 1350 × 600 and small widths. Compare outline, marked damage and actual collision. Conduct a sound-off pass |
| 3 · Clean foundation | Approve clock and coordinate contract. Separate world, key state, draw and timers. Extract shell loading, movement, hit rewards and formations | A headless first approach and the corresponding browser playback. Log differences against seed 1 and synthetic probes. Render-only calls cannot alter the simulation |
| 4 · Repair early campaign | Preserve first two boss identities. Fix projectile storage, collision order, fuel, death cleanup, input focus, startup and transition defects individually | Repeatable B1 and B2 clears followed by natural entry to B3. Restart during each phase. Check exact agreed carryover |
| 5 · Finish original scope | Implement the actual rail hazard, validate safe lanes with escorts, author stage four, finish the descending gun, add victory and retry | [Four-boss acceptance](BOSSES.md). A continuous clear on unchanged settings, repeatable restart, no hidden death-state updates |
| 6 · Difficulty and access | Establish Classic reference. Compare Veteran and Recruit on shared seeds. Add practice, controls, volume, reduced flash and HUD scaling | [Difficulty protocol](DIFFICULTY.md). Human attempt logs, incoming hit analysis, legibility pass and remapping check |
| 7 · Release decision | Pick a direction only after the short campaign is enjoyable. Confirm rights, profile browsers, decide distribution and minimum hardware | A clean artifact with original or cleared assets, a device matrix, measured frame times and a scope decision |

One branch per significant milestone is a reasonable workflow. Record intentional differences in review notes. If a gate fails, fix the smallest relevant system and repeat its check before changing several mechanics at once.

## The next working session

1. Review the [moving laser test](research/SWEEP.md) and agree on a playable comparison. Hold HP, ammo and starting position constant. Try electricity and the laser with boost, then add armor to each. Leave the reward order open.
2. Use the same 1350 × 600 field and 60 Hz simulation in each trial. Show shock recovery, the last beam segment leaving the player line and the next sweep direction. Use placeholder or replacement art.
3. Compare the original scan with a faster return. Record first and learned attempts, contacts, wins, surviving resources and time without an opportunity to attack. Prefer the original order if improved pacing resolves the difference. A swap also needs an approach and equipment check.
4. Prototype the finale separately. Test continuous descent and the opportunity to stall it through accuracy before authoring rewards. Keep the first two levels as the reference for the production port.

## What might justify a full game?

Use the same questions for each option. Does it deepen the tension between positioning and ammunition? Can players compare skill? Does it demand new art or infrastructure every month? Can one developer finish it?

| Direction | Repeat play | Distinctiveness and mechanical fit | Effort and balance risk | Cheapest useful test |
|---|---|---|---|---|
| Arcade score attack | High for mastery players | Very high fit. Short authored runs, tight second-by-second decisions, medal routes for accuracy and breaches | Low–medium. Need stable scoring and no points farm | Two score routes on the same four bosses. Check if either dominates |
| Handcrafted defensive campaign | Medium | Give each approach an objective, such as holding a collapsing causeway or alternating between two threatened convoys. Strong narrative potential without changing aim | High per-stage art, encounter scripting and pacing cost | One alternate approach using existing vehicles, plus a recurring civilian convoy represented by a protected lane |
| Seeded challenge and local ghosts | High if attempts are short | Learn the same pattern against a prior personal best. A translucent trace of when the player committed to a crossing teaches timing | Medium. Needs stable versioned replays and visual restraint. Online leaderboards add service costs | A local best-time ghost and two fixed seeds. Track voluntary retries |
| Endless survival | High initially | Reuses roster and lets skilled players show endurance. Risks degenerate stalling or increasing density beyond physical limits | Medium. Requires bounded threat generation, breaks and a score curve | Three rotating pressure budgets with recovery windows. Stop when the solver cannot find a safe schedule |
| Drafted roguelite | High if builds change decisions | A piercing shot weakens alignment demands, a reserve battery trades damage for travel, a split magazine changes cadence. Random power may blur the reason for a loss | High combinatorial cost and difficulty drift | Offer one of three mutually exclusive sidegrades after boss one, no persistent stats. Test all three on the same seed |
| Fixed tank classes and challenge contracts | Medium–high | Scout with faster recovery, heavy with deliberate burst windows, interceptor with an emergency lane dash. Retains learnable routes per class | Medium–high. Every encounter needs a valid route per chassis | Prototype one alternate chassis and a no-breach contract against the first two bosses |

**First expansion experiment.** Combine arcade score attack with a local ghost and a “last shell” challenge. Let players immediately replay a missed interval and compare when they left the boss lane to meet a formation. A previous run can be drawn as a thin mark on the bottom rail instead of a second tank. That is a useful coaching tool even if the project never grows past four bosses.

Do not fund a large content pipeline, multiplayer, economy, persistent stat upgrades or online score service yet. If testers repeatedly ask for more situations, try the handcrafted route. If they repeat existing stages for mastery, deepen scoring and challenges. If they stop because the gun always feels the same, try one sidegrade comparison first.
