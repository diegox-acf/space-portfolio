# Data model: /dev/null

Phase 1 of [plan.md](./plan.md). Nothing here is stored on the device or sent anywhere.

## Journey (changes to `src/state/journey-store.ts`)

| Field | Values | Meaning |
|---|---|---|
| `area` | `system`, `void` | Where the ship is. `system` after a reset, a return to the hero and the trap |
| `warp.direction` | `out`, `back`, **`far`**, **`home`** | `far` leads to the hole, `home` back |
| `phase` | + **`trapped`** | S2 is playing |
| `falling` | true, false | The hole pulls the ship; only in `flying`, only in `void` |
| `offer` | `far`, `home`, null | The warp the prompt offers at an edge |
| `freed` | number | Goes up each time S2 has ended: the HUD shows its note |

**Area of a place:** `/dev/null` is in `void`, every other place in `system`.

### Steps

| Action | From | To |
|---|---|---|
| `fly(id)` | in flight, also falling | `flying`, target `id`, `falling` false |
| `fly(id)` | `warping` by a trip, `trapped` | same phase, target `id` |
| `depart()` | in flight, target in the other area, or an `offer` | `warping`, direction from the area; the target stays |
| `swapped()` | a trip's warp | `area` changes |
| `revealed()` | a trip's warp | `flying`, `warp` null, the target stays |
| `continueFlight('/dev/null')` | `hero` | as for any place; at the swap `area` is `void` |
| `printIn(id)` | `hero`, `parked` | `area` of `id`; a resumed free flight keeps its area |
| `fall()` | `flying`, `approaching`, no target, in `void` | `falling`, `inRange` null |
| `caught()` | falling | `trapped`, `falling` false, target null, menu closed |
| `sent()` | `trapped` | `area` `system` (S2 is closed) |
| `released()` | `trapped` | `flying`, `freed` + 1 |
| `returnToHero()` | in flight, also falling | as before; `area` becomes `system` with the scene |

`fall`, `caught`, `sent` and `released` write nothing to the device. `last` doesn't change.

## Area geometry (`src/universe/system/layout.ts` › `void`)

World units; the ship is about 1.

| Name | Value | From |
|---|---|---|
| `hole` | 4 | study |
| `disk` | 16.8 | 4.2 × 4 |
| `ring` | 24 | study: the pull begins |
| `radius` | 18.4 | the hole as a body: the autopilot stops at 29.2 |
| `reach` | 17.6 | the land prompt shows within 36 |
| `start` | out 42, aside 0.2 rad | R4 |
| `edge`, `edgeSoft`, `edgeHard` | 70, 8, 78 | study: turned back at 70 |
| `offer` | 62 | the prompt home shows from here |

In `system`: `offer` from 92 units, within 0.6 rad of the hole's direction (no destination lies there).

## Trap (`logic/trap.ts`)

`pull(r)`: 0 at `ring` or farther; inside, `2.5 + 26 k^2.5` with `k = (ring − r) / (ring − hole)`.
`stretch(r)`: 0 until k = 0.62, then up to 1. Ship: length × (1 + 2.6 s), width × (1 − 0.6 s); none with reduced motion.
**Rules:** outside the ring there is no pull; inside, input has no effect; r only shrinks; 3 to 5 s from ring to hole at every entry speed and angle; caught at 4.6.

## Void line (`logic/void-lines.ts`)

`{ text, side, height }`. The list: the content's lines, then each abandoned project's name and last commit, without repeats, in a fixed order that starts over. Up to 5 at once on a laptop, 3 on a phone; one every 1.5 s.

## Fed text (`src/state/void-store.ts`)

`meals: { id, text }[]`, at most 3. `feed(text)` → false when full. `eaten(id)` removes one. `clear()` on a trip away, on S2 and when the scene unmounts.
**Text:** trimmed, not empty, at most 60 signs as people read them.

## Tokens (`tokens/motion.json`)

`duration.trip` 2000, `duration.depart` 900, `duration.meal` 4000; group `trap` (iris in 650, hold 700, out 700, note 5000, warning until the fall ends); group `void` (words, noodle, field); `framing.hole` (the hole's own frame); `terminal.json`: `time.void` 3400, `time.voidFrame` 66, `time.voidFold` 45.
