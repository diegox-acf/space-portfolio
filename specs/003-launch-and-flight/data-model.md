# Data Model: Launch + Flight

What feature 003 stores, keeps per visit and computes. Pure shapes and rules; the code layout is in [plan.md](./plan.md). Field names here are the canonical ones.

## Destination (computed from the content)

Built by `buildWorld()` in `src/universe/logic/world.ts` ([research R7](./research.md)), with ids from `src/lib/destinations.ts`. One per thing on the map; Planet 404 is never one and isn't drawn until feature 11.

| Field | Type | Rule |
|---|---|---|
| `id` | string | The destination's plain page path: `/about`, `/stack`, `/experience`, `/contact`, `/projects/<slug>`, `/experiments/<slug>`, `/extras/<slug>`, `/now`, `/dev/null`. Unique; every id is a path in `src/lib/site-map.ts` |
| `kind` | `sun` \| `ring` \| `station` \| `beacon` \| `planet` \| `asteroid` \| `nebula` \| `probe` \| `blackHole` | From the map in concept-and-map.md |
| `name` | string | The content's title (`[Project 1]` while placeholders last); fixed names for the sun ("About"), ring ("Stack"), station ("Experience"), beacon ("Contact"), nebula ("Now") and black hole ("/dev/null") |
| `group` | `About` \| `Now` \| `Projects` \| `Experiments` \| `Experience` \| `Stack` \| `Extras` \| `/dev/null` \| `Contact` | The autopilot group; the menu order is the one in FR-021 |
| `label` | string | The kind line shown for the nearest destination: `planet · newest` for the newest project, `planet`, `asteroid`, `station`, … |
| `orbit` | number | Orbit radius in world units, from `src/universe/system/layout.ts`. Projects: slots 12, 15.5, 19, 30.5, 35, 39.5 in date order, newest closest. The belt's named asteroids sit at 25, the nebula at 47, the probes at 51–54, the black hole at 56. The sun is at 0 |
| `size` | number | Body radius. Projects: S 1.0, M 1.35, L 1.75 from `scope`; others fixed in the layout |
| `angle0` | number | The start angle on its orbit, fixed per slot, so every visit starts from the same layout (D-078) |
| `colour` | palette name | Projects: the content's `colour`; others fixed |
| `moons` | 0–2 | Projects: `moons.length` (content rule V5) |
| `parts` | number | The station's modules (the roles, 5), the probes' count (the extras) |

**Rules**
- Fewer projects, experiments or extras than D-003's counts leave no empty slot and no placeholder object. The menu lists only what exists.
- Planets 1–3 sit inside the belt, 4–6 outside it.
- `buildWorld()` takes the sorted lists from `content/index.ts` and returns plain data; the scene builds objects from it.

## Orbits (computed)

| Value | Rule |
|---|---|
| Angular speed | `2π / (orbits.innerPeriod × (orbit / 12)^1.5)` rad/s: about 2 minutes for the innermost planet, slower further out (D-078). The sun, the black hole and the nebula don't orbit |
| Place at time `t` | `angle0 + speed × t × factor`, where `t` is seconds since the System mounted, and `factor` is 1, or `orbits.reduced` under reduced motion (very slow, still moving) |
| Spin, tumble, blink, drift, pulse | From `ambient` tokens; all stop under reduced motion except the orbits |

## Journey (per visit, `src/state/journey-store.ts`)

A vanilla zustand store ([research R5](./research.md)); its actions are the only writers.

| Field | Type | Meaning |
|---|---|---|
| `scene` | `observatory` \| `system` | Which scene is mounted (or will be after the swap) |
| `phase` | see below | Where the journey is |
| `warp` | `{ direction: 'out' \| 'back'; crossfade: boolean } \| null` | The running warp, or the reduced-motion and Continue flight crossfade; its clock lives in the warp run (`src/universe/logic/warp.ts`), not the store |
| `camera` | `top` \| `chase` \| `high` | The flight camera view |
| `autopilot` | `{ open: boolean; target: string \| null }` | Whether the menu is open; the destination being flown to |
| `inRange` | string \| null | The destination whose land prompt shows |
| `last` | string \| null | The last destination reached |
| `hinted` | boolean | Whether the first-flight hint and open autopilot have been shown |
| `launchedFromHero` | boolean | This visit pushed `/system` from the hero, so the Observatory button can go back ([contracts/flight-routes.md](./contracts/flight-routes.md)) |

