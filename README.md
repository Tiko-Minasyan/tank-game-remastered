# Tank Game Remastered

A revival of Tigran Minasyan's 2022 browser game. One tank moves left and right along the bottom of the screen. Every runner you let through costs a quarter of your starting health. The hardest decision is when to leave a good shot on the boss to intercept a wave.

**Foundry R5 · Pre-IV playtest** · [Download the project](https://github.com/Tiko-Minasyan/tank-game-remastered/archive/refs/heads/main.zip), extract it and open **index.html** in a browser. The remaster runs offline. The [2022 original](original/index.html) lives in its own folder.

[R5 playtest notes and crossing examples](remaster/PRE_IV_R5_REVIEW.md) · The wider 1512 × 672 field is now standard. Add `?seed=5` for a repeatable start or `?seed=5&field=compact` for the old dimensions with separate records. Difficulty, retry policy and sound are remembered.

**Practice → III / Foundry + boss** starts the 90-second approach with boost and shield. **III Sweeper** goes straight to the fight. Watch the left capacitor for a sweep and the right for rings. After enrage, either attack can repeat. The sweep hits 50% harder. Follow the break down to the rail and save boost for the longer jumps between rotating openings. Violet capsules now land independently of your position. Destroy the three-hit Drainers to resume recharge. Both salvaged capacitors show heavy cannon charge after victory.

Look for short orange jets and a forward cannon on the armed runner. It keeps a steady pace. The boost reserve lasts 1.67 seconds at full speed. An empty tank takes 6.67 seconds to refill without interference.

Play four stages through the modular Juggernaut and keep your victory when you enter bossless Level V. **Practice** jumps straight to any boss or Survival with the appropriate upgrades. Try the Sweeper’s moving opening or disable the Juggernaut’s engines before going for the core. Combat difficulty and retry rules are independent.

Move with ← → or A/D, fire with Space, boost with Shift after I and launch a heavy shell with E after III. P or Esc pauses. For touch, turn the device sideways. Slide between arrows to move, use the outer double arrows to boost and hold Fire with your other thumb. The field manual explains each warning.

[Build, test and playtest notes](remaster/README.md) · [Campaign specification](CAMPAIGN_SPEC.md) · [Developer handoff](AGENTS.md)

[Level II design](LEVEL_II_DESIGN.md) · [Previous Twin Coils baseline](remaster/LEVEL_II_REVIEW.md)

**Practice → II / Power Station + boss** starts the whole second level. Choose **II Electromagnet · Twin Coils** for just the fight. The blue honeycomb fades as the shield drains and brightens as the coils recharge it. Watch for the pull and the two discharge markers. Shock costs hull but refills boost.

Twin Coils starts with 60 hull and 20 shield and enrages at 18 hull. [Earlier R2 screenshots and measurements](remaster/PRE_IV_REVIEW.md) document the previous fights.

[Level I handoff](LEVEL_I_DESIGN.md) · [Playtest guide and measurements](remaster/LEVEL_I_REVIEW.md)

On the frozen railway, gold chevrons identify wave units. Wide lines and pincer wings enter in sequence. Level II formations carry no armor. The hardest preset is now Nightmare. The whole squad follows the 480 px placement limit. Watch the engines for a rush, keep a shell for the next escort, and press Enter to skip the transfer after victory.

![North Pass in play, first boss and escort group](remaster/review/north-pass.jpg)

## 2022 game and earlier studies

[Five art directions](ART_DIRECTION.md) · [Original screenshots](research/README.md) · [Decision log and remaining tuning](OPEN_DECISIONS.md) · [Roadmap](ROADMAP.md)

![Red Winter and Ghost Signal in the same nine-second prototype sequence](concepts/motion.gif)

*Double Arc motion study. Red Winter above, Ghost Signal below. Both use identical inputs in the same experimental fight.*

### Play and compare the studies

[Download the project ZIP](https://github.com/Tiko-Minasyan/tank-game-remastered/archive/refs/heads/main.zip), extract it and open **concepts/index.html** for the five full-size illustrations and the original capture. Open **concepts/lab.html** to play a short duel. The gallery and duel work offline. Switch styles during an attack, use ← →, Space and Shift, or the on-screen touch controls. P pauses and R restarts. The duel is a simplified, silent visual experiment.

To run the 2022 game, serve the project root with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/original/. The legacy page requires internet access for jQuery. It starts blank. Press Enter, move with the arrows, fire with Space, and boost with Shift from stage two. After death, Enter reloads and a second press starts the next run. Use a 60 Hz display mode for a closer match to the research baseline.

### Findings about the original

- **Two verified kills in sequence.** A recorded keyboard-only control trace reached stage three at 296.27 s with 871 points and 98.99 HP. Headless Chromium matched the simulation under a controlled clock. [Screens and reproduction](research/README.md)
- **The third boss cannot arrive normally.** The second death path leaves the arrival flag set, HP zero and a counter past its termination condition. The later laser is visual only, the last stage has no defined roster, and defeating boss four leads to an undefined stage five. [Defect register](TECHNICAL_AUDIT.md)
- **Difficulty is real, and some of it depends on the display.** At 60 Hz the first boss shell makes contact in 167 ms. At 240 Hz it takes 42 ms. At 60 Hz the centered dodge needs almost the entire flight. A 600-run controller comparison is evidence of timing sensitivity. It cannot estimate how many people will win. [Math and run table](BALANCING_ANALYSIS.md)
- **The original mechanics are worth preserving.** Keep the battle for firing position, the one-shell reload decision and recovery on successful hits. A six-unit triangular formation can be hit from a shared firing column about 15 px wide. [Rules and enemy table](GAME_DESIGN.md)
- **Only stages one and two were finished.** The designer confirmed that shock restores boost fuel deliberately and that the third boss should briefly stop lasering so the player can cross. The fourth boss’s descent was an early idea. Those studies are historical; the owner now approves the original order, an expanded Sweeper, and a modular descending Juggernaut. [1,040 isolated encounter trials](research/SWEEP.md) compare laser speed, timing, escorts and armor. [Boss plans](BOSSES.md) · [Difficulty experiments](DIFFICULTY.md)
- **What changed in the remaster.** The [playable alpha](remaster/README.md) runs the campaign on a 60 Hz clock independent of display size and frame scheduling. Automated runs now clear all four bosses and enter Survival. Human balance, device testing and final art remain open.

## Five looks at the twin-cannon fight

| Red Winter · print | Cinder Run · pixels |
|---|---|
| [![Red Winter](concepts/paper.png)](concepts/paper.png) | [![Cinder Run](concepts/ember.png)](concepts/ember.png) |
| **Ghost Signal · tactical** | **Iron Delta · industrial** |
| [![Ghost Signal](concepts/signal.png)](concepts/signal.png) | [![Iron Delta](concepts/foundry.png)](concepts/foundry.png) |
| **Tidepool · amphibious** | **2022 game · captured in Chromium** |
| [![Tidepool](concepts/reef.png)](concepts/reef.png) | [![Original field](research/screens/discharge.jpg)](research/screens/discharge.jpg) |

The paintings contain illustrative HUD values and exaggerated scale. Refer to the rules and measured hitboxes before implementing art. No generated scene has replaced a legacy asset.

## Verification and handoff

For the remaster use Node 24 and run `cd remaster && npm ci && npm test && npm run build`. Commit the regenerated remaster page with source changes. [Reproduction instructions](remaster/README.md) cover the full campaign and browser checks.

From the repository root, run `node research/tools/check.cjs` for the original numerical, replay and internal-link checks. See [the lab](research/README.md) for Chromium, media analysis, assumptions and raw data. [AGENTS.md](AGENTS.md) is the developer handoff. [OPEN_DECISIONS.md](OPEN_DECISIONS.md) distinguishes owner choices from suggested defaults.

The remaster preserves original commit [69b1adf](https://github.com/Tiko-Minasyan/tank-game-remastered/commit/69b1adf35ce6969272bd10e119ecc8286c032762) on [legacy-2022](https://github.com/Tiko-Minasyan/tank-game-remastered/tree/legacy-2022). A one-time [import job](https://github.com/Tiko-Minasyan/tank-game-remastered/actions/runs/50910592808) merged that history into the new repository and was removed. The resulting baseline tree was `394bf6567244e0f5ce44a891dbe681a462a90a4d`. The [original repository](https://github.com/Tiko-Minasyan/tank-game) remains separate.

Owner review of Foundry R5, hardware refresh-rate tests, audio listening and release clearance remain open. Historical assets have incomplete provenance. See [the asset review](ART_DIRECTION.md) before distribution.
