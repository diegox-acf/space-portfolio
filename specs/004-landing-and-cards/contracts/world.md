# Contract: The Real System

What the map must contain and what tests can read. Values: [data-model.md](../data-model.md). Rules: [concept-and-map.md](../../../docs/experience/concept-and-map.md) and [world-3d.md](../../../docs/design/world-3d.md).

## Where everything is

| Destination | Place | Landable |
|---|---|---|
| `/about` | The sun | Yes |
| `/contact` | Earth | Yes |
| `/experience` | The station, low Earth orbit at 51.6°, one module per role | Yes |
| `/stack` | One satellite per category that has tools, on three orbits at 55° | Yes |
| `/projects/…` | Missions, in the order in data-model › Mission | Yes |
| `/experiments/…` | Named asteroids in the main belt | Yes |
| `/extras/…` | Probes past the Kuiper belt | Yes |
| `/now` | The comet, tails away from the sun | Yes |
| `/dev/null` | The black hole, 300 units out toward ecliptic longitude 266.8°, latitude −5.5° | No, opens its page |

Scenery notes: "[Body]: no mission yet." for a body without a project; "The black hole is far beyond the solar system." for the black hole.

## The start

Beside Earth, 6.4 units out and 1.2 aside, facing the sun. When something is in range there, the nearest clear spot around Earth instead (data-model › Start). Nothing is in range on any date. The edge is at 100 units.

The comet's path is made up and starts the same on every visit (data-model › Comet).

## Names tests can read

Objects carry a `name`, read through three's devtools hook as in feature 03:

| Name | Object |
|---|---|
| `ship` | The rocket |
| `body:<id>` | Each planet, Pluto and the Moon |
| `at:<path>` | Each destination's anchor |
| `comet-tail` | The tail; its direction is checked against the sun |

## Checks

| Check | Limit |
|---|---|
| Objects in the whole scene, every tier | ≤ 80 |
| Triangles in the whole scene, every tier | < 140,000 |
| Draw calls and triangles at the start, at Earth and at the satellites | < 100 and < 150,000 |
| Planet longitudes on the five dates in [research R2](../research.md) | within 2° |
| The Moon's angle from the sun on those dates | within 12° (one day) |
| Destinations in range at the start, every day for 20 years from 2026-12-23 | 0 |
| Any destination from the start, by hand with boost, on the five dates | ≤ 10 s |
| Everything in range or pointed at resolves to one destination | Always |
