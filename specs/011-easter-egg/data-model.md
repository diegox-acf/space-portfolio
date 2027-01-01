# Data model: Planet 404

Phase 1 of [plan.md](./plan.md). Reasons are in [research.md](./research.md).

## The planet (`src/lib/planet-404.ts`, `src/lib/planet-404-ground.ts`, `system/layout.ts` › `planet404`)

Cited as `Planet`.

| Name | Value | From |
|---|---|---|
| `id` | `.planet-404` | R6 |
| `longitude`, `distance` | 44°, 220 units | R1, D-159 |
| `radius` | 1.5 | study |
| `edge`, `edgeSoft`, `edgeHard`, `flare` | 22, 5, 27 to each side of the lane at the planet; 24 more at the edge | R3, D-159 |
| `patches` | `{ lat, lon, size, colour }[]`: 9 `horizon`, 7 `teal`, two scalloped `cream` caps on `muted` | study, P3 |
| Flag | at (0.42, 1.42, 0.3), scale 0.95, turned −0.42; lamp 0.97 up the pole | study |

As a place: `reach` 5.0 and arrival distance 3.85, by the usual formulas. Landable only when `outside` is `through`, or when it is the autopilot's target.

## Journey (changes to `src/state/journey-store.ts`)

Cited as `Journey`.

| Field | Values | Meaning |
|---|---|---|
| `outside` | `null`, `through`, `lost` | Beyond the edge, and how the ship came there |
| `autopilot.target` | + `home` | The usual spot beside Earth, ending in free flight |

| Action | From | To |
|---|---|---|
| `passed()` | `flying`, `approaching`; also by autopilot on the way to the planet | `outside` `through` |
| `inside()` | `outside` set | `outside` `null` |
| `printLost()` | `hero`, `parked`, by an arrival at a wrong address | `printing`, then `flying` with `outside` `lost` |
| `flyHome()` | `outside` `lost` | `flying`, target `home` |
| `arrive('home')` | on the way | `flying`, no target; nothing lands |
| `fly('.planet-404')` | in flight, also `lost` | target set; `outside` becomes `through` when it is past the edge |
| `landedAt('.planet-404')` | landing | `landed`; `last` doesn't change, nothing is written |

**Rules**

- `outside` is `null` in the hero, the sky and the void, and after `reset`. On the way there it goes at `swapped`, once the picture is covered: until then the planet stays in view. Parking keeps it, as it keeps the ship's place.
- With `outside` `lost`, `enterRange` ignores the planet.
- A reload never restores `outside`: the flight starts beside Earth.

## The way through (`logic/heliopause.ts`)

Cited as `Way`.

`{ held: number, idle: number, since: number | null }`: seconds on course, seconds without thrust, and seconds since the edge let go (`null` when that isn't just now). Not in a store: the scene keeps it, and the time stands still with the flight. Steps in [contracts/way-through.md](./contracts/way-through.md).

## Found (`src/state/found-404.ts`)

Cited as `Found`.

| | |
|---|---|
| Key | `sp:found404`, value `1`. Anything else reads as not found |
| `isFound()` | From storage; from memory where storage is blocked |
| `find()` | Marks it; returns true only the first time |
| Set by | The card opening; `cat .planet-404` |
| Never set by | A wrong address, `ls -a`, `open` before the landing |
| Another tab | Follows the `storage` event, as the sound choice does |

## Content

- `extras.ts`: optional `signal: true`. **V14**: when there are extras, exactly one has it.
- `off-cv.ts`: unchanged. An empty list is allowed: card and terminal say "Nobody has handed anything in yet."

## Tokens (`tokens/motion.json`)

Group `planet404`, in a generated file of its own (`tokens/generated/planet-404.ts`): every page downloads the shared one.

| Token | Value |
|---|---|
| `beats` | The study's list: 0.9 s lit; four times 0.36 dark, 0.36 lit; 0.35 lit; 1.7 dark; 0.7 lit; four times again; 1.9 lit. 11.31 s in all |
| `from`, `aside` | 88 units from the sun; at most 40 aside of the line from the sun to the planet |
| `aim`, `keep` | 0.1 rad to start, 0.3 to go on |
| `dawnFrom`, `dawnTo` | 80 and 60 units from the planet: it comes out of the dark, and has its name from 80 |
| `announce` | 1.5 s: the find is announced after the card's title |
| `hold`, `pass` | 3 s, 2.4 s |
| `slowFrom`, `slowTo`, `slow` | 96, 103, 1.5: the edge's pull while held |
| `through` | 4: the top speed during `pass` |
| `lampFrom`, `lampTo` | 70, 85 |
| `lamp` | 7.5 px across, and 9 px on a phone |
| `say` | 0.3 s before the words show |
| `grace` | 1 s: how long the count stands still without thrust (D-157) |
