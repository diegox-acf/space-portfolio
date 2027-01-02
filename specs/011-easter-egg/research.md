# Research: Planet 404

> **Changed by D-159** (Diego's first try): the planet is at 220 units instead of 119.2, and the aim is 0.1 rad instead of 0.15. The numbers below are from before that.

Phase 0 of [plan.md](./plan.md). Each entry: decision, why, what else was looked at. "Tried" means run against this repo on 2026-12-31 with throwaway tests, which are not kept.

## R1: Where the planet is, and how big

**Decision**: at Planet Nine's predicted aphelion, on the site's own scales: ecliptic longitude **44°**, **460 AU**, so **119.2 units** from the sun. Radius **1.5 units**, as in the picked study. It doesn't move during a visit.

**Why**: an eccentric body spends most of its time far out, so aphelion is where it most likely is. [Brown & Batygin 2021](https://arxiv.org/abs/2108.09868) give an aphelion of 460 (+200/−110) AU, an inclination of 16 ± 5° and a median ascending node of 97°, and place the peak of the probability, "the predicted aphelion position", near right ascension 45°. On that orbit this is longitude 44° (my conversion). `distanceFromSun(460)` is 119.2. The heliopause (about 120 AU) comes out at 99.8 on the same scale, which is where the edge already is (100): "leaving the heliopause…" is true to scale.

- The black hole is at 267°, 137° away: its warp offer (within 34°) never meets the lamp.
- Radius 1.5 is 2.8 Earths by `bodySize`. The 2021 paper assumes about 2.1 for its median mass, [Fortney et al. 2016](https://arxiv.org/abs/1604.07424) 2.7 to 6.
- The nearest probe is the fourth, 33 units away: its prompt (4.3 units) doesn't get in the way.
- The planet lies on the flight plane like everything else (D-079). Its real latitude there would be −13°.

**Looked at**: 380 AU, the orbit's semi-major axis (116.5 units, too close to the edge for the reveal); longitude 61° from the older 2016 prediction; a third area like the black hole's (a warp and a second origin for a body that fits on the scale as it is).

> **Changed by D-159 (2026-12-31):** Diego wanted a longer flight. The direction stays; the distance is 220 units, and the map's scale ends at the edge.

## R2: The three seconds

**Decision**: a pure module, `logic/heliopause.ts`, steps beside `stepFlight`. The rule and its numbers are in [contracts/way-through.md](./contracts/way-through.md). In short: the count starts only **inside** the edge, on course for the lamp and under power; while it runs, the edge neither turns nor stops the ship but holds it back; after 3 s it lets go.

**Why**: tried against the real flight code.

| Tried | Result |
|---|---|
| Count anywhere past 88 units while pointing at the lamp | Fails SC-001. A ship at full thrust with nobody steering bounces along the edge, points at the lamp by chance and gets through from 8 to 15 of 36 directions |
| Count starts only between 88 and 100 units | From 36 directions only the lamp's gets through before being turned back, with and without boost |
| The same, 40 s at full thrust and nobody steering | Aim within 0.15 rad: never without boost, from 3 directions with it. Within 0.2 rad: 2 and 5. So the count starts at 0.15 |
| By hand from three places, with and without boost | Through exactly 3.0 s after the count starts, at 104 to 107 units; the planet in reach 1.8 to 2.6 s later |

What is left is a ship that really does fly straight at the lamp for three seconds, which FR-003 lets through.

**Not tried**: the wider aim that keeps a running count (0.3 rad), which is there so that one tap of a key doesn't lose it. It is tuned when Diego flies it.

**Looked at**: a circle around the lamp instead of an aim (a ship sliding along the edge crosses it); opening the edge from the start (nothing to push against).

## R3: Beyond the edge

**Decision**: no new area. The journey gets one field, `outside`: `null`, `'through'` or `'lost'` (R8). While it is set, the flight's edges are centred on the planet (soft at 22 units, hard at 27). Back within 100 units of the sun it is `null` again, with nothing to hold the ship up.

> **Changed by D-159:** the edges are a lane from the edge to the planet, and the planet is dark until the ship is within 80 units of it.

**Why**: `stepFlight` already takes its edges as an argument; it only needs a centre. The planet is at its true place, so autopilot flights, the camera and the light work as they are.

The planet is **dark until the ship is through**: from inside only the lamp is drawn. Outside, the station and the satellites aren't drawn, as beside the black hole (D-119), so the scene stays under its 80 objects and 140k triangles: they are 90 units away, and the station alone has 8,776 triangles. The other craft stay, since the probe beside the way through has its name there. Today it has 74 objects, and up to 139,186 triangles with eight missions.

## R4: The lamp

**Decision**: one point of light with a constant size on the screen (7.5 px, 9 px on a phone, from the study) at the lamp's place on the flag. The rhythm is the study's list of beats, as tokens: 11.3 s a round, 1.4 flashes per second at most. It fades in between 70 and 85 units from the sun, so it is noticed past the Kuiper belt and not from Earth.

- **Reduced motion**: lit all the time, in a dotted ring, both in the same object.
- **Top-down camera**: the lamp is up to 31 units ahead and the picture shows about 14. While the ship is past 85 units and the lamp is ahead, it is drawn at the picture's border in its direction. Diego looks at this at the gate.
- **No name, no pointing**: a click or tap toward it steers, as toward any empty place.

**Looked at**: a mesh with a real size (under a pixel at 30 units); a DOM element over the canvas (assistive technology and tests would find it).

## R5: The stars stretch

**Decision**: the warp's streak painter draws them on its own canvas: a new `stretch(level, x, y)` with the streaks only, no wash, no rocket and no flash, from the lamp's place on the screen. The level grows with the square of the time held and falls over the 2.4 s after. Reduced motion: the picture fades to the night colour and back on the same canvas.

**Why**: the canvas, its driver and its seeded streaks exist, and G2 was drawn after them. `painter.ts` is in the hero's files, so this counts toward FR-025's 1 KB.

**Looked at**: 3D lines as in the study (one more object, and lines are 1 px wide on most devices).

## R6: A place without an address

**Decision**: the id is `.planet-404`. It isn't a path, so it can't meet one. It is **not** in `destinationList`, from which the map, the sitemap, the autopilot, the terminal's tree and `PLACES` are made. The world adds it as a place of its own, landable only while `outside` is `'through'` or the autopilot is on its way there.

| Where an id is taken for an address today | With the planet |
|---|---|
| `settle()` | Landed there counts as free flight: at `/system` nothing changes; from another card's address it goes back to `/system` as after a take-off |
| `writeLast` | Skipped (FR-009) |
| The card's footer | Take off only |
| The port's `go()` | Knows it beside `PLACES` |

**Why**: FR-013 holds by construction: nothing has to filter it out. The one test that says "Planet 404 is never a destination" stays true.

**Looked at**: a flag on a destination (every list would need a filter, and one forgotten filter gives it away); a real page (D-151 and the spec say it has none).

## R7: Found

**Decision**: `src/state/found-404.ts`, a small store on `localStorage` key `sp:found404` with a memory fallback, in the pattern of `seen-now.ts`. `find()` returns true only the first time, and then the announcement is made. The two bars, the autopilot's list and the terminal read it. No plain page's code imports it.

## R8: The 404 page has to be an ordinary page

**Decision**: the page becomes a route of its own, `app/lost/page.tsx`. After `next build`, `finalize-export.ts` saves its HTML as `404.html` and deletes `lost*`, so `/lost` itself doesn't exist. `app/not-found.tsx` shows the same component, for `pnpm dev`.

**Why**: tried in a browser on the current build.

| From an unknown address | Today's `404.html` | An ordinary page, answered with 404 |
|---|---|---|
| A link to another page | Next.js fetches the page's data, then **reloads the document** | Changes in place |
| The address replaced by `/system`, then a link | Reloads the document | Changes in place |
| Back afterwards | Reloads | In place |

After "Autopilot home", the first landing pushes an address. With today's page that would end the running universe in the middle of the flight. I didn't look for the cause inside Next.js; the browser test in [quickstart.md](./quickstart.md) (scenario 14) watches the behaviour, also after an update.

**Looked at**: `history.replaceState` (the reload only comes later); a full reload to `/system` after the flight home (loads the universe twice); Next.js's experimental global 404 page (still a page of its own kind).

## R9: Arriving lost

**Decision**: the page carries `data-lost` on its frame. The gate reads it and treats the address like a place's: page first, then the print-in, with the same rules for who wins (D-091, D-096). The arrival prints in **free flight** with `outside: 'lost'`, the ship beside the planet and facing it.

- **From inside the site**: a link to an unknown address always loads the document, so the gate would start. It doesn't when `document.referrer` is this site (D-092): "Enter the universe" is there instead, and arrives in the same scene.
- **While `lost`**: no landing, no prompt, no label. The box from the study ("404 · lost in space", **Autopilot home**, **Plain view**) stands below; the bar is there as in any flight.
- **Autopilot home** (or Esc): a flight to the usual spot beside Earth that ends in free flight, a new autopilot target, `home`. The address becomes `/system` when it starts, by replacing the wrong one.
- **Steering back in by hand** ends `lost` as well. Taking over during the flight home shows the box again.

## R10: One drawing, three uses

**Decision**: `src/lib/planet-404-ground.ts` holds the planet's patches of colour as places and sizes on a sphere. From it come the 3D planet's paint grid, the poster's flat drawing and the patch's zero. The poster is an SVG in the page's HTML, drawn on the server: no JavaScript, nothing to download.

**Why**: Diego was told the poster would match the 3D planet better than in the study. With one list they can't differ.

3D: one sphere (32 × 18) with a paint grid, the flag with "404" as a paint grid (no text in 3D), one ink hull for both, the lamp: at most 5 objects and 2,500 triangles. `world-3d.md` says 1k and is corrected; the total is unchanged because the station and the satellites step aside (R3).

## R11: The patch as a file

**Decision**: two static routes, `/planet-404-patch.svg` and `/planet-404-patch.png`, built like `favicon.svg` and `og.png`. The numerals are paths, so they look the same everywhere; the ring's text is text with a fixed length. The card links to both with `download`.

**Looked at**: a file made in the browser on click (blocked by the page policy's `img-src 'self'` for the PNG); committed files (they would drift from the drawing).

## R12: The hint

**Decision**: one extra in the content has `signal: true`. Its card, its page and its text in the terminal end with "Its last report mentions an odd signal beyond the heliopause." The content check gets rule **V14**: when there are extras, exactly one has it. The world gives that extra the fourth probe's place, the nearest to the lamp. Today that is `extra-4`, so nothing moves.

## R13: What must not grow

| | Now | Limit |
|---|---|---|
| Hero files | 267.9 KB | + 1 KB: painter, journey, print-in |
| A plain page's first load | 129.6 to 132.1 KB | + 0.5 KB: the gate's two questions |
| Terminal | 39.7 KB | 60 KB |

Everything else (planet, flag, card, box, way through) goes into the system's files (70.3 KB of a 338 KB world, limit 4 MB).