**Phases and transitions**

```text
hero ──launch──► warping(out) ──revealed──► flying ⇄ approaching
  ▲                                            │  (in range / out of range)
  └──revealed── returning ◄──back to /─────────┤
                                               └──land, terminal──► parked ──back to /system──► flying
parked ──arrive at /──► hero (scenes swap while hidden)
hero ──continue──► warping(out, crossfade) ──revealed──► flying (autopilot to last)
any ──failure──► (mode store: failed; journey resets to hero on the next start)
```

| Action | From | To | Also |
|---|---|---|---|
| `launch()` | `hero` | `warping` | `warp = out`; starts or awaits the System import |
| `continueFlight()` | `hero` (with a valid `last`) | `warping` | Crossfade instead of the warp; after the reveal, the autopilot targets `last` |
| `swapped()` | `warping`, `returning` | same | `scene` flips; called at the swap point |
| `revealed()` | `warping` / `returning` | `flying` / `hero` | `warp = null`; on the first flight, `autopilot.open = true` and the hint shows, then `hinted = true` |
| `returnToHero()` | `flying`, `approaching` | `returning` | `warp = back`; the current autopilot flight ends |
| `park()` / `unpark()` | `flying`, `approaching` ⇄ `parked` | | Land and Terminal stand-ins park; Back to `/system` unparks |
| `enterRange(id)` / `leaveRange()` | `flying` ⇄ `approaching` | | `inRange`; entering also sets `last = id` |
| `arrive(id)` | `flying` | `approaching` | Autopilot arrival: `autopilot.target = null`, `inRange = id`, `last = id`. The ship then keeps pace with `id` on its orbit until flight input or a new target (D-083) |
| `fly(id)` | `flying`, `approaching` | `flying` | `autopilot.target = id`, the menu closes |
| `takeControl()` | `flying` | `flying` | `autopilot.target = null` (steering, a flight key or Boost during a flight, D-077) |
| `setCamera(view)` / `nextCamera()` | any | | Order `top → chase → high → top`; persists `sp:camera` |
| `toggleAutopilot()` | `flying`, `approaching` | | `autopilot.open` |
| `reset()` | any | `hero` | After a failure, before the universe starts again |

## Stored on the device

All in `localStorage`, through `src/state/journey-storage.ts`; blocked storage works for the visit and isn't remembered, with no error.

| Key | Value | Read when | Written when | Invalid value |
|---|---|---|---|---|
| `sp:camera` | `top` \| `chase` \| `high` | The System mounts | The visitor picks a view | Ignored: `high` (D-073) |
| `sp:last` | A destination path | The hero renders Continue flight | `enterRange`, `arrive` | Not a destination path (content changed): ignored and removed (FR-032) |
| `sp:hints` | JSON array of hint ids; this feature writes `"flight"` | The first reveal | After the first flight's hint | Not a JSON array of strings: treated as empty |

## Flight state (per frame, never in React or the store)

Owned by the System scene, mutated in place by `stepFlight()` and friends.

