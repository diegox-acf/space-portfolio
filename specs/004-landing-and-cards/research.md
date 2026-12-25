# Research: Real Solar System, Landing + Cards

Decisions behind the [plan](./plan.md), with what was measured. Measured on 2026-12-23 on Diego's PC with a software renderer in headless Chrome, unless a line says otherwise.

## R1 · Drawing the real system inside the budget

**Decision**: painted bodies become low-poly spheres whose toon material reads a **paint grid**: a small table of palette colours built in code (one cell per patch of surface), sampled without smoothing. The whole scene, not only what is in view, stays at **at most 80 objects and under 140k triangles** on every tier.

| Part | How |
|---|---|
| Earth, the Moon, Jupiter, Saturn | Sphere 64×40, paint grid 144×72 (Earth), 96×60 (the Moon), 64×40 (the rest); hull 48×30 |
| Venus, Mars, Uranus, Neptune | Sphere 48×32, grid 64×40; hull 40×24 |
| Mercury, Pluto | Sphere 32×20, grid 48×30; hull 28×18 |
| Moons of other planets | One instanced mesh and one instanced hull for all |
| Station, craft, satellites | Merged per model into one vertex-coloured mesh; craft and satellites instanced per model |
| Belts | Feature 03's three instanced rock shapes. Main belt 150/100/50 rocks by tier, Kuiper belt 90/60/30 |
| Clouds | Instanced puffs, 110/80/50 by tier |

**Measured**: the study against the same page with paint grids, merged models and smaller belts. The two look the same at the start and at Earth, side by side.

| View (high tier) | Study | With this build |
|---|---|---|
| Whole scene | 166 objects, 197.6k triangles | 145 objects, 122.9k triangles (before instancing the craft and moons) |
| Start | 74 draw calls, 144.8k | 62 draw calls, 83.6k |
| Landed on Earth | 58 draw calls, 130.2k | 54 draw calls, 71.5k |
| Landed on Stack | 75 draw calls, 144.0k | 63 draw calls, 81.2k |
| Landed on the Moon mission | 35 draw calls, 113.5k | 33 draw calls, 56.9k |

Adding up the table above with everything instanced gives about 71 objects and 140k / 115k / 90k triangles (high / medium / low) for the whole scene. The high tier lands on the limit, so the port starts with 56×36 for the big bodies and goes up only if the unit test leaves room.

**Rationale**: colour detail and shape detail stop depending on each other, so Earth keeps its blocky coastlines on a third of the triangles. `world-3d.md` already asks for "painted per grid cell in the toon shader"; a shader needs a table to read the cells from.

**The constitution's wording**: principle IV allows "small generated ramp textures" and forbids image textures. A paint grid is generated in code from palette tokens, holds no picture file, and is at most 144×72 cells (41 KB of GPU memory). It is not a *ramp*, though, so the reading was put to Diego, who approved it with the plan ([D-094](../../docs/decisions.md)).

**Alternatives considered**:
- *Coarser grids with vertex colours* : no table needed, but Earth at 96×60 has clearly blockier coasts and still costs 11k triangles.
- *A procedural land formula in the shader*: can't draw real continents.
- *Level of detail per distance*: more objects and code; the budget doesn't need it.

## R2 · Where the planets are

**Decision**: positions from the JPL approximate orbital elements already in the study (mean longitude and its rate, perihelion, eccentricity, semi-major axis), with Kepler's equation solved by Newton steps. The Moon from its mean longitude plus the largest correction term. All pure functions of a date, in `src/universe/logic/ephemeris.ts`. No library.

**Measured** against NASA JPL Horizons (heliocentric longitude, ecliptic J2000):

