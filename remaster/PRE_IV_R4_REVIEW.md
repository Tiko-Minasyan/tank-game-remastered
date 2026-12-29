# Foundry R4 · Final polish before Level IV

30 December 2026 · [Owner handoff](../PRE_IV_FINAL_POLISH.md) · [Shipped code](https://github.com/Tiko-Minasyan/tank-game-remastered/commit/d7b1b0e2fefca80e86c64a084c8c6ec53bfcdf2f) · [R3 baseline and shell counts](PRE_IV_R3_REVIEW.md)

Open **index.html** and check for **Foundry / R4**. Use Practice → II Electromagnet to watch the shield fade, III / Foundry + boss to see armed runners, or III Sweeper to try the new openings. The next step is **Level IV design discussion**. No authored IV–V changes. Keep the current I–III rules unless human play reveals a specific issue.

## Four changes

- **Twin Coils.** The [curved shield](src/pass/station.ts) uses a cached lattice of filled 5.3 px radius hexagons. Cells are strongest at the rim to keep the coils, muzzle flashes and enrage lights legible. The entire layer fades linearly with remaining charge and disappears at zero. The existing hit ripple and sparks stay. Still 60 hull, 20 shield, 0.25 shield/s and 18 hull enrage.
- **Armed runner.** The [rusher chassis](src/pass/machines.ts) now carries a [fixed cannon](src/pass/units.ts) above its armor. Short animated jets distinguish cruising from sprinter acceleration. The barrel meets the projectile at the original 69 px from the top and kicks back up to 8 px after discharge. Same 80 × 70 hitbox, 2 px/tick advance, 90-tick shot interval, 6 px/tick rounds and 10 damage before existing modifiers. Shared by every use of the family. No tracking, sprint or spawn changes.
- **Sweeper durability.** Starts at 120 hull. The same 70% and 30% phase gates now trigger at 84 and 36. No extra damage, escorts, or reward changes.
- **Circular barrage.** Sweeper still aligns and fires from the center. [Selection](src/hazards.ts) gives each reachable third of the rail equal probability, then samples a legal crossing in that third. The first and subsequent crossings use this rule independently. The real rotating gap is the only cue.

## Crossing choices for owner review

| Logical field | First offset from center | Later movement from prior opening | Long first move |
|---|---:|---:|---:|
| 1512 × 672 | 60–560 px | 120–220 px | Over 260 px |
| 1350 × 600 | 60–480 px | 120–200 px | Over 200 px |

R3 capped the first offset at 340 px and all offsets at 440. R4 allows follow-ups out to the legal player bounds on a 20 px grid. Shorter steps between rings leave time to read the next rotation and keep even the longest three-move route within a full reserve under a Drainer link. Existing traps limit the connected stretch around center with 12 px clearance for the vehicle center. Two inner traps can still constrain a barrage to the middle. The selector never checks health or performance.

On long first moves the opening rotates toward the chosen flank so the tank can enter the gap as the ring expands. Shorter moves allow either direction unless that would start a tip above the horizon. Four combat random draws per ring preserve the later random stream. Expansion stays at 11 / 12.5 px per tick, spacing at 90 / 80 ticks before preset factors, spin at 0.8–1.2 radians and angular half-widths at 0.26 / 0.235. The 42-tick initial charge, damage, trap launch and barrage suppression rules are unchanged.

## Verification

Build and TypeScript check passed. Fifteen focused checks and four Compact checks passed. Chrome preview showed the shield at 20, 10, 1 and 0 charge, the rusher alongside its armed and plated variants, a firing frame and left, middle and right openings. The comparison used staged frames and was excluded from the published game. No physical phone check or large balance sweep.

[Field fixtures](test/field.test.mjs) align the boss from 22 px off center in fresh Nightmare III practice, at final enrage with no active traps or earlier combat draws. Example rail offsets in pixels relative to center follow. Positive is right. A campaign can consume different draws.

| Seed | Default | Compact |
|---|---|---|
| 5 | −400, −600, −380 | −360, −540, −340 |
| 6 | +60, −80, −300 | +60, −80, −280 |
| 302 | +320, +460, +300 | +280, +400, +200 |
| 1001 | +300, +100, +260 | +280, +100, +240 |
| 2026 | −520, −680, −560 | −460, −600, −480 |
| 7121 | +560, +440, +560 | +480, +600, +440 |

All twelve routes crossed cleanly from center, starting with full fuel, waiting 12 ticks per emission and keeping an artificial Drainer link throughout. [Foundry fixtures](test/foundry.test.mjs) also checked both phases with inner traps. These checks use exact destinations. Human players infer them from the rotating tips, so timing and readability still need human judgment.

The four existing [campaign routes](test/run.test.mjs) ran once each at 60 Hz without retries or controller changes. First losses matched R3 at Easy 2 and Normal 5 on Sweeper, Hard 629 on Twin Coils and Nightmare 302 on Pursuer. Normal 5 scored 1,270 instead of 1,274. Earlier records stay separate under the new `pre-iv-4` and `pre-iv-4-compact` keys. No changes to preferences or retry policy.
