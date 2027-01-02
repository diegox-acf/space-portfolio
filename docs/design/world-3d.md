# 3D world

How the world is built and kept fast. References: `explorations/space-mood-study.html` (mood C, built entirely in code) and `explorations/space-real-system-study.html` (the real solar system, [D-084](../decisions.md) to [D-087](../decisions.md)).

## Code-first models

Every model is generated in TypeScript from primitives and simple procedural geometry. No model files in v1 (Blender is in [later.md](../later.md)).

| Object | Built from | Rough triangles |
|---|---|---|
| Sun | Sphere + striped poster disk (shader bands), flat corona ring | 2k |
| Planets (8) and Pluto | Spheres painted per grid cell in the toon shader, from what each really looks like: Mercury's craters, Venus's bands, Mars's red and ice caps, Jupiter's bands and Great Red Spot, Saturn's bands and rings, Uranus tipped 97.8° with a thin ring, Neptune's dark spot, Pluto's heart | 1–5k each, hull not counted |
| Earth | Painted sphere: continents rasterised from Natural Earth 110 m, polar ice, deserts; city lights as points shown only on the night side; small flat cut-paper cloud puffs; axis tilted 23.44° | 5k, hull and clouds not counted |
| Moons | The real ones: the Moon (painted with its maria and rayed craters, one face to Earth), Phobos and Deimos, the four Galilean moons, Titan, Triton | 300 each; the Moon 5k |
| Asteroids | `InstancedMesh`: 3–4 noise-displaced icosahedron variants | 80–200 each, ~150 instances |
| Space station | Cylinders, boxes and tori: a core + 5 docked modules with patches | 5k |
| Probes (4) | Box body, dish, solar panels | 600 each |
| Mission craft (6) | Flyby craft on its bent path, orbiter, entry probe (heat-shield cone); nothing stands on the ground ([D-161](../decisions.md)); boxes, cylinders and cones merged by material | 600–1.5k each |
| Satellites (6) | Instanced small boxes + panels, two in each of three planes at 55° around Earth | 100 each |
| Ship (V2 rocket) | Lathe body, 3 fin extrusions, window disc, flame cone | 1.5k |
| Black hole ([D-053](../decisions.md)) | Void sphere + wide, almost edge-on disk ring with band shader, its far half bent up over the hole as the hump and narrowing to E's arc outline ([D-064](../decisions.md)); outer edge at 4.2 times the hole's radius ([D-069](../decisions.md)) + one camera-facing lensed image (arc below, thin `sun` photon ring). Reference: `explorations/space-blackhole-study.html`, option E | 8k |
| Comet (/now) | The hero's asteroid ([D-125](../decisions.md)): its rock with a thick ink outline, and its trail of three tapered bands (`orange` with an ink edge, `sun`, `cream`) as nested cones in one mesh that points away from the sun ([D-126](../decisions.md)) | < 2k |
| Observatory | Hill (flattened half ellipsoids with a rim-lit edge), dome (half sphere + slit), door and windows, telescope (a refractor of cylinders: tube, dew shield, rings, focuser and eyepiece, merged by material) ([D-055](../decisions.md), [D-068](../decisions.md)); radio mast with a `red` light and radio dish aimed at the black hole, merged by material ([D-063](../decisions.md)) | 7.5k |
| Stars | `Points` (one draw call per field) | – |
| Hero sky placeholders ([D-071](../decisions.md)) | Two constellations (`LineSegments` + small star discs) and three small planets (toon spheres with latitude bands or craters, ink hulls; one with two rings), far away. They stay; the real sky has its own screen ([D-138](../decisions.md)) | ~3k |
| The real sky (Sky, [D-143](../decisions.md)) | Not 3D: stars, constellation lines, Moon, planets, names and the skill constellations (✦ sized by tier, `orange` joins) are drawn on a 2D canvas behind the hill | – |
| Orbit lines | One thin line per orbit: the real ellipse drawn through the log scale, faint `cream` | – |
| Kuiper belt | `InstancedMesh` of the asteroid variants past Neptune | as the asteroids |
| Planet 404 (Planet Nine, [D-086](../decisions.md)) | Dark sphere with ice fields and a cream pole, a flag with an orange lamp ([D-151](../decisions.md)). Drawn only from beyond the edge, where the station and the satellites aren't, and once the ship is within 80 units of it ([D-153](../decisions.md), [D-158](../decisions.md), [D-159](../decisions.md)); from inside, the lamp alone | 2.5k with its outline |