| Body | 2010-06-15 | 2026-12-23 | 2027-07-01 | 2030-01-01 | 2050-01-01 | Our largest error |
|---|---|---|---|---|---|---|
| Mercury | 15.7 | 253.6 | 293.6 | 102.7 | 123.8 | 0.23° |
| Venus | 178.7 | 126.9 | 70.7 | 96.9 | 281.2 | 0.05° |
| Earth | 263.7 | 90.8 | 278.6 | 100.2 | 100.1 | 0.01° |
| Mars | 189.7 | 124.5 | 209.1 | 337.8 | 198.1 | 0.03° |
| Jupiter | 349.3 | 137.7 | 152.6 | 222.2 | 117.1 | 0.08° |
| Saturn | 184.0 | 13.6 | 20.2 | 52.9 | 298.5 | 0.10° |
| Uranus | 357.4 | 63.6 | 65.8 | 76.4 | 167.1 | 0.01° |
| Neptune | 326.7 | 3.2 | 4.3 | 9.8 | 54.3 | 0.02° |
| Pluto | 273.9 | 304.6 | 305.4 | 309.5 | 338.0 | 1.29° (0.63° today) |
| The Moon, degrees east of the sun | 33.8 | 164.9 | 316.9 | 317.8 | 97.9 | 0.19 days of phase |

All inside SC-001 (2° and one day). These numbers become the unit test's fixture.

**Alternatives considered**: *astronomy-engine* (planned for feature 09's sky) is far more exact than a poster needs and would add weight to the System now. *The study's shortcut series* for the true anomaly is up to 0.32° off for Pluto and unusable for the comet's long ellipse; Newton steps are exact for both.

## R3 · Two clocks, and the date in tests

**Decision**: the System reads `Date.now()` **once**, when it mounts. Every later position is `that date + time flown × rate`, where the time flown is the sum of the frame steps, so a pause (hidden tab, parked, card on a hidden page) picks up where it was.

| Clock | Rate | Drives |
|---|---|---|
| Planet clock | 87.969 days in 120 s | Planets, Pluto, the comet, both belts |
| Local clock | 92.7 minutes in 40 s | The Moon, other moons, the station, satellites, cloud drift, planets' own spin |

Near Earth, angles are measured **from the sun's direction**: the Moon's phase angle and the time of day run on the local clock, and Earth's place on its orbit runs on the planet clock. Both are right on arrival, and they stay believable for the whole visit. In the study, the Moon's phase drifted through a full month every 8 minutes, because Earth's year moved the sun around it.

With reduced motion both rates are multiplied by the existing `orbits.reduced` (0.15).

**Tests**: Playwright's `page.clock.install({ time })` before the page loads sets the date the site sees while timers keep working (checked in Playwright's docs). Unit tests pass the date as an argument.

## R4 · Earth's continents

**Decision**: a 144×72 land map in one short text constant, `src/universe/system/earth-land.ts`, made once by `scripts/earth-land.ts` from Natural Earth's 1:110m land outline and committed. The script takes the path of the downloaded file and isn't part of the build.

**Measured**:

| Grid | Text | Compressed |
|---|---|---|
| **144×72** | 1.7 KB | **0.5 KB** |
| 180×90 | 2.7 KB | 0.6 KB |
| 288×144 | 6.9 KB | 1.2 KB |

Land covers 28.9 % of the map (the real figure is about 29 %), and ten spot checks (Sahara, Greenland, Australia, the open Pacific, both poles and others) all came out right.

Deserts and ice are rules in code, as in the study: a few latitude and longitude boxes for the big deserts, and every land cell past a latitude for the ice. City lights are points at real places, shown only on the night side.

**Rationale**: no image, no runtime fetch, no new dependency and no page policy change. Natural Earth is public domain; the colophon credits it (FR-005).

**Alternatives considered**: *the `world-atlas` and `topojson-client` packages*, as the study uses from a CDN: two dependencies and about 18 KB compressed for the outline alone, for the same picture at this cell size.

## R5 · Pointing, range and labels as pure logic

**Decision**: the study's rules, moved into pure functions that take plain numbers. The scene projects each destination once per frame and hands over the list.

| Module | Answers |
|---|---|
| `logic/range.ts` (rewritten) | Which destination gets the land prompt: the smallest `(distance − radius) ÷ reach` at or under 1. Near Earth the satellites step aside inside their own orbits |
| `logic/pointing.ts` (new) | Which destination the pointer is on: the smallest `distance ÷ reach on screen`; the middle of the satellites' ring belongs to Earth |
| `logic/label-place.ts` (new) | Where the label and its leader line go: above when it fits, else below, always inside the screen; which names hide while Earth is small |
| `logic/reticle.ts` (new) | The reticle's size, and its stretch toward the black hole |

**Rationale**: these are the rules most likely to be wrong at the edges (two bodies in line, a label at the corner), and the cheapest to test as numbers.

## R6 · Landing and the camera

