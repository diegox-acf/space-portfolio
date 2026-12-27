# Data model: The /now comet

Phase 1 of [plan.md](./plan.md).

## Asteroid (`src/universe/materials/asteroid.ts`)

| Name | Value |
|---|---|
| Rock, for a point `v` of the unit ball | `n = 1 + 0.2 sin(4.1 x + 1.3) cos(3.7 y) + 0.12 sin(5.3 z + 2.1 x)`, stretched by 1.15, 0.9, 1 |
| Outer band | `orange`, half-width 0.95, length 1, with the ink edge |
| Middle band | `sun`, 0.62, 0.78 |
| Inner band | `cream`, 0.3, 0.55 |
| Ink edge | 0.07 |

Half-widths and the edge are shares of the rock's radius, lengths of the trail's. These are today's values of the hero.

## Comet (`logic/comet.ts`, `LAYOUT.comet`)

| Name | Value | From |
|---|---|---|
| Rock radius | 0.6 | study |
| Rock with its bumps and outline | 0.83 | the rock's farthest point; what the view keeps free |
| Trail length at distance `r` | `0.8 × clamp(300 / r, 4, 12)`: 3.2 to 9.6 | study |
| Direction | from the sun through the comet | FR-002 |

The path, its reach and what a pointer can hit don't change.

**Rules:** the length only grows on the way in and only shrinks on the way out; the direction is exact at every point (SC-001).

## Framing (changes to `logic/world.ts`, `logic/landing.ts`)

`side` gains **`ahead`**, used by the comet only, in place of `beside`.

| Name | Value |
|---|---|
| `ahead.turn` | 0.95 rad from the side toward the front |
| `ahead.rise` | 0.42 rad |
| `ahead.sway` | 0.15 rad |
| nearest | `framing.min`, 5.5 |

`View` gains the screen's `width` and `height` in px.

**In the way** (`logic/aside.ts`, rings included, only while landed on the comet): a body, a rock, a craft or a satellite is in the way when it touches the space between the camera and the rock or the trail. It fades by size in `comet.aside`, 300 ms, both ways.

## Free area (`logic/free-area.ts`)

`freeArea(width, height)` → `{ left, top, right, bottom }` in px.

| Screen | Left | Top | Right | Bottom |
|---|---|---|---|---|
| Card on the right (from 640 px wide) | 40 | the bar + 32 | the card's left edge − 32 | height − 40 |
| Sheet | 16 | the bar's two rows + 8 (D-130) | width − 16 | 30 % of the height − 10 |

**Rule:** never lower than 48 px, so the view stays finite on screens where the sheet covers everything.

## Now item (content, unchanged shape)

A fourth placeholder: `now-4`, `[Shipped 1]`, building, started `[2025-06]`, `graduatedTo: 'project-1'`.

`shippedFrom(projectSlug)` → its items, earliest start first. Empty: no stamp. Two: the earlier month, one stamp.

## Seen items (`src/state/seen-now.ts`, key `sp:now`)

A JSON list of slugs. Anything else reads as empty.

| Event | Stored list |
|---|---|
| `/now` read on the card, the page or in the terminal | (stored that still exist) + the visible ones |
| The project read on the card, the page or in the terminal | without the items that became it |
| The first two quiet seconds of a flight | (stored that still exist) |
| The message appears | without every shipped item |
| Storage blocked | the same rules, in memory for the visit |

An item is always in one state for this device: **unseen** → **seen** → (shipped) → **told**, or **gone**.

## Message

| Shipped and seen | Text |
|---|---|
| none | – |
| one project | New mission: [title] was on /now last time you were here. |
| two | …here. 1 more has shipped too. |
| more | …here. N more have shipped too. |

`[title]` is the project's title; the newest project is named. Two items that became one project count once.

## Tokens (`tokens/motion.json`)

| Name | Values |
|---|---|
| `comet` | `tumble` 32000, `stretch` 13000 and 0.05, `bulge` 11000 and 0.26, `aside` 300 |
| `framing.ahead` | the table above |
| `news` | `wait` 2000, `stay` 8000, `enough` 6000 |
