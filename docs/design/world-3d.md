# 3D world

How the world is built and kept fast. Reference: `explorations/space-mood-study.html` (mood C, built entirely in code).

## Code-first models

Every model is generated in TypeScript from primitives and simple procedural geometry. No model files in v1 (Blender is in [later.md](../later.md)).

| Object | Built from | Rough triangles |
|---|---|---|
| Sun | Sphere + striped poster disk (shader bands), flat corona ring | 2k |
| Planets (6) | Spheres with band/crater patterns in the toon shader; optional ring | 1–3k each |
| Moons | Low spheres | 300 each |
| Asteroids | `InstancedMesh`: 3–4 noise-displaced icosahedron variants | 80–200 each, ~150 instances |
| Space station | Cylinders, boxes and tori: a core + 5 docked modules with patches | 5k |
| Relay beacon | Mast, dish (lathe), blinking light | 1k |
| Probes (4) | Box body, dish, solar panels | 600 each |
| Satellites | Instanced small boxes + panels on a ring | 100 each, ~20 |
| Ship (V2 rocket) | Lathe body, 3 fin extrusions, window disc, flame cone | 1.5k |
| Black hole ([D-053](../decisions.md)) | Void sphere + wide, almost edge-on disk ring with band shader, its far half bent up over the hole as the hump and narrowing to E's arc outline ([D-064](../decisions.md)); outer edge at 4.2 times the hole's radius ([D-069](../decisions.md)) + one camera-facing lensed image (arc below, thin `sun` photon ring). Reference: `explorations/space-blackhole-study.html`, option E | 8k |
| Nebula | 6–10 flat cut-paper shapes (shape geometry) with halftone shader | < 1k |
| Protostars (~3, /now) | Small `sun` core sphere with an ink outline + a thin dust disk (one ring of instanced specks per star) | 500 each |
| Observatory | Hill (flattened half ellipsoids with a rim-lit edge), dome (half sphere + slit), door and windows, telescope (a refractor of cylinders: tube, dew shield, rings, focuser and eyepiece, merged by material) ([D-055](../decisions.md), [D-068](../decisions.md)); radio mast with a `red` light and radio dish aimed at the black hole, merged by material ([D-063](../decisions.md)) | 7.5k |
| Stars | `Points` (one draw call per field) | – |
| Hero sky placeholders ([D-071](../decisions.md)) | Two constellations (`LineSegments` + small star discs) and three small planets (toon spheres with latitude bands or craters, ink hulls; one with two rings), far away. Feature 09 replaces them with the real sky | ~3k |
| Skill constellations (Observatory) | `Points` for the skill stars (size by tier) + `LineSegments` for the `orange` joins; labels are DOM | – |
| Orbit lines | One thin line loop per orbit, faint `cream` (one `LineSegments` for all) | – |
| Gravity-trap ring | Flat dashed ring around the black hole (ring geometry + dash shader), `red` | < 200 |
| Planet 404 | Lumpy sphere + little flag | 1k |

Total in view stays well under the 150k-triangle budget. Effects (warp streaks, ship exhaust, eaten letters, the hero asteroid's trail and shards) are not models; the hero asteroid itself is one asteroid variant; they live in their feature files.

## Materials and shading

- **One shared toon material** family: `MeshToonMaterial` (or a small custom shader) with a **3-step gradient ramp** built from palette colours. Each object picks base colours from P1 tokens; there are no texture files.
- **Ink outlines:** inverted hull (a slightly larger back-face copy in `ink`), cheap on every tier. Thickness tuned per object scale.
- **Lighting:** one directional light from the sun's position plus a low ambient. No real-time shadows (shading comes from the toon ramp).
- **Post-processing:** none in feature 02: the page's grain overlay covers the canvas ([D-060](../decisions.md)). When a feature needs halftone or bloom, it adds one combined pass for **paper grain + halftone**, with **bloom** only on the high tier, limited to the sun and the black-hole disk.

## Scenes

Only one scene is mounted at a time; the other is disposed (geometries, materials, render targets).

| Scene | Contents | Camera |
|---|---|---|
| **Observatory** | Hill, dome, sky gradient, stars (real-time sky, feature 09), skill constellations, black hole, name letters | Fixed, looking up; parallax nudge; limited drag to look around |
| **System** | All destinations, asteroid belt, satellites, nebula, black hole, static star field, ship | Three flight cameras: top-down, chase, high chase ([D-073](../decisions.md)); orbit camera (landed); autopilot paths stepped by the frame driver with token easings ([D-080](../decisions.md)); swoops |

## Layout

- The system lies on one plane (the ecliptic). The sun is at the origin; destinations are placed outward in the map order ([experience/concept-and-map.md](../experience/concept-and-map.md)).
- **Derived from content:** project order from `date` (newest closest), planet radius from `scope`, moons from `moons[]`, asteroid names from experiments, probe count from extras.
- Not to scale: distances compressed so any destination is ≤ ~10 s of manual flight from the sun, and ≤ 3 s by autopilot.
- Orbits are slow (minutes per revolution) so landing targets barely move.

## Text in 3D

- The hero name's moving letters are drawn on a 2D canvas above the HTML name, in the page's own font, and the asteroid's trail on a 2D canvas behind it ([D-060](../decisions.md)). No SDF text in feature 02.
- Labels, cards and HUD are DOM, positioned from projected 3D points; never 3D text.

## Device tiers

Detected at start (GPU benchmark with detect-gpu, screen size, `pointer: coarse`, Save-Data) and adjusted at runtime with drei's `PerformanceMonitor`.

| Tier | DPR cap | Bloom | Stars (hero) | Asteroids | Nebula layers | Notes |
|---|---|---|---|---|---|---|
| **High** | 2 | On, from the feature that adds the post pass | all (≈1.6k) | 150 | 10 | Lensing distortion on the hero black hole later, if wanted: feature 02 draws the lensing as black hole E's hump (D-060) |
| **Medium** | 1.5 | Off | all | 100 | 8 | Default for laptops without a strong GPU |
| **Low** | 1 | Off | ≈800 | 50 | 5 | Default for phones |
| **None** | – | – | – | – | – | Plain view (no WebGL or failed benchmark) |

The tier can drop at runtime if frame rate stays low; it never rises above the start tier in a session.

## Budgets (per scene, in view)

| Metric | Budget |
|---|---|
| Hero download (code + data) | < 1 MB compressed |
| Whole world download | < 4 MB compressed |
| Triangles | < 150k |
| Draw calls | < 100 (instancing for asteroids and satellites) |
| Frame rate | 60 fps laptop, 30+ fps mid-range phone |
| Textures | None required; procedural only (small ramp textures allowed) |

Budgets are checked in feature acceptance criteria and in [engineering/quality.md](../engineering/quality.md).

**System scene (feature 03):** measured in the flight study at the high tier, the whole scene is 85 objects and 74k triangles (45 draw calls in view at the sun). It is merged to **at most 70 objects** (named asteroids into the belt instances, moons into their planet, one nebula mesh, instanced dust), so even everything in view stays under 100 draw calls with room for features 06, 07 and 09. Triangles: about 74k high, 66k medium, 58k low.

## Performance habits

- Instancing for repeated objects; merged static geometry where possible.
- Frame loop on demand when nothing moves (e.g. card open with reduced motion); pause when the tab is hidden.
- No allocations inside `useFrame`; reuse vectors.
- Dispose everything on scene unmount; handle WebGL context loss by switching to plain view.