**Decision**: a landing is a pure timetable, `logic/landing.ts`, stepped by the stage driver like the autopilot and the warp. It returns the camera's place for a time `t`; the scene applies it.

- **Swoop:** 2.2 s from wherever the camera is to the framing F1, with the study's values. The card opens at 72 % of it, so it is readable about 2.1 s after pressing Land (SC-004 allows 3 s).
- **Landed:** the camera circles slowly and follows the destination on its orbit.
- **Take-off:** 1.3 s back to the flight camera, the ship beside the destination.
- **What's in the way** (a moon, a rock) is hidden while landed, except the sun, Earth and the black hole.
- **Which side to look from** is a rule per kind of destination: Earth from its sunlit side, turned aside when the Moon would be in front; the Moon's mission from beside the lander; the comet from the side.
- **Reduced motion:** a cut in, a cut out, and a still camera.

**Rationale**: GSAP isn't needed for this. The fake clock already steps the driver, so tests can stop at any point of a swoop.

## R7 · Journey phases

**Decision**: four new phases in the journey store: `printing`, `landing`, `landed`, `takingOff`, named as in [architecture.md](../../docs/engineering/architecture.md). A new field, `wanted`, holds the last place asked for while something is still moving, so quick Back and Forward presses end at the last one without playing the flights in between (FR-031).

An autopilot flight now ends in a landing (D-089). Until US2 is built, it ends beside the destination with the land prompt, as today, so US1 ships alone.

## R8 · The address and the browser's history

**Decision**: when the journey **settles**, the address follows, one change at a time. When Back or Forward moves the address, the journey follows. The full rules are in [contracts/routes.md](./contracts/routes.md).

| Settled as | Address change |
|---|---|
| Landed at A, address isn't A | `router.push(A, { scroll: false })`: one new entry |
| Flying, address is a destination, and our own push from `/system` brought it here | `router.back()` to that `/system` |
| Flying, address is a destination, any other way of getting there (shared link, Next mission, Back) | `router.replace('/system')` |

- **The push happens when the card opens,** not when the swoop starts, so a landing called off with Esc leaves no trace in the history. The page is prefetched when the swoop starts.
- **A real navigation, not `history.pushState`:** the destination's own page renders under the flight, so its title is set by the page itself, and a crash falls back to the right page.
- **"Our own push"** is one in-memory note, cleared by any Back or Forward.
- **Telling Back or Forward from a link:** browsers call a window's `popstate` listeners in the order they were added, whatever their capture flag, and Next.js can change the page inside its own. The flight's code loads too late to be first, so `src/plain/history-moves.ts`, part of the root layout, records each move from the moment it loads, and the address code asks it once per page change.

**One known oddity**: after going *back* to a card and taking off from it, the history can hold `/system` twice in a row, so one Back press appears to do nothing. It never lands on the closed card again, which is what FR-030 asks for.

**Alternatives considered**:
- *Marking entries in `history.state`:* Next.js keeps custom data on restored entries but drops it on its own navigations (`preserveCustomHistoryState` in its source), so it would break quietly on an update.
- *The Navigation API* (`navigation.entries()`) can read the entry behind, but Safari has it only from 26.2 and Firefox from 147. Two code paths would be needed to fix one harmless press.
- *Always pushing `/system` on take-off*, as the study does: Back would land on the card just closed.

## R9 · Arriving by address

**Decision**: the start decision gets a third answer, `arrive`, for destination addresses and `/system`. The page stays as it is while the universe loads behind it.

