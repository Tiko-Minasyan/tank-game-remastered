# How the 2022 game actually plays

**Historical baseline only.** For the owner-approved remaster campaign, including new bosses, enemy behaviors, armor progression and Level V, see [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md). The numbers below describe the 2022 source, not final remaster balance.

The reference is [the single original commit](https://github.com/Tiko-Minasyan/tank-game-remastered/tree/legacy-2022). Names below are working descriptions. All measurements use the 1350 × 600 logical canvas at 60 updates/s unless stated. [Numbers and experiments](BALANCING_ANALYSIS.md) and [defects](TECHNICAL_AUDIT.md) are separated from [proposed boss changes](BOSSES.md).

## What makes a run interesting

You defend the **whole bottom edge** with one horizontally moving gun. Even an enemy at the opposite end costs 50 HP if it passes. Lining up a shot, getting out of a firing lane and moving to the next intercept all compete for the same action. You can let a runner pass to finish a boss, but the remaining escorts, waves and projectiles can still kill you during the death animation. This is the most important design decision to preserve.

The second is the way successful shots sustain a run. A wounded player can recover by staying engaged. The third is the pressure of a magazine that refills one shell at a time. Firing the first shell you get back is tempting. Saving a burst for a warning can be the better play.

## Controls, arena and lifecycle

| Input | Observed result |
|---|---|
| Enter on the initial blank canvas | Starts music, one immediately executed frame, a time counter and the first wave timer |
| Left / Right | Instant horizontal velocity, no acceleration, inertia, vertical movement or turret aiming. Both directions tested independently |
| Space | Requests fire while held. Emptying the magazine clears the flag. A new keydown, including OS repeat, can resume fire |
| Shift from stage 2 | Doubles speed while moving and fueled. Depletion resets the multiplier. Holding through depletion can depend on key repeat |
| Enter after loss | Reloads the page. A second press starts the next game |

The player starts at (630,520), 80 × 80. X bounds are checks before movement at −10 and 1280, allowing overhang. A tick calls spawn, move and collide, shoot, current boss routine, draw, then requests another frame. Body contact with an enemy is harmless until it breaches the bottom. AABB tests use strict overlap. Normal fire never intercepts incoming bullets.

On death music pauses, a loss sting plays and a series of explosions covers the hull. Movement and new shots stop, drawing continues. No pause, start text, victory screen, persistence, manual reload, gamepad, touch or volume setting exists. [Input and lifecycle source](original/js/main.js#L1462-L1499).

## Gun, defense and score

- Ten shell slots, stored as highest loaded index 9 down to −1. A 15 × 32 shot starts at player x + 33, y 490 and rises 15 per update. A hit consumes it. A miss resets it offscreen. In-flight slots can be overwritten.
- Recoil lasts 150 ms. Empty starts per-round reload immediately. A partial magazine waits 600 ms after the last accepted shot, then starts the per-round timer. A shot with one or more rounds available can interrupt loading. Initial interval 600 ms, then 450 after boss one. Boss two leaves it there. Boss three contains another −150 ms adjustment.
- Start at 200 HP and zero armor. A normal breach subtracts 50, regular fire 10 or 15, boss rounds 2.5–30 per collision tick. Armor absorbs first, excess reaches HP. The electric field directly subtracts HP. Passive regen precedes the death check. Most boss effects happen later in the tick.
- Every hit on a regular or formation unit adds 3 points even if the unit lives. Boss hits give 1. Every clean miss costs 1 down to zero. Stages 1–3 also award one per death explosion, with an extra 0.6 HP when wounded. The first death routine produces 51 events, the next 50. Boss four's death gives neither bonus. There is no combo or time bonus.
- A normal hit heals 0.3 if wounded, 0.5 at stage 2. At stages 3+ it also restores 0.2 armor if wounded or 0.6 when at full HP. Bosses two and three call heal twice. Recovery and caps have timing edge cases. [Resources](original/js/main.js#L151-L211) · [shooting](original/js/main.js#L1199-L1231).

## Enemy roster

Every regular unit is 70 × 70 except ID 7 at 80 × 70. X is an integer from 0 to 1279 even for the wider vehicle. The next interval depends on the current spawn. Weights are per spawn, before boss overrides.

| ID / image stem | Behavior | Hits | px/s | Stage 1 | Stage 2 | Stage 3 |
|---|---|---:|---:|---:|---:|---:|
| 1 enemy1 | Runner | 1 | 180 | 100% | 40% | 15% |
| 2 enemy1a | Plated runner | 2 | 120 | — | 30% | 25% |
| 3 enemy1b | Heavy runner | 3 | 120 | — | — | 10% |
| 4 enemy2 | Strafe gun | 1 | 240 then 120 sideways | — | 30% | 12% |
| 5 enemy2a | Plated strafe gun | 2 | same | — | — | 8% |
| 6 enemy2b | Heavy strafe gun | 3 | same | — | — | boss 3 only |
| 7 enemy3 | Armed runner | 1 | 120 | — | — | 30% |

Strafe guns descend to the y 200 band, start firing there and settle at 204. They move left first, reverse near boundaries and fire every second for 15. They never breach and can accumulate. Armed runners shoot immediately, then every 1.5 s for 10 while continuing down. Both use 25 × 20 brass shots moving 360 px/s. Only armored enemies get little health bars. Two additional armed-runner images are loaded but never selected.

Stage one rejects an x more than 800 px from the last regular spawn. Formation locations ignore this filter. Regular cooldown is 1.5 s, shortened to 0.8 s after ID 4 or 5 outside a fight. The initial 2000 ms value is overwritten on the first spawn. Stage four has no explicit roster and reuses stale state. [Selection](original/js/main.js#L804-L899) · [movement and contacts](original/js/main.js#L901-L1109).

## Formations and progression

At 14 s, then every 15 s, a sound and 80 × 80 marker warn of a cluster one second ahead. Its left origin is uniform at integer x 100–949. Units are separated by 35 px per row and column with successive rows indented by 17.5. The sprites overlap by design. They look like ID 1, move at 120 px/s, take one hit each and each cost 50 if missed. Three units become six after the second boss. Warnings are suppressed while bosses two or three are alive. A warning already issued still resolves. [Wave generation](original/js/main.js#L213-L249).

| Segment | Entry and behavior | Status |
|---|---|---|
| First approach | Ordinary runners, triangular waves. At 60 s a red warning flashes three times over about 3.9 s | Verified |
| Pursuit | Tracks the gun, speeds up periodically, fires heavy shells once per second. Regular spawns stop. Formations continue | Verified kill |
| Second approach | New boost meter, faster reload and mixed roster. A new clock starts at the end of the first death sequence. Alarm at 90 s on that clock | Verified |
| Twin coils | Alternating guided volleys, moving pull, electric discharge. One ID 5 every 3–7.999 s after the initial inherited cooldown | Verified kill |
| Third approach | Armor, six-unit formations, armed runners and heavier enemies. Clock resets but arrival gate stays shut | Verified, progression blocked |
| Sweep | Six-shot pulses, eight heavy gun escorts per cluster and a lateral laser with a randomly omitted segment | Direct entry only. Damage missing for sweep |
| Final press | Five-round bursts and a slowly descending hull. No defined roster or victory | Direct entry only. Incomplete |

Boss hulls share a 150 × 200 collision box at (600,−5) and a 150 HP green bar. A very thin yellow line represents power, meaningful on the first three. The game keeps rendering the boss while explosions accumulate. [Encounter specification](BOSSES.md) includes timing, counterplay, weaknesses and acceptance tests.

## What to keep

Protect horizontal interception, the response to a one-second wave warning, interruptible shell loading, healing on accurate play and each boss's defining pressure. Keep the original rush of a hard first win. The ability to predict a rhythm matters more than smoothing every mistake. Preserve the historical version exactly on its branch and record intentional departures in Classic. Treat substitute graphics, proposed tactics and all future tuning as open until playtested.
