# Data model: Real-time sky

Phase 1 of [plan.md](./plan.md). Values marked "study" are those of the picked renders. Angles are in degrees unless a line says otherwise.

## Star (`src/sky/data/stars.ts`, generated)

| Field | Type | Rule |
|---|---|---|
| `ra` | 0 to 360 | 16 bits, so within 0.006° |
| `dec` | −90 to 90 | 16 bits |
| `mag` | −1.5 to 6 | 8 bits; brighter is smaller. The list is sorted by it, brightest first |
| `tint` | 0 to 1 | 8 bits; 0 is `cream`, 1 is `sun` |

4,936 of them, J2000. The same for everybody.

**How many are drawn,** by device tier: high and medium all, low down to magnitude 5. The list is sorted, so a tier is only a number.

**Size on the screen:** radius `0.62 × 1.33^(6 − mag)` px (study).

## Figure (`src/sky/data/figures.ts`, generated from `scripts/sky/figures.txt`)

| Field | Type | Rule |
|---|---|---|
| `name` | text | The constellation's name |
| `points` | list of directions | Its own copy of its stars' positions, so the page can use it without the star file |
| `lines` | pairs of points | Drawn from star to star with a gap at each end |

55 figures, 389 stars. **Up** means that every one of its stars is above the horizon.

## Place (`src/sky/place.ts`)

| Field | Type | Rule |
|---|---|---|
| `lat`, `lon` | numbers | From the table (one decimal), from the visitor's location, or Greenwich (51.5, 0) |
| `from` | `zone`, `exact` or `unknown` | Decides the words |
| `name` | text | The city; "Greenwich" when unknown; "your location" when exact |

**Order:** exact, if allowed in this visit; else the zone's city; else Greenwich.

**Kept** in a variable for the visit (`src/sky/exact.ts`). Never in storage, an address, a log or a request (FR-025).

**The exact location's states:** `idle` → `asking` → `on`, or back to `idle` with a reason (`refused`, `blocked`, `failed`, `timeout`). `blocked`: the browser already said no before the press. A second press while asking does nothing for `locationWait`; after that it asks again, because a browser whose question was closed without a choice may never answer (FR-026). Then only the latest question's no counts. After `on`, a later no keeps the place that was given. `none` when the browser has no location: the button isn't shown.

## Moment (`src/sky/moment.ts`)

| Field | Type | Rule |
|---|---|---|
| `time` | ms | What the sky is drawn for |
| `why` | `now` or `tonight` | `tonight` when the sun is above the horizon at the place at the time of opening |

- **`now`:** follows the device's clock while the sky is open.
- **`tonight`:** that date at 22:00 on the device's clock, and stays there.
- Chosen when the sky opens, the page loads or the command runs, and again when the place changes. Not when the sun rises or sets meanwhile.

## Tonight (`src/sky/tonight.ts`)

What is up for a place and a moment. The sky, the page, the terminal and the screen readers' text all read this one object.

| Field | Type | Rule |
|---|---|---|
| `place`, `moment` | as above | |
| `moon` | `{ phase, lit, up, az, alt }` | `lit` in per cent, `phase` one of eight names |
| `planets` | list of `{ name, az, alt }` | Mercury, Venus, Mars, Jupiter, Saturn; only those above the horizon |
| `figures` | list of names | Only whole ones above the horizon |

**Phase names** by the Moon's angle east of the sun: new, first quarter, full and last quarter within 6° of 0, 90, 180 and 270; between them waxing crescent, waxing gibbous, waning gibbous, waning crescent.

**In words:** eight directions ("in the south-east") and four heights: low (under 20°), halfway up (under 50°), high (under 75°), almost overhead.

## View (`src/universe/sky/view.ts`)

| Field | Type | Rule |
|---|---|---|
| `front` | direction | The side where the Moon and planets cross the sky: 180 in the north, 0 in the south; on the equator 180 |
| `turn` | number | Added to `front`; no end, so a full turn is 360 |
| `up` | 0 to 82 minus the opening height | Added to the opening height, which is the one that puts the horizon on the hill's ridge (study) |
| `lines` | `figures`, `skills` or `none` | One value, so both can't be on. Starts at `figures`. Kept in `src/universe/sky/store.ts`, where the switches read it |
| `names` | 0 to 1 | Rises while the view moves, falls after it rests |

