# Architecture decision proposal

**Alpha 0.1 implementation.** The [campaign specification](CAMPAIGN_SPEC.md) drives the separate [remaster](remaster/README.md). Strict TypeScript runs headlessly in Node 24 and as an esbuild bundle in the browser. Canvas 2D draws the 1350 × 600 field with a DOM HUD. The runtime needs no framework or server. `src/game.ts` owns the tick and explicit lifecycle. `src/clock.ts` spends integer time credits with a 100 ms cap. The two seed streams belong to the world. Rendering and Web Audio consume its state and event list. The [test notes](remaster/README.md) describe the results and differences from the proposal below.

**Original engineering proposal.** The following design notes and 2022 adapter measurements explain the tradeoffs. The alpha groups responsibilities in flat modules and uses esbuild directly for a reproducible offline file. Features such as an in-game replay recorder, reduced-motion toggle and gamepad support remain future work.

## Alternatives tested against this game's requirements

| Choice | What it buys here | Cost and decision trigger |
|---|---|---|
| Canvas 2D and TypeScript | Existing 2D sprites and rectangles map directly. Easy to audit tick order, run Node tests and keep the original coordinate system. | Own input, scaling, lifecycle, batching and effects. First choice while the scene is small. Profile decoded art and the charged field before optimizing. |
| [PixiJS](https://pixijs.com/guides/components/renderers/) as a rendering adapter | GPU sprite batching, texture management and richer effects without surrendering simulation timing. | More initialization, resource management and renderer-specific tests. Try if profiling identifies a draw bottleneck or if the chosen art depends on shaders. |
| [Phaser](https://docs.phaser.io/api-documentation/4.2.0/class/physics-arcade-arcadephysics) with its scene tooling | Asset, scene and arcade collision conveniences are attractive for a larger campaign with many different screens. | A second lifecycle and physics system can obscure the order-dependent breach, shot and damage rules. Reconsider if content, scene authoring or tooling dominates engineering time. Keep game rules independently testable even then. |

This is a fit assessment from source requirements and framework documentation. No comparative GPU benchmark was run. No server, database, account system, rigid-body solver, full entity-component framework or networking layer is needed for this phase.

## Clock experiment

[Executable clock](research/tools/clock.cjs) · [Recorded output](research/results/clock.json). Run `node research/tools/clock.cjs`. The test decouples synthetic display timestamps from the legacy adapter. At 30, 60, 120, 144 and 240 Hz the 17,776-step winning input trace produced the same 297 sampled state vectors, including score 871 and HP 98.99. It also verifies a five-second pause with no catch-up and a 500 ms foreground stall capped at six steps. This establishes scheduling feasibility. The adapter still uses the original rules and invokes legacy draw mutations on simulation ticks. It does not measure display performance or prove a migration correct.

Use integer simulation ticks at 60 Hz. One 150 ms recoil is 9 ticks, 600 ms is 36, 450 ms is 27, 300 ms is 18. Accumulate elapsed microseconds × 60. Spend 1,000,000 units per update. Interpolate only the visual positions of moving objects between snapshots. Use the current state for warning boundaries, deaths and input feedback. At 30 Hz, most frames advance twice. At 240 Hz most frames render between updates. Variable-delta integration alone would change collision and power thresholds.

Pause explicitly on hidden or lost focus, clear keys and suspend audio. On return reset the time origin and request resume. Treat the 100 ms foreground cap as a proposal. Log dropped time and consider auto-pausing longer stalls in scored runs. Never run a wall-clock formation timer alongside a paused world.

## Boundaries and data

| Proposed area | Owns | Must stay out |
|---|---|---|
| sim/world | Seed, tick, phase, stage, score, resources, stable IDs and compact arrays | Images, wall clock, DOM, storage |
| sim/player | Intent, immediate horizontal movement, fuel, magazine and independent active rounds | Browser key repeat, audio playback |
| sim/encounters | Stage schedule, boss states, spawns, formation offsets, hazards and warnings | Sprite measurements, timers outside simulation |
| sim/contacts | Rectangle and field query, contact events and damage resolver | Rendering, array splices in nested loops |
| content | Typed unit and shot definitions, attack offsets, timelines and versioned difficulty overrides | Arbitrary executable data or a new scripting language |
| presentation | Camera fit, HUD, Canvas drawing, particles, animations, audio and reduced motion | Rule mutations, gameplay random stream |
| platform | Keyboard, touch, optional gamepad, visibility, asset decode and storage adapters | Direct changes to actor HP or boss progression |
| tests | Replay input, fixtures, graph transitions, snapshots and randomized invariants | Dependence on a particular display or GPU |

Use small plain records with behavior functions. One shared TankDefinition holds silhouette ID, body rectangle, hit count, movement and optional firing pattern. A Projectile stores owner, ID, position, collision dimensions, velocity, tracking policy, lifetime and contact rule. Magazine slots count ammunition only. A scheduled attack belongs to a run ID and encounter ID. A WavePlan contains spawn tick, warning tick, origin, offsets and optional pressure budget. Validate missing IDs, out-of-range positions, interval order and unreachable phases at load. No full ECS is necessary.

A replay stores rule version, configuration version, seed and input edges by tick. Maintain separate random streams for spawns, combat choices and presentation. Legacy consumed one stream for all of them. During extraction, record nuisance draws or feed a recorded spawn schedule so an art change cannot masquerade as balance drift. Keep the original RNG mode only in the lab. Independent streams will intentionally change some seed sequences.

## Update and lifecycle

Start by matching the legacy order. For the first clean version, approve changes to simultaneous events explicitly.

1. Consume input edges and due events in deterministic ID order. Apply scheduled entries and create queued enemies.
2. Update movement, tracking, resource timers and active shots from the tick start. Test normal and wave contacts, then player damage. Preserve the old firing and boss-update boundary in parity tests.
3. Accumulate damage and score once per valid contact. Mark destroyed actors and projectiles. Decide the last-shell versus breach tie centrally. Compact collections after resolution. Keep strict rectangle overlap for compatibility, then test swept rectangles where a shot can skip a thin target.
4. Advance the gun, boss and power state. Route all damage including field damage to one resolver after recording the legacy exception. Emit a single outcome for the tick. Explicitly define the tie rule for lethal trades.
5. Produce a render snapshot plus effects such as ShellLoaded, AlarmStarted, EnemyHit and PhaseEntered. Audio may drop a cue without altering the world. A read-only render must be safe to call zero, one or ten times between steps.

Run lifecycle is **Boot → Ready → Approach → Alarm → Fight → Defeat sequence → Next approach or Campaign victory → Level V survival → Results**. Campaign victory is a persistent outcome distinct from the survival result. Pause overlays a live state. Loss follows the selected independent retry policy (respawn, stage rollback, limited stage rollback, or global reset); endless termination is tracked separately. Restart creates new state instead of reloading the document. Boss states are a tagged union of patrol, windup, attack, recovery and defeated, extended for edge seek and sweep. Each transition has a deadline, enter actions and exit cleanup. Create fresh encounter state from its definition. Explicitly whitelist persistent HP, armor, fuel, ammo and score. Support enemies during a death sequence only if the agreed rule allows them. No dangling callback is allowed to unlock an unplanned stage; Level V must begin only by an explicit successful core defeat/campaign-clear transition.

## Presentation and input

Preserve a 1350 × 600 logical playfield. Fit it using the smaller viewport scale and center it. Give the HUD reserved space outside the arena for the first prototype. Keep game coordinates independent of pixel ratio, scale the backing buffer to available device pixels with a tested cap, and letterbox without cropping. Check 390 × 844 portrait, landscape mobile, 1280 × 720, 1366 × 768, 1920 × 1080 and 4K. Fitting a field into portrait can make it too small. Offer landscape guidance rather than silently changing travel distances.

Map arrows, Space and Shift into left, right, fire and boost state. Add the independent explosive special action/button once unlocked. Capture only when gameplay has focus. Treat held fire and exhaustion explicitly, independent of OS repeat. Touch uses separate left/right, fire and boost pointers with cancellation on lost capture. Prototype simultaneous operation before committing to a mobile release. Validate keyboard access to menus and touch targets on hardware.

Load a versioned manifest with frame bounds, pivots, cue IDs and source rights. Use decoded assets or labeled substitutions and an explicit retry path. Build animation timelines for treads, compression, muzzle flash, hit stop and destruction. Hit stop must never change simulation time unless designed as a rule. Cache the field, size sprites to use, pool particles only after profiling. Use one gesture-unlocked audio context with music, alerts, effects and player buses. Avoid scheduling cues twice during interpolated frames.

## Migration sequence and exit criteria

1. Freeze reference traces and bug fixtures. Keep the legacy loader and lab intact. Write the expected deltas for every bug fix.
2. Approve an art slice and the visual contract for dimensions, pivots, hazard extents and pacing. Compare the same scene at speed and on a small display.
3. Introduce strict TypeScript incrementally in a separate source directory. Extract the clock, input and typed world. Get the first approach matching before porting bosses.
4. Separate shots, contacts and resource rules. Add unit cases for magazine reuse, mirrored boost, overlap, simultaneous kills, death during charge, stalled RAF and render purity. Checkpoint behavior before changing rules.
5. Migrate both playable fights, repair transitions, author shared enemy/hazard systems, complete Sweeper/Juggernaut, add explicit campaign clear, Level V pressure and retry/score policies. Verify [campaign gates](CAMPAIGN_SPEC.md) and [implementation roadmap](ROADMAP.md).
6. Run the reference graph in CI, test against real browsers, profile at original and scaled resolution, and use a release asset manifest. No requirement to publish from CI.

Hard-to-reverse choices include logical aspect ratio, art grid, input semantics, event order and replay format. Defer engine lock-in, native wrappers and online play. A tick-indexed local input stream makes a future replay ghost or remote prototype possible. It does not itself provide secure multiplayer, cross-runtime determinism or an authoritative score service.
