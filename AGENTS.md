# Continuing Tank Game Remastered

The owner developed the original game while learning JavaScript. Its high skill ceiling, horizontal interception and difficult boss beats are deliberate. The goal is to finish that original game through boss four, then add difficulty settings and evaluate expansion.

## Start here

1. Confirm the working repository is Tiko-Minasyan/tank-game-remastered. The original Tiko-Minasyan/tank-game is read-only for this project. Never push there. Keep the legacy-2022 branch at 69b1adf35ce6969272bd10e119ecc8286c032762.
2. Read README.md, OPEN_DECISIONS.md and ROADMAP.md. Use GAME_DESIGN.md for existing rules, TECHNICAL_AUDIT.md for defects and BALANCING_ANALYSIS.md for measured results. BOSSES.md, DIFFICULTY.md and ARCHITECTURE.md contain proposals.
3. Pre-production is complete up to the documented limitations. Read research/SWEEP.md before discussing encounter order or difficulty. Preserve the deliberate shock-to-fuel effect and test the timed laser crossing. Only stages one and two were completed. Late rewards remain open and the art can change. Major gameplay changes, a full port, a permanent art direction and public release are pending review. Small experiments belong outside the original runtime.
4. Check git status and current commits before editing. Preserve other contributors' work. Keep code changes in narrow, reviewable commits. Update affected findings, tests and decision records as the project evolves.

## Useful commands

- `python3 -m http.server 8000 --bind 127.0.0.1` from the root. Open / for the old game, /concepts/ to compare art and /concepts/lab.html for an experimental duel. The legacy page starts blank. Press Enter and use arrows, Space and later Shift. The original requires jQuery from the Google CDN.
- `node research/tools/check.cjs` checks deterministic results, contract tests and local links. See research/README.md for individual commands. The original simulation adapter requires the exact JS blob. Use a separate checkout for these tests after migration. Never treat a forced late-boss fixture as an end-to-end win.
- `git diff --exit-code origin/legacy-2022 -- index.html js img sounds .vscode` verifies baseline parity during pre-production. It is historical evidence, not a ban on future approved remaster changes.

## Engineering rules for this phase

Keep measurements distinct from recommendations. Annotate controlled initial state, seeds, input pacing, clock assumptions and test limitations. Preserve a 60 Hz reference and test other render rates. Treat ammunition, score and health as gameplay rules. Record intended deviations when a bug fix changes the replay. Review new mechanics against actual play, synthetic tests and their visual cues. A bot failure alone is not evidence of impossibility.

Do not infer publication rights from the presence of legacy files. Maintain an asset ledger for replacements. Keep the animated study separate from production balance. Use the repository for decisions and reproducible evidence so future work does not depend on a specific chat or model.