Total in view stays well under the 150k-triangle budget. Effects (warp streaks, ship exhaust, eaten letters, the hero asteroid's trail and shards) are not models; the hero asteroid itself is one asteroid variant; they live in their feature files.

## Materials and shading

- **One shared toon material** family: `MeshToonMaterial` (or a small custom shader) with a **3-step gradient ramp** built from palette colours. Each object picks base colours from P1 tokens; there are no texture files.
- **Ink outlines:** inverted hull (a slightly larger back-face copy in `ink`), cheap on every tier. Thickness tuned per object scale.
- **Lighting:** in the system, a point light at the sun, so every body is lit on its sunward side, plus a low ambient; in the Observatory, one directional light. No real-time shadows (shading comes from the toon ramp).
- **Post-processing:** none in feature 02: the page's grain overlay covers the canvas ([D-060](../decisions.md)). When a feature needs halftone or bloom, it adds one combined pass for **paper grain + halftone**, with **bloom** only on the high tier, limited to the sun and the black-hole disk.

## Scenes

Only one scene is mounted at a time; the other is disposed (geometries, materials, render targets).

| Scene | Contents | Camera |
|---|---|---|
| **Observatory** | Hill, dome, sky gradient, made-up stars, black hole, name letters | Fixed, looking up; parallax nudge; limited drag |
| **Sky** (feature 09, [D-138](../decisions.md)): a second area of the Observatory, not a scene of its own ([D-143](../decisions.md)) | The visitor's real stars, Moon and planets, real and skill constellations, and the Observatory's hill with the dome, mast and dish, which stays in place | Turns all the way round and up to the top of the sky; about 120° wide on a laptop, 50° on a phone ([D-139](../decisions.md)). The black hole and the made-up stars show with it only during the turn ([D-140](../decisions.md)) |
| **System** | The real solar system ([D-084](../decisions.md)): the sun, planets, moons, Earth with the station and satellites, mission craft, both belts, the comet, probes, the far black hole, static star field, ship | Three flight cameras: top-down, chase, high chase ([D-073](../decisions.md)); orbit camera (landed); autopilot paths stepped by the frame driver with token easings ([D-080](../decisions.md)); swoops |

## Layout

The system is the real one ([D-084](../decisions.md)); the bends below keep it flyable and are stated in the colophon.

- **Plane:** everything lies on the ecliptic plane, since the flight is planar (D-079). The station's and the satellites' orbits keep their real tilt.
- **Distance:** a log scale, `7 + 14.5 · ln(a / 0.2 AU)` world units, so the order is real and every destination is ≤ ~10 s of manual flight with boost and ≤ 3 s by autopilot. The edge is at 100 units, which is the heliopause (120 AU), and the scale ends there. Planet Nine is far past it, at 220, up to 5 s by autopilot ([D-153](../decisions.md), [D-159](../decisions.md)).
- **Size:** `(radius ÷ Earth's radius)^0.4`, Earth = 1 unit; the Moon 30% under that. Moon and spacecraft orbits are drawn much closer than real; the rocket is about Earth's size.
- **Positions and clocks** ([D-085](../decisions.md)): planets start where they are on the visit's date, from their mean orbital elements (true anomaly from the mean anomaly; within about a degree), and move on a planet clock with real speed ratios (Mercury 2 minutes an orbit). The Moon, the station, the satellites and cloud drift run on a slower local clock (the station circles Earth in about 40 s). Earth's spin matches the real time of day (UTC); the Moon shows today's phase. Both are measured from the sun's direction and run on the local clock, so they stay right while Earth moves on its orbit ([D-094](../decisions.md)). Tests set the clock.
- **The start** ([D-097](../decisions.md)): beside Earth, on the side away from the sun. When a planet is close enough to put the ship in its land range (Mars, for a few weeks every two years), the ship starts at the nearest clear spot around Earth instead.
- **The comet is made up** ([D-097](../decisions.md)): a long ellipse (18 AU, eccentricity 0.965) that reaches the sun 1.4 years after the visit's date, so it is always on its way in. The colophon says so.
- **Derived from content:** missions go to the bodies nearest home, newest first (the Moon, Venus, Mars, Mercury, Jupiter, Saturn, then Uranus, Neptune); the craft comes from `scope`; asteroid names from experiments; probe count from extras; one satellite per stack category.
- **The black hole** is drawn far beyond the edge (about 300 units) in the real direction of the galactic centre (ecliptic longitude 266.8°, latitude −5.5°).
- **Beside the black hole** ([D-119](../decisions.md), [D-121](../decisions.md)): a second area of the same scene, reached by a short warp. The hole has a radius of 4 units and its disk one of 16.8; the pull begins at 24, unmarked; the ship rests at 29; the edge is at 70. The whole sky moves instead of the ship, so the solar system hangs 300 units away in its true direction. Its small bodies aren't drawn from there.

## Text in 3D

- The hero name's moving letters are drawn on a 2D canvas above the HTML name, in the page's own font, and the asteroid's trail on a 2D canvas behind it ([D-060](../decisions.md)). No SDF text in feature 02.
- Labels, cards and HUD are DOM, positioned from projected 3D points; never 3D text.

## Device tiers

Detected at start (GPU benchmark with detect-gpu, screen size, `pointer: coarse`, Save-Data) and adjusted at runtime with drei's `PerformanceMonitor`.

**Sharpness is a setting of its own** ([D-164](../decisions.md)): a laptop's follows its tier, and a phone starts at 2 (1.5 with data saver or a slow connection) although its tier is low. Each time the frame rate stays low, tier and sharpness both go down one step: 2, 1.5, 1. A phone steps down below 28 frames a second.

| Tier | DPR cap (laptop) | Bloom | Stars (hero) | Asteroids | Notes |
|---|---|---|---|---|---|
| **High** | 2 | On, from the feature that adds the post pass | all (≈1.6k) | 150 | Lensing distortion on the hero black hole later, if wanted: feature 02 draws the lensing as black hole E's hump (D-060) |
| **Medium** | 1.5 | Off | all | 100 | Default for laptops without a strong GPU |
| **Low** | 1 | Off | ≈800 | 50 | Default for phones, which start at 2 |
| **None** | – | – | – | – | Plain view (no WebGL or failed benchmark) |

Neither the tier nor the sharpness rises again in a session.

## Budgets (per scene, in view)

| Metric | Budget |
|---|---|
| Hero download (code + data) | < 1 MB compressed |
| Whole world download | < 4 MB compressed |
| Triangles | < 150k |
| Draw calls | < 100 (instancing for asteroids and satellites) |
| Frame rate | 60 fps laptop, 30+ fps mid-range phone |
| Textures | No picture files; small tables generated in code only: toon ramps and paint grids ([D-094](../decisions.md)) |

Budgets are checked in feature acceptance criteria and in [engineering/quality.md](../engineering/quality.md).

**Real system (feature 04, [D-094](../decisions.md)):** at most **80 objects and 140k triangles in the whole scene**, on every tier, checked by a unit test. Painted bodies are low-poly spheres reading a **paint grid**: a small colour table built in code from palette tokens (Earth 144×72 cells, the Moon 96×60, the rest 64×40 or less), never smoothed. Craft, moons, satellites, clouds and rocks are instanced. Measured on the high tier: the study's start view takes 74 draw calls and 145k triangles, the same view with paint grids 62 and 84k.

**System scene (feature 03, replaced by feature 04):** measured in the flight study at the high tier, the whole scene is 85 objects and 74k triangles (45 draw calls in view at the sun). It is merged to **at most 70 objects** (named asteroids into the belt instances, moons into their planet, one nebula mesh, instanced dust), so even everything in view stays under 100 draw calls with room for features 06, 07 and 09. Triangles: about 74k high, 66k medium, 58k low.

## Performance habits

- Instancing for repeated objects; merged static geometry where possible.
- Frame loop on demand when nothing moves (e.g. card open with reduced motion); pause when the tab is hidden.
- No allocations inside `useFrame`; reuse vectors.
- Dispose everything on scene unmount; handle WebGL context loss by switching to plain view.