| Field | Type | Notes |
|---|---|---|
| `x`, `z` | number | The ship on the plane; height is always 0 (D-079) |
| `heading` | number | Radians; 0 points to −z (the study's convention) |
| `speed` | number | Units/s, from `flight.reverse` to `flight.boostMax` |
| `bank` | number | Radians, eased toward `turn × flight.bank`; 0 under reduced motion |
| `input` | `{ thrust: −1…1; turn: −1…1; boost: boolean }` | Merged each frame from the visitor's controls: held keys, a steering hold and the Boost button. The hold's point is kept in client coordinates and turned into a plane point every frame (the camera moves under it); above the horizon it aims far ahead along that direction |
| `auto` | `{ from, ctrl, end: {x,z}; target: string; t: 0…1; duration: s } \| null` | The autopilot flight; `end` is recomputed each frame from the moving target |
| `camera` | `{ pos, look, yaw, fov }` | Damped toward `cameraPose(view, ship, speed)` |

## Press (computed per pointer)

| Value | Rule |
|---|---|
| Tap | Released before `touch.tapMs` (180 ms) and moved under `touch.moveP` (8 px). On a destination's hit area (projected radius, at least `touch.hitPx`, 22 px) it calls `fly(id)` |
| Hold | Anything else: the ship steers toward the plane point under the pointer each frame. A finger steers from touch-down; a mouse only after `touch.tapMs`. The latest hold steers; when it lifts, a hold still down takes over. A tap that starts the autopilot stops the other holds steering |
| Ignored | Presses that start on the HUD, Boost or Land never steer |

## Warp (per run)

| Value | Rule |
|---|---|
| Progress `p` | 0 → 1 over the streak part: `duration.warp − duration.warpFlash` (out; 3 s in all with the reveal) or `duration.warpReturn` (back, 1.4 s), stepped by the stage driver, eased as in the study |
| Tilt | Up to `warp.swap`: the wash rises to `warp.wash` and the Observatory camera pitches up by `warp.tilt` (out only) |
| Swap point | `warp.swap` (0.12): the old scene unmounts, the new one mounts behind the wash |
| Flash | From `warp.flash` (0.85) the night flash rises to 0.9; after the reveal it fades over `duration.warpFlash` |
| Hold | `p` stays at 1 with the streaks moving until the new scene has drawn its first frame |
| Skip | `p` jumps to 1; the swap and the hold still apply |
| Reduced motion | A crossfade of `duration.reduced` (125 ms in, swap, 125 ms out); no streaks |

## Tokens (added to `tokens/motion.json`)

Values from the flight study unless marked; `pnpm tokens` generates the TS constants and the token test covers them ([research R12](./research.md)).

| Token | Values |
|---|---|
| `duration.warpReturn` | 1400 ms |
| `duration.warpFlash` | 450 ms |
| `warp` | `swap` 0.12, `flash` 0.85, `flashOpacity` 0.9, `wash` 0.9, `tilt` 0.35 rad (new: the study covers at once) |
| `flight` | `accel` 15, `brake` 20, `max` 13, `boostMax` 24, `boostAccel` 1.6, `turn` 2.5, `drag` 0.55, `reverse` −3, `bank` 0.5, `edgeSlow` 2.2, `edgeTurn` 1.6, `maxStep` 0.1 s (new: no jump after a pause) |
| `autopilot` | `speed` 22 units/s, `min` 2 s, `max` 3 s, `arriveScale` 1.5, `arrivePad` 1.6, `sunClear` 9 (the path routes around the sun when it would pass closer, and bows out to keep that distance), `bow` 0.12, `cruise` 18, `rangeScale` 1.2, `rangePad` 3.2 (in range of a destination: its surface is closer than `size × rangeScale + rangePad`, the study's rule) |
| `steer` | `gain` 2.2, `aim` 1.4 rad, `near` 3, `wide` 0.3, `back` −0.4 (the study's steering toward a point) |
| `cameras` | `top` (height 30, +14 at full speed, back 0.36), `chase` (distance 7.5, +5, up 0.42, look ahead 5), `high` (distance 14, +7, up 1.2, look ahead 3), `follow` 4.5, `look` 7, `yaw` 3.2, `fov` 50, `fovWiden` 9 |
| `orbits` | `innerPeriod` 120 s, `reduced` 0.15 (new: "very slowly", motion.md) |
| `touch` | `tapMs` 180, `moveP` 8, `hitPx` 22 (new: at least 44 px across) |
| `ambient` | Spin, tumble, blink and pulse rates from the study |
| `hud` | `hint` 8000 ms (the hint's longest stay), `cameraNote` 1600 ms (new) |

World distances (orbit radii, sizes, the edge at 60) are layout and stay in `src/universe/system/layout.ts`.
