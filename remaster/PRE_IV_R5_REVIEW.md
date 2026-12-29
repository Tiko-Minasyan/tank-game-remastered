# Foundry R5 · Sweeper playtest follow-up

2026-12-30 (Yerevan) · `pre-iv-5` and `pre-iv-5-compact` · [R4 baseline](PRE_IV_R4_REVIEW.md)

**Play** — Open the root index, confirm Foundry / R5 and choose **Practice → III Sweeper**. Try conserving boost through a sweep, then spending it to follow successive ring gaps. Watch the capacitors beside the emitter. After the transfer, try one heavy shot to see both banks recharge. The existing IV practice shortcut also starts with the reward.

**Owner feedback after R4** — The regular volley, sweep, trap and barrage had settled into a fixed rhythm. Boosting straight through the beam was cheap. Traps followed the player and later ring gaps barely moved. The owner requested more varied timing and order, 1.5× sweep damage, random separated traps, a slight reduction in spin, substantially different openings and readiness feedback on the salvaged hardware if feasible.

These changes supersede the corresponding parts of [the R4 handoff](../PRE_IV_FINAL_POLISH.md). Timing ranges, separation distances, spin reduction and display choices below are implementation trials for human review. Sweeper still has 120 hull, enrage at 84/36, the central emitter, the ±76 break, the existing escorts and the same rewards. No changes to authored IV–V encounters, the fortress trap, or the heavy cannon rules.

## Attack timing

[Boss scheduling](src/boss.ts) uses the seeded combat stream. Times below are 60 Hz ticks. Multiply scaled values by the difficulty interval and round.

| Event | R5 timing |
|---|---|
| First volley, first sweep preparation | 68–112 (scaled) and 240–360 respectively |
| Volley starts | (90 − 8 × phase ± 17) (scaled) apart. Still five shots, ten ticks apart inside a burst. |
| First volley after a special | 22–74 (scaled) |
| Next sweep after recovery | (260 − 35 × phase ± 48) (scaled) |
| Next barrage after recovery | (190 − 22 × phase ± 48) (scaled) |
| First ring unlock | Redraw the next special at 97–193 (scaled) if patrolling with more than 72 ticks to the sweep. Preserve imminent or active attacks. |
| Trap attempts | 12–107 after enrage, then 72–158 apart during patrol. Recheck an overdue attempt 1–106 ticks after a special. |

Phase zero only has sweeps. Once rings unlock, each new special has an even chance of either type, with a switch after two consecutive uses. Prior sweeps count toward this limit. Trap attempts have their own clock. Pending capsules finish before special preparation. Old pulses clear before emission, and the barrage suppresses new pulse, trap, sweep and escort orders. Existing hazards remain live. A ready light can stay on while Sweeper finishes a shot or moves into position.

**Damage** — 13.5 every three contact ticks for the sweep, up from 9. Two hits now cost 27, three cost 40.5 before regeneration. The beam still counts overlapping strips once. Pulse and ring damage remain 6 per six and 8 per three contact ticks respectively.

## Trap and ring geometry

- [Trap placement](src/hazards.ts) samples uniformly from legal integer centers, 142 px inside either edge, including midfield. It never samples player position. At release, exclude centers within 304 px of the previous impact even if that field expired. Older locations may recur. Live fields must be at least 304 px apart on the same side of center and 640 px apart on opposite sides. This leaves 20 px or more between actual fields and a usable crossing lane. The capsule still charges for 36 ticks, flies at nominal 36 px/tick, and creates the 284 px field for 660 ticks at 35% movement on impact. One then two slots. No landing marker.
- **Ring placement** uses 20 px steps and the clear stretch between traps, with 12 px clearance for the tank center. A field covering center adds the cost of escaping it toward the nearer boundary. First openings are 60–560 px from center (480 max on Compact). Later openings move 140–460 px from the previous one, preferring 260 or more whenever feasible. The third prefers a position at least 100 px from the first among those choices. Timing, trapping and fuel can narrow the range.
- **Travel budget** assumes preparation at center and a full reserve. Budget 980 px at 10.2 boosted px/tick under a continuous Drainer, reserving 200 px per later leg. Each pixel traveled at 35% costs 0.85 / 0.35 ordinary linked pixels. Plan to move after 16 ticks of visible charge or nine ticks after the prior landing, whichever comes later. Allow three ticks of margin before the earliest possible rail contact. The selector never reads the player's boost, health or performance.
- **Spin** drops 15% from 0.80–1.20 to 0.68–1.02 radians between release and landing. The angular half-widths stay 0.26 and 0.235, expansion stays 11 and 12.5 px/tick before speed scaling, spacing stays 90 and 80 ticks before interval scaling. Wide angular openings on the flanks sometimes covered the previous position. R5 checks actual contact 60 px toward the new gap. If that position remains safe it tries reversing the spin, keeping the reversal if the previous gap center would be hit.
- **Cues** — The [emitter](src/render.ts) shows the rotating tips through the last 38 ticks of charge, turning 0.14 rad into the release angle. No projection onto the rail. The [left pack](src/pass/transfer.ts) fills for a sweep and the right for a barrage. Only the selected bank fills. Five strips and a full-charge glow show progress. After installation both cyan packs and the HUD share the heavy cannon's actual 1,320-tick cooldown.

## Verification

TypeScript and the offline build passed. From this directory run the following focused checks.

```sh
node --test test/foundry.test.mjs test/field.test.mjs
FIELD_TEST=compact node --test test/field.test.mjs
node --test --test-name-pattern='Sweeper|laser damage' test/campaign.test.mjs
```

20 default checks, four Compact checks and two campaign checks passed. Chrome opened the real R5 practice fight. Separate staged frames showed each boss bank charging, the ring windup and the player packs empty, partially charged and ready. The staged frames are excluded from the shipped game.

Examples from [the field fixture](test/field.test.mjs) in Nightmare III practice with final enrage forced, no traps, before other attacks. Offsets are relative to center in firing order. Real encounters consume additional draws.

| Seed | Default | Compact |
|---|---|---|
| 5 | −60, −440, −160 | −60, −440, −160 |
| 6 | +100, −160, −540 | +80, −180, −560 |
| 302 | −300, −640, −360 | −260, −580, −280 |
| 7121 | +560, +420, +680 | +480, +220, +60 |

A separate short geometry check used the same movement as the field fixture, final enrage, both sizes, seeds 1, 5, 6, 302, 1001, 2026, 7121, 12, 13, 14, 15, 27 and seven trap layouts. Offsets were none, [0], [−320, 320], [−280, 360], [−10, −320], [10, 330] and the two outermost legal centers. All 168 prepared paths cleared with at least 10 fuel remaining. Parking at the preceding opening center took contact on all 336 follow-ups sampled. This assumes exact knowledge of the gap and ignores other incoming damage. It cannot establish human readability or rule out all overlap between safe regions.

The four historical [replay inputs](test/run.test.mjs) ran once each at 60 Hz. All four lost at the same bosses as R4. No controller changes, retries or broad campaign sweep.

| Mode and seed | First loss | Tick | Score |
|---|---|---:|---:|
| Easy 2 | Sweeper | 25,047 | 1,014 |
| Normal 5 | Sweeper | 25,189 | 1,185 |
| Hard 629 | Twin Coils | 20,050 | 795 |
| Nightmare 302 | Pursuer | 5,702 | 250 |

**Owner review** — Can you read the long jumps in time on a phone? Do consecutive barrages leave enough boost after handling a Drainer? Is tanking the sweep still preferable to crossing? Physical phone and full human play remain open. Keep authored Level IV on hold pending its design handoff.
