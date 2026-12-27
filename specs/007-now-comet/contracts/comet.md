# Contract: The comet and its view

## The model

- A Group named `comet`, with the rock and the mesh `comet-tail`, whose own +X points away from the sun.
- 3 draw calls, under 2,000 triangles, the same on every device tier.
- The rock covers the trail's root from every side. Bodies in front of the trail cover it in flight.
- Its place, its swell when pointed at, and what a pointer hits: as today.
- Freed with the scene.

## Movement

| | Normal | Reduced motion |
|---|---|---|
| Rock | one turn in 32 s | holds still where it is |
| Tips | ± 5 % in 13 s | at rest |
| Bulge | one every 11 s | none |
| Path and direction | the planets' clock | the slowed clock |

A change of the setting applies in the next frame. Paused, hidden or under the terminal, nothing moves, and it goes on without a jump.

## The landed view

- From ahead and a little above; the rock in front, the trail running away behind it, up and to the right.
- The rock with its outline and the trail with its longest tip lie inside the [free area](../data-model.md) at every moment.
- The distance along the view, and so the rock's size on screen, changes by less than 1 % a second. The camera sways by 0.15 rad around the comet; with reduced motion not at all.
- The swoop, take-off, card, address, focus and announcements: feature 004's contracts, unchanged.
- A planet or the Moon in front of the rock or the trail steps out of view until it has passed. At the comet this includes Earth, with its station and satellites, and every small thing: rocks of the belts, the experiments' asteroids, mission craft. They shrink away in 0.3 s and grow back; a hidden destination keeps its place in the autopilot. The sun is always behind the camera.

## Labels

Every flight label has a hard 2 px ink edge around its letters. Place, size and colours as before. In forced colours the browser drops the edge, as it drops today's shadow, and gives the letters its own colours.

## Tests

- **Unit:** direction at 100 moments (SC-001) and length along the path; the outline's movement per small turn, at five heights and along the axis (SC-002); the view at 13 sizes over 20 minutes from five dates (SC-003); steady distance; who steps aside, small things included, at 100 moments (SC-003); the rock's points equal today's hero.
- **Browser:** `now-comet.spec.ts`: quickstart 2, 3, 5 and 8; `failure.spec.ts`: 22.
- **Pictures, looked at:** 1, 6, 7 and 9. **By hand:** 4; the unit tests cover the same path.
