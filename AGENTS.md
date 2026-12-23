# Continuing Tank Game Remastered

The owner developed the original game while learning JavaScript. Its high skill ceiling, horizontal interception and difficult boss beats are deliberate. The owner has now approved the four-boss campaign design and explicitly requested implementation to begin in the original development chat. The fifth stage is a bossless escalating survival segment, not another authored level.

## Start here

1. Confirm the working repository is Tiko-Minasyan/tank-game-remastered. The original Tiko-Minasyan/tank-game is read-only for this project. Never push there. Keep the legacy-2022 branch at 69b1adf35ce6969272bd10e119ecc8286c032762.
2. **Read [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md) FIRST.** It is the owner-approved creative specification dated 2026-12-22. Then read [ROADMAP.md](ROADMAP.md), [OPEN_DECISIONS.md](OPEN_DECISIONS.md), and [README.md](README.md). Read [the implementation and test notes](remaster/README.md) before changing the playable alpha. The order is Pursuer → Electromagnet → Sweeper → modular Juggernaut → bossless endless Level V. Preserve intentional shock-to-fuel conversion, the moving laser escape, all four rewards and the fixed 60 Hz field.
   **Current build** · [Pressure](remaster/PLAYTEST_II_REVIEW.md) implements [the playtest corrections](PLAYTEST_II_FOLLOWUP.md). Read both before tuning. The 1350 × 600 trial is the default. The wider field is a separate comparison. Keep [Level II](LEVEL_II_DESIGN.md) and [Level I](LEVEL_I_DESIGN.md) as underlying design references. Wait for owner review before authored III–V changes. Keep bot work small.
3. Use [GAME_DESIGN.md](GAME_DESIGN.md) for original rules, [TECHNICAL_AUDIT.md](TECHNICAL_AUDIT.md) for defects, [BALANCING_ANALYSIS.md](BALANCING_ANALYSIS.md) for measurements and [BOSSES.md](BOSSES.md), [DIFFICULTY.md](DIFFICULTY.md), [research/SWEEP.md](research/SWEEP.md) for historical experiments and tuning evidence. These documents do not override the approved specification. [ARCHITECTURE.md](ARCHITECTURE.md) contains the proposed fixed-step strict TypeScript/Canvas implementation path. [ART_DIRECTION.md](ART_DIRECTION.md) provides candidate graphics, not a required art selection. Only stages one and two were originally complete.
4. Check git status and current commits before editing. Preserve other contributors' work. Keep implementation changes in narrow, reviewable commits, in the remaster production path, separate from legacy runtime and isolated research. Update affected tests and decision records. Work under `remaster/src/`. Rebuild and commit `remaster/index.html` with changes to the shipped game. Keep `dist/` and `node_modules/` out of git. Check the four clear fixtures and log intentional balance changes. Never edit gameplay solely to get a bot through a test.

## Useful commands

- Open `index.html` at the root to play. Practice includes the Power Station approach or boss alone. For a seed append `?seed=5`. Use Practice for isolated checks only.
- `cd remaster && npm ci && npm test && npm run build` with Node 24. From there, run `python test/ui.py` and `python test/pressure.py` with Python Playwright and Chromium installed. See the review for the current replay outcomes. The historical strict win checks in `node --test test/clear-routes.mjs` have three known losses.
- Keep bot work small by owner request. Prefer the focused `node --test test/pressure.test.mjs test/field.test.mjs` inside remaster and the standard fixtures at release. Reserve large balance sweeps and long captures for an explicit request.

- `python3 -m http.server 8000 --bind 127.0.0.1` from the root. Open / for the remaster, /original/ for the old game, /concepts/ to compare art and /concepts/lab.html for an experimental duel. The legacy page starts blank. Press Enter and use arrows, Space and later Shift. The original requires jQuery from the Google CDN.
- `node research/tools/check.cjs` checks deterministic results, contract tests and local links. See research/README.md for individual commands. The original simulation adapter requires the exact JS blob. Use a separate checkout for these tests after migration. Never treat a forced late-boss fixture as an end-to-end win.
- `git diff --exit-code origin/legacy-2022 HEAD:original` verifies the entire preserved game. The root index.html forwards to remaster/index.html with query and hash intact.

## Engineering rules

Keep measurements distinct from recommendations. Annotate controlled initial state, seeds, input pacing, clock assumptions and test limitations. Preserve a 60 Hz reference and test other render rates. Treat ammunition, score and health as gameplay rules. Record intended deviations when a bug fix changes the replay. Review new mechanics against actual play, synthetic tests and their visual cues. A bot failure alone is not evidence of impossibility. Campaign recoverable damage can be deliberate; Level V must ultimately overwhelm rather than remain indefinitely sustainable.

Do not infer publication rights from the presence of legacy files. Maintain an asset ledger for replacements. Keep the animated study separate from production balance. Use the repository for decisions and reproducible evidence so future work does not depend on a specific chat or model.
