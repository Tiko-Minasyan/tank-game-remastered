# Level I — Pursuer rework

Updated 2026-12-23, Yerevan. Living design notes from the owner's gameplay discussion after Alpha 0.1. Preserve the campaign concepts in [CAMPAIGN_SPEC.md](CAMPAIGN_SPEC.md). These newer decisions refine its Level I requirements. Work through one level at a time. This file records design decisions, not implementation or playtest results.

## Agreed decisions

### Pacing and spawns

- Keep the approach's general difficulty, spawn frequency and enemy mix consistent throughout Level I. No progressive difficulty ramp within the approach. The separately approved 30% boss enrage remains.
- Keep the simple random ordinary-spawn system. Reduce the existing 800 logical-pixel maximum jump from the previous ordinary spawn to a distance that makes regular interception reasonable without boost. Sample a random position within the permitted range rather than piling up positions at the limit.
- Occasional difficult distant enemy or wave combinations are acceptable. Taking a hit is part of the game. Avoid ordinary spawns that frequently make interceptions literally impossible. No extra warning duration for distant enemies, special streak limits, complex reachability scheduler or adaptive spawn rules based on player health/performance. Keep the general wave schedule simple.
- Initial tuning suggestion: try a 450–500 logical-pixel cap and adjust through play. The exact numerical cap is not yet settled.
- On Alpha 0.1 Normal, a regular enemy has approximately 3.28 s from entry to breach and the player needs approximately 3.53 s to cross the full accessible rail. Ordinary spawn interval is about 1.82 s. Recheck with the revised timings, including shot travel and faster rushers.

### Rushing enemies

- Wind up and accelerate much earlier after entering the field. The existing 1.8 s approach plus 0.7 s wind-up delays the actual rush until the enemy is already low on the field or dead.
- First tuning suggestion discussed: approximately 0.7–1.0 s of approach followed by approximately 0.4 s of visibly distinct wind-up and then a meaningful speed increase. Confirm total time to breach and interception difficulty with the smaller ordinary spawn distance. These timings and speed are provisional.
- Preserve the recognizable behavior in future levels. Consider their frequency, armor and combinations separately during those levels' reviews.

### Waves

- Make formations physically enter the battlefield from beyond its top edge, maintaining their geometry as they descend. Do not materialize them in complete rows inside the battlefield.
- Use a single clear, localized top-edge indicator for the approximate incoming formation width and an audible wave cue. Remove the per-unit placeholder boxes and floating formation labels. Start with about 1–1.5 s of warning. Exact timing and art are provisional.
- Triangles remain a core formation. Wall and mixed bomber/rusher groups are candidates for the Level I roster. Final geometry, cadence and size remain open.

### Boss telegraphs

- Lead with physical cues on the boss. For normal fire, the barrel warms/glows red immediately before the shot and the shot has a muzzle flash and visible recoil. A brief ~150–200 ms initial lead is a tuning suggestion.
- Communicate the Pursuer's surge through engines/exhaust and movement; make its 30% enrage visible through the machine's behavior and effects.
- Boss entry should physically happen, with a credible, brief approach cue. Remove cartoonish warning symbols, intrusive attack labels and unnecessary floating countdowns. Preserve clear hazard bounds when needed for later attacks.
- Apply the same principle to future bosses while reviewing each individually. Sound-off play still needs readable visual cues.

### Audio

- Replace simplistic arcade tones used for shooting, explosions and damage with convincing game-ready cannon blasts, explosions, mechanical recoil, metal impacts and destruction sounds. Differentiate player fire, enemy fire, heavy weapons, armor hits and kills.
- Use a distinct, restrained warning sound and mechanical charge/revving cues when appropriate. Keep important threat sounds audible in the mix.
- Final asset choices, music, mix, sound design and artwork remain for the implementation/art discussion. Use original or appropriately cleared assets and record provenance.

## Next decisions

Finalize Level I regular enemy behavior, formation geometry, approach duration/cadence, cannon and ammo economy, damage/recovery, the Pursuer's precise attack timings and escort behavior, and the upgrade transition. Test Level I in isolation, then refine it through human play before expanding the rework to Level II. Do not add later-level systems to compensate for issues in Level I.

No implementation changes are authorized by this document alone. It is a living record of the owner-approved direction and tentative values for the development chat.