1. The plain page paints. After that, at idle, the device check runs under the same rules as on the home page.
2. With `arrive`, the loader fetches the hero's files and the System's, and the layer mounts **fixed and invisible but with its real size**. (Today's `hidden` layer has no size, so it would never draw.) The System is the first scene; the Observatory is never built.
3. When the System has drawn its first frame, S4 plays for 1 s, then the card opens.

**When the page wins instead**: the visitor scrolled, tapped, clicked or typed. The head script notes this from the very first moment, before React is running, in one attribute (`data-touched`). A reload that restores a scrolled position counts as reading. The download stops, and "Enter the universe" is on offer.

**A time limit** ([D-096](../../docs/decisions.md)): if the scene isn't ready after **8 s**, the page stays too. Without it, someone on a slow phone could be 20 seconds into reading when the page changes. Eight seconds is what the hero's loading screen already waits before it offers plain view.

**"Enter the universe" on these pages** (FR-034): the page stays readable, the button counts up ("Entering… 42%"), then S4 plays. Scrolling doesn't stop it, since the visitor asked. Pressing the button again does.

**S4 over the page**: each frame, the 2D canvas that draws the warp draws the growing dots, then copies the 3D canvas into them. The page stays visible between the dots. Tested: the copy works while the 3D canvas is invisible, the gaps are fully clear, and it took 1.1 ms a frame at 600×400.

**Preparing the scene behind the page** (final review): the System is built in slices with a pause after each object, and `compileAsync` prepares its shaders before the first frame (waiting at most 2 s). On an emulated phone with a 4x slower processor, the longest pause went from 500–660 ms on the preview to 116–139 ms on a local server.

**Alternatives considered**: *the study's version*, a full wash of sky colour with holes growing in it: simpler, but the text vanishes at once instead of being printed over. *A CSS mask on the layer:* a new mask image every frame.

## R10 · The cards

**Decision**: the cards reuse the plain pages' own components from `src/ui/cards/`, imported into the System's chunk, so the two can't differ (FR-023). The heading level becomes a setting, because the card's title is an `h2` in a dialog.

- **Cost**: the formatted text needs `react-markdown`, which today runs only at build time: **30 KB compressed**. The whole world goes from 267 KB to about 310 KB of 4 MB. No page's first load changes. It is already a dependency.
- **Where**: in the HUD's place in the page, outside the layer hidden from assistive technology.
- **Focus**: a modal dialog. Tab goes around inside the card. The HUD stays clickable by mouse and touch, because the spec keeps its buttons working while landed, so it isn't made inert.
- **Laptop and phone** are one component with two looks, chosen by CSS. A resize keeps the text position, the selected role and the focus, because nothing is rebuilt.
- **Share**: the phone's share sheet where the browser has one, else copy, else the address in a selected text field.

**Alternatives considered**: *turning the markdown into HTML at build time* saves the 30 KB, but needs a second path for the same text and `dangerouslySetInnerHTML`. Worth it only if the world budget gets tight. *Moving the real page's own card out of the page under the flight:* no extra code, but it depends on the navigation having finished, and React doesn't expect its elements to be moved.

## R11 · Memory

**Decision**: one scene at a time, as today. Every texture, geometry and material goes through the existing `track` list and is freed with the scene; paint grids are added to it. A landing creates nothing on the GPU. The check is feature 03's, with ten landings (SC-009).

## R12 · Security policy and dependencies

**No new dependency and no policy change.** Checked piece by piece:

| Piece | Policy |
|---|---|
| Land map, orbital elements | In the script files |
| Paint grids | Built in memory, no image request |
| The longer head script | The build already recomputes its hash for every page |
| Copy and share | Allowed for the page itself by default; `vercel.json` doesn't restrict them |
| `mailto:` links | A navigation, not covered by `form-action` |

## R13 · Old values and old rules

- **`sp:last` can hold `/dev/null`** from feature 03. It can't be landed on now, so it no longer counts as a valid last destination and Continue flight doesn't show for it.
- **Projects with the same date** are already ordered by title everywhere on the site (`content/index.ts`). The missions use that same order. The spec's "order of the content list" means this list.

## R14 · Where the flight starts

**Decision** ([D-097](../../docs/decisions.md)): the study's spot beside Earth, and when something is in range there, the first clear spot found by turning around Earth in steps of 15°, a little to each side in turn. A pure function of the positions, in `logic/start.ts`.

**Measured** for every day of 20 years from 2026-12-23, with the planets, the four asteroids and the comet:

| Start | Days with something in range | Days inside a planet |
|---|---|---|
| The study's fixed spot | 311 of 7,305, all Mars (next: 11 February to 7 March 2027) | 16 |
| With the turn | **0**; the usual spot on 6,994 days, at most 60° away on the rest | 0 |

Nothing else comes near the chosen spot: the closest are an asteroid (7.0 units off, reach 4.0) and Venus (9.2 units off, reach 4.4).

**Alternatives considered**: *a fixed spot further out or on the sun's side*: Mars, or Venus, moves through any single one. *Making Mars's reach smaller*: it would feel different from every other planet.