**Lens:** 120° across on a laptop, 50° on a phone, stereographic (R6). **A step** of a button or a key: 30° sideways, 20° up or down (study).

**Every time the sky opens** the view starts anew. Changing the window's size keeps `turn` and `up`.

## Skill figure (`src/universe/sky/skills.ts`)

From `content/stack.ts`, one per category that has items.

| Field | Rule |
|---|---|
| `category` | Its label from `src/lib/labels.ts`, in capitals above the figure |
| `items` | Name and tier, in the content's order |
| `shape` | By the number of items (R14) |
| `where` | One place per category, typed by the content's list of categories, spread round the visitor (study). At first Languages, Infrastructure and Frontend are in view on a laptop, and Languages and Infrastructure on a phone. On a short phone (360 × 640) the title of Languages, and on the smallest (320 px) also some of its names, wait under the bar until the visitor looks up |

**Names:** below the star, or above it where the shape says so. When the Moon, a planet, the observatory or another name is in the way, on another side of the star; without any room the name waits until the view turns, so no label ever covers another.

**Star:** a four-pointed ✦ with an ink edge, in three sizes by tier. Real stars are round.

## Journey (`src/state/journey-store.ts`)

Two new phases and two new fields. `scene` stays `observatory` in both.

| Phase | Meaning |
|---|---|
| `turning` | Between the hill and the sky; `turn` says `in` or `out` |
| `sky` | In the sky |

| Field | Rule |
|---|---|
| `turn` | `in`, `out` or null |
| `homeTo` | `hero` or `sky`: where `returning` ends. `hero` unless the autopilot or the terminal asked for the sky |

| From | Action | To |
|---|---|---|
| `hero` | `turnIn` (files are there) | `turning`, `in` |
| `turning` | `turnBack` | `turning`, `out`, from the same place |
| `turning`, `out` | `turnIn` | `turning`, `in`, from the same place |
| `turning` | `turned` | `sky` or `hero` |
| `turning` | `leaveSky` (the address left for another page) | `hero`, while hidden |
| `sky` | `turnBack` | `turning`, `out` |
| `flying`, `approaching` | `returnToHero({ to: 'sky' })` | `returning`, then `sky` |
| `returning` | `hillOnly` (the sky's files failed, or the address left: K14, K15) | `returning`, then `hero` |
| `hero` or `parked`, with a page showing (K6, K8) | `printSky` | `printing`, then `sky`; a paused flight ends |
| `sky` | `leaveSky` (another page opened) | `hero`, while hidden |
| `sky` | `continueFlight` (`open /about` in the terminal) | `warping`, as from `hero` |

Every other action does nothing in the two new phases. `launch` works only in `hero`, as today.

## Sky files (`src/universe/sky-files.ts`, part of the hero's files)

`none` → `loading` → `ready`, or `failed` → `loading` at the next try.

**A press waits:** while loading, a press on the sign is remembered. Launch, the terminal, scrolling, Esc or another page forgets it (edge case).

## Tokens (`tokens/motion.json`, new group `sky`)

| Name | Value | From |
|---|---|---|
| `turnIn` | 1300 ms | D-140 |
| `turnOut` | 1040 ms | study |
| `breath` | 1600 ms | D-140 |
| `breathSize` | 0.07 | D-140 |
| `step` | 480 ms | study: how long a button's step slides |
| `glide` | slows down over 220 ms; at most 0.12° per ms | study: the view after a drag |
| `namesRest` | 1800 ms | study: how long names stay after the view rests |
| `twinkle` | 0.14, for stars down to magnitude 4.2, over 700 and 1130 ms | study |
| `lens.laptop`, `lens.phone` | 120, 50 | D-139 |
| `top` | 82 | study |
| `locationWait` | 15 s | R13 |

`locationWait` is a starting value to try on the built page. Colours: `cream`, `sun`, `orange`, `ink` and the planets' colours of feature 04. No new ones.
