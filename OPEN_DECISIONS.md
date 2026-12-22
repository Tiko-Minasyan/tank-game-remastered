# Owner review

Decisions are open unless the owner explicitly records approval. The current source of truth for historical behavior is the preserved branch. The defaults below are recommendations.

## Resolve before the next slice

| Decision | Suggested first test | What changes if declined |
|---|---|---|
| Should the laser fight come before electricity? | Try the current order with an accelerated return sweep. Repeat both encounters with the equipment from each slot. [Evidence](research/SWEEP.md) | If electricity stays substantially harder once both fights are learned, test the reversed order and retune the approaches |
| What does Classic preserve? | Preserve the 60 Hz movement, one-second rhythm, original ammo demand, warning periods and healing incentives. Fix clock, input, projectile reuse and transition defects. Keep exact bugs accessible in legacy only. | If a historical quirk is deliberate, mark it as a tested rule in Classic before porting |

## Resolve before coding the affected rule

- **Input.** Should an empty magazine resume automatically on the first refill while Space is held? Recommend yes, with a visible next-shell pip. Compare the current key-repeat behavior. Define whether Shift automatically resumes after exhaustion or waits for release.
- **Fairness.** Is an occasional unavoidable 50 HP leak acceptable in a long run? Recommend rejecting forced lethal overlaps in all modes and keeping some recoverable tactical sacrifices in Classic. A no-breach medal needs stricter seed selection.
- **Damage.** Preserve shock-to-fuel conversion. Test clamping it to tank capacity with the exact field marked. Is the current left/right asymmetry desirable? Confirm whether the old armor bypass would matter if this fight were replayed later with armor.
- **Death and rewards.** Should landing a lethal boss hit guarantee survival? Recommend disarming boss attacks on death and resolving same-tick lethal trades in favor of a clear. Separately decide whether escorts stay dangerous during the death animation. Replace accidental 51/50 explosion scoring with an explicit award if Classic scoring may change.
- **Late encounters.** Select sweep pace, cue, damage and escort overlap after testing the timed opening. For the finale, compare gradual descent with a staged advance. Either concept may change. Test the two unused armored variants of the shooting runner as candidates, subject to roster review.
- **Late rewards.** The level-three and level-four rewards were undecided. Armor and the 300 ms reload found in the prototype are test settings. Establish how much protection and ammunition each approach needs. Test a post-finale result screen before adding any lasting reward.
- **Visuals.** Try a rail-mounted defense gun, a semi-realistic environment and stage-specific finishes on recognizable silhouettes. No requirement to retain old sprites. Avoid delaying timing and combat tests for art selection.
- **Platform and ownership.** Start keyboard-first in a responsive browser. Decide whether touch parity is a release gate. Recover source files or permissions for old art and music if considering reuse. Replacement art is allowed. Choose a release license separately.
- **Technology.** Review strict TypeScript and Canvas, 1350 × 600 logical units and a 60 Hz simulation before migration. The clock proof is complete. The implementation is still open.
- **Beyond four.** Wait for the completed loop before choosing arcade mastery, a campaign, drafts or survival. The first low-cost test is a local ghost.

## Decision history

| When | Choice | Basis |
|---|---|---|
| 2026-12-22, Yerevan | Separate remaster and unchanged original | Owner mandate |
| 2026-12-22 | Original SHA on legacy-2022 and research on main | Reversible branch convention chosen for pre-production |
| 2026-12-22 | 60 updates/s and seed 1 for reference experiments | Requested initial baseline and verified complete early-game trace. Actual intended original monitor refresh remains unconfirmed |
| 2026-12-22 | No production rewrite or asset replacement | Owner requested pre-production and review before committing direction |
| 2026-12-22 | Preserve intentional shock-to-fuel recovery | Designer confirmation. [Boss two](BOSSES.md) should still give escape fuel while the field hurts |
| 2026-12-22 | Treat stages three and four as prototypes | Designer confirmed only the first two stages were complete. Preserve the escape opportunity during laser fire as the starting point. Order, damage and late rewards remain open. Descent was an idea only |
| 2026-12-22 | Original assets optional | Designer clarification. Gameplay can be evaluated separately from final graphics |

When a choice is approved, record its date, reason, affected files, rejected alternatives and the evidence needed to reconsider it. Move superseded suggestions out of the active list.
