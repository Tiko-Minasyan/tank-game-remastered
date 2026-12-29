# Art direction review

**[Foundry R5](remaster/PRE_IV_R5_REVIEW.md), 2026-12-30.** Five illuminated strips and a full-charge glow show the next special on the physical packs. Left tracks the sweep and right tracks rings. Both turn cyan and follow heavy cannon recharge after salvage. The charging ring previews the rotating tips on the emitter. No ground hint or new external assets.

**[Foundry R4](remaster/PRE_IV_R4_REVIEW.md), 2026-12-30.** The shield uses a cached Canvas honeycomb clipped to the coil envelope. The armed runner shares the existing rusher art and adds animated jets, a fixed recoil mount and a forward barrel over its armor. No new external assets.

**Foundry R3, 2026-12-29.** [Implementation notes](remaster/PRE_IV_R3_REVIEW.md) cover the rotating Drainer plate collar, violet trap capsule and laser capacitors. [Transfer](remaster/src/pass/transfer.ts) draws the same copper contacts, yellow tab and energy stack on each pack throughout acquisition. [Rendering](remaster/src/render.ts) uses the actual capsule trajectory. All additions use original Canvas geometry and existing sound effects. No new external assets or license changes.

**Foundry R2, 2026-12-27.** [Earlier images and behavior](remaster/PRE_IV_REVIEW.md). The same Pursuer hardware draws during entry and salvage. The coils power a cyan envelope. Drainer armor and sniper treads use the existing Canvas primitives. Physical openings replace rail projections. Screen feedback uses blue for shield and red for hull. The beam cutoff reuses a zap sample. No new external assets or license changes.

**Foundry, 2026-12-24.** [Gameplay captures](remaster/LEVEL_III_REVIEW.md) show the new furnace deck, Sweeper, launcher, Drainer, armed runner, chevrons and energy effects. Original Canvas geometry lives in [art.ts](remaster/src/art.ts), [render.ts](remaster/src/render.ts) and [pass](remaster/src/pass). The team can edit these directly. No new third-party imagery, samples or fonts. [Cue mapping](remaster/src/cues.ts) reuses existing effects. Captures are internal review material with the same clearance status as the build.

**Earlier December 24 build.** [Pressure screenshots and asset notes](remaster/PLAYTEST_II_REVIEW.md) show the shared tracked gunner, fitted armor, runner payloads and short pulses. The pass adds procedural Canvas drawing and reuses existing media.

