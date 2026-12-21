# Owner review

Decisions are open unless the owner explicitly records approval. The current source of truth for historical behavior is the preserved branch. The defaults below are recommendations.

## Resolve before the next slice

| Decision | Suggested first test | What changes if declined |
|---|---|---|
| Which world should feel like the sequel? | Red Winter with a navy hero and vermilion threats. Compare Cinder Run at the same scale. Try the [motion study](concepts/lab.html) for readability. | If keeping the original colorful armor is central, start with the pixel direction and a quieter arena instead |
| What does Classic preserve? | Preserve the 60 Hz movement, one-second rhythm, original ammo demand, warning periods and healing incentives. Fix clock, input, projectile reuse and transition defects. Keep exact bugs accessible in legacy only. | If a historical quirk is deliberate, mark it as a tested rule in Classic before porting |

## Resolve before coding the affected rule

- **Input.** Should an empty magazine resume automatically on the first refill while Space is held? Recommend yes, with a visible next-shell pip. Compare the current key-repeat behavior. Define whether Shift automatically resumes after exhaustion or waits for release.
- **Fairness.** Is an occasional unavoidable 50 HP leak acceptable in a long run? Recommend rejecting forced lethal overlaps in all modes and keeping some recoverable tactical sacrifices in Classic. A no-breach medal needs stricter seed selection.
- **Damage.** Preserve the second boss's asymmetric field and damage-to-fuel conversion? Recommend bounded compensation and an exact telegraph. Confirm whether the old armor bypass would matter if this fight were replayed later with armor.
- **Death and rewards.** Should landing a lethal boss hit guarantee survival? Recommend disarming boss attacks on death and resolving same-tick lethal trades in favor of a clear. Separately decide whether escorts stay dangerous during the death animation. Replace accidental 51/50 explosion scoring with an explicit award if Classic scoring may change.
- **Late encounters.** Confirm the third laser was intended as a gap to cross, the desired pulse damage behavior, and whether the last boss was meant to advance. Test timed openings, then the proposed stepped descent. No past revision records their intended endings.
- **Platform and ownership.** Start keyboard-first in a responsive browser. Decide whether touch parity is a release gate. Recover source files or permissions for old art and music before budgeting replacements. Choose a release license separately.
- **Technology.** Review strict TypeScript and Canvas, 1350 × 600 logical units and a 60 Hz simulation before migration. The clock proof is complete. The implementation is still open.
- **Beyond four.** Wait for the completed loop before choosing arcade mastery, a campaign, drafts or survival. The first low-cost test is a local ghost.

## Decision history

| When | Choice | Basis |
|---|---|---|
| 2026-12-22, Yerevan | Separate remaster and unchanged original | Owner mandate |
| 2026-12-22 | Original SHA on legacy-2022 and research on main | Reversible branch convention chosen for pre-production |
| 2026-12-22 | 60 updates/s and seed 1 for reference experiments | Requested initial baseline and verified complete early-game trace. Actual intended original monitor refresh remains unconfirmed |
| 2026-12-22 | No production rewrite or asset replacement | Owner requested pre-production and review before committing direction |

When a choice is approved, record its date, reason, affected files, rejected alternatives and the evidence needed to reconsider it. Move superseded suggestions out of the active list.

