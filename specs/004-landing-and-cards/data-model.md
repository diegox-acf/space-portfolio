# Data Model: Real Solar System, Landing + Cards

What the feature adds to or changes in [feature 03's data model](../003-launch-and-flight/data-model.md). Sources: the [spec](./spec.md), [research](./research.md) and the real system study. World distances are layout and live in code; timings and factors are tokens.

## Body (constant, `src/universe/system/bodies.ts`)

A real object of the solar system.

| Field | Type | Rule |
|---|---|---|
| `id` | `mercury` … `pluto`, `moon` | Unique |
| `elements` | `[L0, rate, perihelion, e, a]` | JPL approximate elements; degrees, degrees per century, AU. Not for `moon` |
| `radius` | number | Real radius ÷ Earth's |
| `size` | computed | `radius ^ 0.4`; the Moon × 0.7 |
| `tilt`, `dayHours` | number | Real values; a negative day spins backwards |
| `moons` | list of `{ radius, days, orbit }` | Real moons listed in `world-3d.md`; `orbit` is drawn closer than real |
| `rings` | optional | Saturn and Uranus |
| `paint` | function `(latitude, longitude) → palette colour` | Palette tokens only |

**Distance from the sun**: `7 + 14.5 · ln(r ÷ 0.2 AU)` world units, applied to the body's real distance on that date.

## Clocks (per visit, `src/universe/logic/clocks.ts`)

| Field | Type | Rule |
|---|---|---|
| `start` | date | `Date.now()` once, when the System mounts |
| `flown` | seconds | Sum of the frame steps; doesn't grow while paused |
| `planetDate` | computed | `start + flown × 87.969 days ÷ 120 s` |
| `localDate` | computed | `start + flown × 92.7 min ÷ 40 s` |

Reduced motion multiplies both rates by `motion.orbits.reduced`.

## Comet (constant, `src/universe/system/layout.ts`; its motion is in `src/universe/logic/places.ts`)

| Field | Type | Rule |
|---|---|---|
| `orbit` | ellipse | Made up (D-097): 18 AU, eccentricity 0.965, nearest the sun toward longitude 200°, reached 1.4 years after `Clocks.start`; never drawn closer than 0.25 AU. Moves on the planet clock |

## Start (computed once per flight, `src/universe/logic/start.ts`)

| Field | Type | Rule |
|---|---|---|
| `spot` | `{ x, z, heading }` | 6.4 units out from Earth and 1.2 aside, facing the sun. If any destination is in range there, turn around Earth by 15°, −15°, 30°, −30° … and take the first clear spot ([R14](./research.md)) |

## Mission (computed from the content, `src/universe/logic/missions.ts`)

| Field | Type | Rule |
|---|---|---|
| `project` | slug | In the site's project order: newest first, same date by title |
| `body` | body id | By position: Moon, Venus, Mars, Mercury, Jupiter, Saturn, Uranus, Neptune |
| `craft` | `flyby` \| `orbiter` \| `lander` \| `orbiter-probe` | From `scope`: S, M, L; L on Jupiter and beyond is `orbiter-probe` |
| `newest` | boolean | The first mission |
| `kicker` | text | `[Body] · [craft] mission`, plus `· newest` on the first |

The kicker is plain text used by the card **and** the plain project page, so this module has no 3D code and lives where both can import it: the pure part in `src/lib/missions.ts`, the placing in `src/universe/logic/missions.ts`.

## Destination (computed, replaces feature 03's)

| Field | Type | Rule |
|---|---|---|
| `id` | plain page path | As feature 03 |
| `kind` | `sun` \| `earth` \| `station` \| `satellites` \| `mission` \| `asteroid` \| `probe` \| `comet` \| `black-hole` | |
| `name`, `label` | text | Name and kind on the printed label; the kinds are listed in [landing-dom.md](./contracts/landing-dom.md#reticle-and-label) |
| `group` | autopilot group | Unchanged from feature 03 |
| `host` | body id or none | What it circles or sits on |
| `radius` | number | For range, framing and the hit area |
| `reach` | number | How close counts as in range (below) |
| `landable` | boolean | False only for `/dev/null` (FR-026) |
| `framing` | see Framing | |

**Reach**: `radius × 1.2 + 3.2` for places on the open plane. Near Earth: Contact 1.7, Experience 0.9, Stack its arrival distance plus 0.4, the Moon's mission 1.2.

**Which one wins**: the closest relative to its reach (FR-017). Where the autopilot brought the ship wins outright while it rests there; once the visitor steers, it only fills in when nothing else is close. A resting ship moves along with its destination and nothing pushes it; at the station it moves along with Earth instead, while the station goes around (D-098). Near Earth the autopilot picks a side clear of Earth and the Moon.

**Validation**: `destinationPaths()` stays the one list of addresses. A second list, `landablePaths()`, leaves out `/dev/null`; Continue flight uses it.

## Scenery

Bodies with no mission. `{ id, name, note }`: a click or tap shows the note for `motion.hud.note`. Never in the autopilot, never in range. The black hole has a note too.

## Pointing (per frame, on the page side)

| Field | Type | Rule |
|---|---|---|
| `spots` | list of `{ id, x, y, radius, inner, depth }` | Screen positions of what is in front of the camera |
| `target` | id or none | Smallest `distance ÷ max(14, radius + 8)`, at or under 1; a ring gives way inside its `inner` body's disc + `innerPad`. A place hidden entirely behind a nearer body is skipped. A visible name under the pointer counts as its place and wins over bodies; so do the printed label and its leader line. Esc puts the label away until the pointer is on something else (WCAG 1.4.13) |
| `held` | id or none | On a phone: the destination whose label shows after the first tap; cleared by a tap elsewhere, steering, a landing, or the place leaving the screen |
| `reticle` | `{ x, y, size, stretch }` | `size = max(reticleMin, radius × 2 + reticlePad)`; stretch only within 170 px of the black hole |
| `label` | `{ x, y, side }` | Above when it fits, else below; 26 px gap; at least 8 px inside the screen |

Names of the station, the satellites and the Moon show only while Earth's radius on screen is at least 40 px.

## Framing (constant per kind)

| Field | Type | Rule |
|---|---|---|
| `shift` | −0.42 of half the view | Destination left of centre (F1) |
| `distance` | × frame radius | 4.4, at least 5.5 units; small bodies have their own `min` (the Moon's mission 2.6) |
| `rise` | 0.5 rad | Camera height |
| `side` | rule | `sunlit` (Earth, turned 1.1 rad beside the Moon when it is in front), `beside` (the Moon's mission, the comet), `outward` (the station: away from Earth), `approach` (the rest: from where the ship came). The view turns with the place, and `beside` and `outward` sway by 0.35 rad instead of circling all the way, so Earth never comes in front |

Phone (a sheet instead of a side card): distance × 1.25, no sideways shift, the destination raised by 0.46 of half the view.

The comet has a view of its own since feature 007 (`ahead`: the whole comet in the free part of the screen), and what stands in front of it steps aside: [007's data model](../007-now-comet/data-model.md) › Framing, [D-127](../../docs/decisions.md), [D-129](../../docs/decisions.md).

## Journey (changes to `src/state/journey-store.ts`)

| Field | Type | Meaning |
|---|---|---|
| `phase` | feature 03's, plus `printing`, `landing`, `landed`, `takingOff` | |
| `at` | id or none | The destination being landed on, or landed at. None in free flight |
| `wanted` | address or none | The last place asked for while something was still moving |
| `printedIn` | boolean | This visit began by an address: the Observatory button reads "Start from the beginning" |
| `hasLanded` | boolean | The newest mission stops pulsing after the first landing of the visit |
| `returnFocus` | `flight` \| `autopilot` | Where focus goes after take-off |

```text
hero ─launch─► warping ─► flying ⇄ approaching ─land─► landing ─► landed ─takeOff─► takingOff ─► flying
                             ▲            autopilot arrival ─┘  └─cancel─► takingOff
page (arrive) ─► printing ───┴─────────────────────────────────► landed
flying | landed ─► returning ─► hero        flying | landed ─► parked ─► flying | landed
```

| Action | From | To | Also |
|---|---|---|---|
| `printIn(id \| none, first)` | `hero`, on any address but `/` (also after the hero has shown, D-092), or `parked` | `printing` | `scene = system`, `at = id`, and the ship rests beside the place, where the autopilot would have left it. With `none` from `parked`, the flight goes on as it was: the ship's place, its land prompt and its autopilot. `printedIn` only when `first`: nothing of the universe has shown before in this visit |
| `printed()` | `printing` | `landed` with `at`, else what a paused flight was in, else `flying` | With `at`, it counts as a landing: `last = id`, `hasLanded = true`. Without, the first flight's help shows as after a launch |
| `land(id)` | `flying`, `approaching` | `landing` | `at = id`; ignored in any other phase, so a second press does nothing. Only for `landable` destinations |
| `touchDown()` | `landing` | `landed` | `last = id`, `hasLanded = true` |
| `takeOff(next?)` | `landing`, `landed` | `takingOff` | `wanted = next` |
| `airborne()` | `takingOff` | `approaching` beside `at`, or `flying` to `wanted` | `at` cleared; `inRange` keeps the destination, which is now also `last` (even when the landing was called off), the ship keeps pace (D-083), or rests beside Earth at the station (D-098). The first time a visit reaches free flight this way, the first flight's help shows (autopilot open, hint), as after a launch |
| `arrive(id)` | `flying` | `landing` | From US2. In US1: `approaching`, as feature 03 |
| `want(address)` | any phase | same | Overwrites the previous `wanted` |
| `park()` / `unpark()` | also from `landed`, `landing`, `takingOff` | `parked` / the phase before | A parked card comes back open; a landing or take-off comes back as `approaching` beside the place. `unpark({ closing })`, for `/system` reached while a card is parked, goes straight to that card's `takingOff` |

Everything else in feature 03's table stays, including `takeControl()`: steering during an autopilot flight clears the target, so nothing lands.

## Address note (in memory, `src/universe/logic/address.ts`)

| Field | Type | Rule |
|---|---|---|
| `openedFromFlight` | boolean | True after our own push from `/system` to a destination; false after any other change |
| `moving` | boolean | One address change at a time |

`settle({ phase, at, path, openedFromFlight })` returns `none`, `push`, `back` or `replace`. Rules in [contracts/routes.md](./contracts/routes.md).

## Arrival (mode store and head script)

| Field | Type | Rule |
|---|---|---|
| `arrival` | `{ path, by: 'address' \| 'button' }` or none | Set when the universe loads for a page instead of the hero. `view` stays `plain` until S4 starts |
| `data-touched` | attribute on `<html>` | Set by the head script on the first scroll, press or key. Counts only for `by: 'address'` |
| deadline | `motion.arrival.deadline` | After it, an `address` arrival gives up and the page stays |

**Start decision**: `start` on `/`; `arrive` on `landablePaths()` and `/system`; both under the same conditions. `/dev/null` and every other page: `offer`, as today. Nothing here is stored on the device.

## Card (page side, one per landing)

| Field | Type | Rule |
|---|---|---|
| `destination` | id | Chooses the content; read from `content/index.ts`, like the plain page |
| `role` | slug | Station only; the newest role first; kept through a resize |
| `shared` | none \| `copied` \| `manual` | `manual` shows the address selected in a text field |
| `transmission` | none \| `sending` \| `sent` | Contact only; decoration over a normal `mailto:` link |

## Content changes

| Where | Change |
|---|---|
| `projects.ts`, `schema.ts` | `moons` → `instruments`; still 0–2 of `{ name, description }` (rule V5) |
| Plain pages (FR-028) | A project's kicker comes from `Mission.kicker`; "Sub-features" becomes "Instruments"; the Now page says "Passing through" instead of "The nursery"; the Stack page groups by category inside each level of use. "Next project →" stays |
| `check.ts` | **V13**: at most 8 projects: "9 projects, but the solar system has room for 8" |
| `colophon.ts` | A "Solar system" section: what is bent (six lines, FR-002), that the comet is made up, and the Natural Earth credit |

## Tokens (added to `tokens/motion.json`)

| Token | Value | From |
|---|---|---|
| `duration.land` | 2200 ms | Study |
| `duration.takeOff` | 1300 ms | Study |
| `duration.printIn` | 1000 ms | Study, D-091 |
| `duration.transmission` | 1600 ms (reduced motion: the `reduced` token, FR-036) | Study |
| `landing` | `cardAt` 0.72, `shipGone` 0.45, `lead` 0.35 rad, `turn` 0.7 rad, `drift` 0.05 rad/s | Study |
| `framing` | The numbers under Framing | Study, D-087 |
| `pointing` | `grow` 1.06, `minReach` 14, `pad` 8, `innerPad` 4, `reticleMin` 34, `reticlePad` 22, `gap` 26, `inset` 8, `stretchWithin` 170, `stretch` 1.1, `namesFrom` 40 | Study |
| `clocks` | `mercury` 120 s, `station` 40 s | D-085 |
| `print` | `cells` 34 across the short side | Study |
| `sheet` | `dismiss` 80 px, `height` 0.7 | Study, components.md |
| `hud.note` | 2600 ms | New: how long a scenery note stays |
| `arrival.deadline` | 8000 ms | New, D-096 ([R9](./research.md)) |

`orbits.innerPeriod` and `orbits.innerRadius` go; `clocks` replaces them.