**Temporary alpha assets.** The [playable game](remaster/README.md) uses a rail-mounted vehicle, stage-specific field treatments and shared hazard colors. The [title illustration](remaster/art/bastion.webp) was generated for this project and converted to WebP. It appears only in the menu. [Canvas artwork](remaster/src/art.ts), [drawing and effects](remaster/src/render.ts) and [sample-based audio](remaster/src/audio.ts) are provisional. The [North Pass ledger](remaster/LEVEL_I_REVIEW.md#visuals-sound-and-recording) identifies the Whiteout assets reused, new generated textures, music, effects and replay capture. The [Power Station ledger](remaster/LEVEL_II_REVIEW.md#assets-and-reproduction) covers Twin Coils, station music and electrical cues. The Latin 800 face of Barlow Condensed comes from `@fontsource/barlow-condensed` 5.2.5. The build embeds its OFL text. No legacy images, sounds or gallery illustrations ship in the portable build. Revisit art, visual accessibility, listening levels and release rights before distribution.

The [approved design](CAMPAIGN_SPEC.md) calls for visible armor tiers, sniper locks, rocket radii, drainer beams, phase changes and fortress power states. Review those indicators during motion with sound off before refining individual sprites.

**Owner review.** The Whiteout treatment is being tried in the first playable level. The final art direction is open. Explore a slightly realistic treatment, a horizontally mounted gun and changing stage environments or enemy art with stable silhouettes. Original assets are optional. Temporary graphics can support the boss comparison. Keep identical hitboxes and a common visual language for hazards across environments.

**Initial art recommendation — Red Winter.** A blue hull on pale ground is easy to locate while looking at the boss. The two-tone printing technique can carry warning shapes, readable tread counts and clear shot ownership across all four stages. It gives a small team an achievable visual identity. The runner-up is **Cinder Run** for a more traditional arcade feel. No style has been adopted.

[Open the local gallery source](concepts/index.html) · [Duel prototype source](concepts/lab.html) · [Original screenshots](research/README.md). Download the repository and open the gallery locally to switch between full-resolution concepts, or scroll here. These are five original AI-generated art studies, all 1881 × 836. They share the second boss encounter brief. They are not captures of a working remaster. Counts, weapon paths, angled turrets, shield labels, relative sizes, the silhouette of the danger area and HUD values are illustrative. Use the [rules](GAME_DESIGN.md) when implementing.

## Motion first

![Red Winter above Ghost Signal, same movement and threats](concepts/motion.gif)

The [Double Arc](concepts/lab.html) study draws two original procedural treatments of one fight. Both halves above use the same game state. Play locally with arrows, Shift and Space, or touch the controls. P pauses, R restarts. Switch palettes without resetting. The demo runs a short 42-hit duel with a locked 330 px strip, clamped fuel, simplified adds, fixed 60 Hz simulation and different damage and timings. It omits audio and the original pull. It tests readability only. Its simplified geometry is a sketch of the visual language. The nine-second GIF shows one cycle at 12 samples/s. The interactive duel continues.

## Five proposals

### Red Winter

![Print study on a frozen lake](concepts/paper.png)

Screen-printed tanks on a pale frozen lake. Ink limits force decisions about who owns each mark. The visual weight of the plow tells you it can take a hit. Dotted tracks help convey approach without animating the whole ground. Reserve blue for the player and red for active threats. Avoid the concept's red HP fill for friendly health. Reduce bright snow for night play and keep hatch marks away from shots. Terrain variants could use salt flats, faded maps and concrete with the same value structure. Medium art cost, good scaling, good fit with single-axis movement.

### Cinder Run

![Pixel furnace study](concepts/ember.png)

The boss reads as a machine under pressure. Each glowing furnace could go through cold, charging and release frames. Very clear blue player, good small silhouettes. Fire, vents, warning and incoming fire all compete in orange. Darken the lava significantly and reserve hot white cores for live rounds. Flame plumes must respect the original field boundary. Pixel art requires a consistent grid, a clean plan for scaling the non-integer 1350-wide world and hand-authored animation. Medium to high cost, high arcade appeal, moderate expansion cost per biome.

### Ghost Signal

![Phosphor tactical display study](concepts/signal.png)

The cleanest place to test the boss mechanics. A dim grid provides a stable reference for tracking, while solid dots distinguish shots from dashed predictions. The field risks looking like two narrow lasers. Thin hull lines disappear at phone scale and a full game needs more variation than a single tactical overlay. Keep contour density low and filled shapes underneath outlines. Low production cost at prototype fidelity, medium cost for polished effects. Strong alternate accessibility or training presentation after validation.

### Iron Delta

![Concrete spillway and industrial armor study](concepts/foundry.png)

Heavy hardware makes recoil and boss entrances convincing. Use manufacturing details such as coil geometry and striped plows sparingly. Orange fire over sunlit concrete and long thick shadows reduce clarity. Edge scenery appears to block movement despite the full-width rail. Reserve margins outside the logical arena and reduce local contrast. High art, animation and variant cost. Strong industrial tone if the project gains dedicated art capacity.

### Tidepool

![Amphibious arcade study](concepts/reef.png)

The most radical reinterpretation. Wakes convey speed and a claw-shaped coil housing gives the second boss character. Surf foam can hide shots. A watery environment also suggests free steering, and readers may infer torpedoes and multiple weapons from the mock HUD. Reintroduce the constrained lane with an amphibious causeway and strip out the extra equipment. High effects and environment cost. Strong candidate for a later standalone setting if the fiction changes.

## How to choose

| Question | Red Winter | Cinder Run | Ghost Signal | Iron Delta | Tidepool |
|---|---|---|---|---|---|
| Locate the player in peripheral vision | Strong | Strong | Strong at desktop size | Fair | Fair |
| Separate live threats from floor | Strong | Needs cooler floor | Strong with thicker marks | Needs simplification | Needs calmer water |
| Communicate boss identity | Distinct print shapes | Expressive machines | Needs varied large shapes | Strong hardware | Strong character |
| Match defensive rail | Strong | Strong | Strong | Strong if margins clear | Needs visual explanation |
| Grow to four themes | Reuse inks and materials | New tile sets | Risk of repetition | New surfaces and lighting | New environments and wakes |

These judgments are design hypotheses. Compare at full width and 600 CSS pixels on the same recorded input. Ask testers where a wave will land, which tank strafes, which mark is tracking, and how far they must move before the field activates. Record mistakes and reaction times. Repeat with sound off, in grayscale and in reduced-flash mode. Do a third test after five minutes of continuous play to catch eye fatigue.

## Audit of the original

![Original electric field](research/screens/discharge.jpg)

- **Player and enemies.** The teal 256² player uses a dark outline and small turret. Hit size is 80². The red dynamite runner and blue gunner are strong concepts. The armed runner looks almost like a regular runner at 70 px. Colors change with upgrades and the faction distinction weakens. Preserve the silhouette logic. Use chevrons for rammers, outboard cannons for strafers and a conspicuous center barrel with a fuse for armed runners. Add one visible armor plate per additional hit, with individual damage stages.
- **Boss hierarchy.** The four red sprites at roughly 143 × 177–221 share a 150 × 200 box. Keep their single barrel, coil pair, pointed nose and large drum. In new art the vulnerable silhouette must be traceable. Allow decorative protrusions only with consistent treatment. The concept paintings exaggerate boss size. Re-test at original collision size first. Avoid covering score like the third fixture does.
- **Projectiles.** Small brass shots are narrow after transparent padding and stretch. The 25 × 20 regular bullet shares the same 450 × 900 source as boss four's 40² round. The thin bright beam is far narrower than its rectangle. Set a dark outline, directional tip and visible core. Blue pill for outgoing, vermilion triangle for hostile, paired fins for guided. Show field extent on the rail, independent of noisy sparks.
- **Field and HUD.** Grass from 225² is stretched across the whole arena. The ammo box covers lanes in the upper left, the HP strip can obscure the player, and the 2 px power line is tiny. Use an outer status rail for hull, armor, ten discrete shells, next-shell fill, boost, score and time. Use a boss bar with power ticks for upcoming transitions. One warning should bracket the whole formation width with a countdown. For the third stage, show the six-unit footprint. Replace full-strength flashing with a limited pulse and fade option.
- **Feedback.** Preserve the alarm, miss cue, per-shell clicks and chain detonation. Use short distinct sounds for impact, armor break, shell loaded and empty fire. A moving tank needs tread cycles and dust or ink flecks. Anticipation before fire, a two-tick recoil and a short contact flash can sell weight without moving the collision box. Explosion art should decay behind live threats. Keep a quiet zone over the player's gun.
- **Unused and oversized.** The 622 × 800 bosses sheet is absent from runtime references. enemy3a and enemy3b load but never spawn. The 2400² warning consumes about 22 MiB in a nominal RGBA buffer by itself. All 28 images total ~59.2 MiB if fully decoded once, before GPU duplication. This is a dimensional estimate, not a heap measurement. Save new source masters separately, export near display resolution and profile.

## Sound and provenance

[Full inventory of 28 images and 14 sounds](research/results/assets.json). All audio was decoded for duration and level analysis. Values are pre-mix dBFS means, not perceived loudness. Playback was muted in the test environment. A listening pass on speakers and headphones is outstanding.

| Source | Seconds | Mean dBFS | Role and action |
|---|---:|---:|---|
| music1.mp3 | 213.84 | −10.7 | Looped at .5. Keep tempo role, source unknown |
| shoot.mp3 | 2.07 | −19.4 | Player fire at .25. Metadata lead below |
| reload.mp3 | .60 | −29.0 | Per-shell click at .8. Check masked transients |
| miss.wav | .82 | −16.3 | At .1, soft error feedback |
| explosion.wav | .57 | −4.5 | At .7, peaks at 0. Repeated restarts dominate |
| damaged.mp3 | 1.37 | −15.7 | Hit and player loss chain |
| damagedBoss2.wav | .39 | −16.8 | Electrical feedback |
| wave.wav | 2.29 | −29.2 | Important warning under a much louder music bed |
| bossComing.wav | 3.98 | −14.4 | Roughly matches alarm duration |
| boss4Shoot.wav | 1.46 | −18.5 | Reused by first and fourth bosses |
| boss2Shoot.mp3 | .50 | −17.1 | Reused by second and third bosses |
| boss2Charge.wav | 10.00 | −11.7 | Typically interrupted at ~3.33 s |
| boss2Super.wav | 2.98 | −16.4 | Field, interrupted after ~2.5 s |
| lose.wav | 8.00 | −22.0 | Loss sting, editing metadata dated 2010 |

Start with priority buses for warnings, player, enemy, effects and music. Duck music briefly during a warning, cap simultaneous explosion voices and schedule one-shot cues on phase entry. Test ten consecutive reloads and a full death sequence. Keep cue timing even in muted mode with visual equivalents.

**Release gate.** The source tree contains no license file, attribution ledger or original receipts. The 2022 commit bundles everything together. Image metadata includes editing tools, which do not identify authors. The firing sound contains Fesliyan Studios tags and “medium indoor gunshots” project metadata. The [provider's sound effect terms](https://www.fesliyanstudios.com/sound-effects-policy) describe in-project use including games and restrict standalone reposting. They do not establish the exact file's origin, terms at acquisition or music rights. Check the source copy and packaging with the owner. The [jQuery license](https://jquery.com/license/) is separate. Use native input in the remaster. No reliable author or license was established for the other thirteen audio files or any legacy artwork. Keep them for reference, obtain evidence or replace before a release. No release license has been selected.

For each replacement record filename, creator, creation method, exact source URL or original working file, acquisition date, permission or license version, modifications, required credit and release status. Generated concept images are pre-production references. Build an owned sprite set after the direction is approved.
