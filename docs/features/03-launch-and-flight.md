# 03 · Launch + flight

**Tier:** must · **Depends on:** 02 · **Milestone:** M3 Flyable

> **Built and merged (PR #4).** The made-up system it built is replaced by the real solar system in feature 04 ([D-084](../decisions.md), [D-088](../decisions.md)). The flight, the cameras, the autopilot, the warp and the routes stay; where this file describes the old map (the nebula, the satellite ring, the beacon, the layout), the real system's docs win: [experience/concept-and-map.md](../experience/concept-and-map.md) and [design/world-3d.md](../design/world-3d.md).

## Goal

The playable layer: warp from the Observatory into a small retro-poster solar system, fly a ship around it, and reach any destination with the autopilot.

## User stories

- As a visitor, I click Launch and warp into space; I can skip the warp.
- As a player, I fly the ship with the keyboard (or by touch on my phone) and it feels responsive and fun.
- As an impatient visitor, I pick a destination from the autopilot and the ship flies there for me.
- As a returning visitor, I continue from my last destination.
- As a visitor, I can always get back to the Observatory.

## Behaviour

**S1 warp launch (≈3 s)**
- Camera tilts up, stars stretch into streaks, arrive near the sun with the ship ready. Drawn as in the flight study, without its black hole ([D-082](../decisions.md), [D-160](../decisions.md)).
- Skip: click, Space or Esc jumps to the end.
- The Observatory scene is released by the time the warp ends: it unmounts behind the warp's wash, and the system scene mounts in its place ([D-080](../decisions.md)). One scene at a time; the system scene was fetched while the hero was showing.
- **Address ([D-075](../decisions.md)):** after the warp the address is `/system` (free flight without a card) and the system fills the screen; the autopilot is everyone's list of destinations. Back or the Observatory button returns to `/` with the hero and the sections below. Opening `/system` directly stays the plain map page until feature 04.

**The solar system**
- All objects from [experience/concept-and-map.md](../experience/concept-and-map.md), positioned from content (date → orbit order, scope → size).
- Planets orbit slowly and spin; asteroids tumble; station lights blink; probes drift. Time is scaled so a full orbit takes minutes, not seconds: about 2 minutes for the innermost planet, longer further out. Every visit starts from the same layout, and the autopilot follows a moving planet ([D-078](../decisions.md)).
- Objects owned by later features (nebula 07, black hole destination 06, Planet 404 11) appear here as simple placeholders until their feature lands.
- Background: a static star field (the real-time sky is only at `/sky`, [D-138](../decisions.md)).

**The ship**
- The **V2 retro rocket** (cream body, red fins, teal window), the same design as the ship cursor (feature 08).
- **Arcade flight on the ecliptic plane** (2.5D, [D-079](../decisions.md)): thrust, brake, turn, boost; slight banking and a halftone exhaust; the ship's height never changes. No physics engine.
- Soft boundaries: flying past the outer edge slows the ship and turns it back gently (Planet 404 sits just beyond the visible edge; feature 11 adds the way through).
- **Three camera views ([D-073](../decisions.md)):** C1 top-down (tilted about 20°, north up), C2 chase (close behind and above, turning with the ship) and C3 high chase (behind and turning, about 50° up). All damped (maath) and widening with speed. The HUD camera button or `C` switches top-down → chase → high chase; the switch glides, or cuts with reduced motion. A first visit starts in C3; the last view picked is remembered on the device.

**Controls**

| Action | Desktop | Phone |
|---|---|---|
| Thrust / brake | W / S or ↑ / ↓ | The joystick: fly to where it points, as hard as it is pushed; let go to coast ([D-173](../decisions.md); it was a finger held on the sky, [D-074](../decisions.md)) |
| Turn | A / D or ← / → | (the same: the ship turns to where the knob points) |
| Boost | Shift | Boost button (held) |
| Steer by pointer (optional) | Hold the mouse button: fly toward the pointer | – |
| Camera view | `C` or Camera in the menu ([D-171](../decisions.md)) | Camera in the menu |
| Autopilot | Tab to the corner button, or `F` | Autopilot button |
| Land | E | Land button |
| Fly to a destination in view | Click it | Tap it twice: the first tap says what it is ([D-089](../decisions.md), feature 04; it was one quick tap, [D-077](../decisions.md)) |
| Observatory | HUD button | HUD button |

**Autopilot**
- A grouped menu: About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact · Tonight's sky, which flies home to the hill and into the sky (feature 09, [D-138](../decisions.md)).
- Choosing a destination draws a dotted flight path, then flies the ship along it with a GSAP camera flight (2–3 s), ending beside it with the land prompt (the landing comes with feature 04). The ship keeps pace with the destination until the visitor steers; the prompt's Land button works on every device, and E lands from the keyboard (D-083).
- A click (laptop) or a second tap (phone) on a destination in view starts the autopilot too; a flight key, steering or Boost during the flight hands the ship back ([D-077](../decisions.md)).
- **Land until feature 04 ([D-076](../decisions.md)):** E or the Land button opens the destination's plain page with the S3 poster swap, without changing the remembered choice.
- Open the first time (with the controls hint), then folds into a corner button. On a phone it starts closed since feature 13 ([D-173](../decisions.md)). Fully keyboard-operable (arrow keys, Enter, Esc).

**HUD (DOM)**
- Top: Observatory, Autopilot, Camera view ([D-073](../decisions.md)), Terminal (`>_`), Plain view. Feature 08 adds the `···` Settings menu where there is a mouse ([D-133](../decisions.md)). Feature 10 adds the round mute button ([D-147](../decisions.md)). Feature 13 puts Camera, Terminal, Plain view and the settings into one menu ([D-171](../decisions.md)).
- First-flight hint for controls, from feature 13 a line of keys that stays on a laptop ([D-174](../decisions.md)); the newest planet pulses until the visitor's first Land in this visit (not stored).
- Optional "nearest destination" indicator at the screen edge for off-screen targets.

**Getting back and continuing**
- **Observatory** button: reverse warp to the hero (the hero scene re-mounts). It goes back in history when the visit launched from the hero, so Back doesn't relaunch ([D-081](../decisions.md)).
- **Terminal** (until feature 05) and **Land** (until feature 04) park the flight and open the plain page; Back returns to the flight where it was ([D-081](../decisions.md)).
- The last destination (or position) is stored locally; the hero's **Continue flight** skips the warp and flies there.

**Cursor ship hand-off ([D-029](../decisions.md)):** on Launch, the cursor rocket flies into the scene and becomes the ship you pilot. If feature 08 isn't built yet, the ship simply appears. Built by feature 08 ([D-132](../decisions.md)).

## Acceptance criteria

- [ ] Launch plays the warp; click, Space or Esc skips it; reduced motion crossfades in 250 ms.
- [ ] The system shows every destination type from the map, placed from content data.
- [ ] Flying is responsive at 60 fps on a laptop and 30+ fps on a mid-range phone; input latency feels immediate.
- [ ] Every destination is reachable by autopilot in at most 2 choices once it is open (an item, or a group and then its item).
- [ ] The autopilot menu works with keyboard only and with a screen reader (it is a proper menu/list with labels).
- [ ] The Observatory button returns to the hero; Continue flight restores the last destination.
- [ ] Whole-world download < 4 MB; < 150k triangles and < 100 draw calls in view.
- [ ] Only one scene is mounted at a time; memory does not grow across repeated launch/return cycles.

## Mobile

From feature 13 on, a joystick ([D-173](../decisions.md)) replaces this: Touch to steer ([D-074](../decisions.md)): hold a finger on the sky to fly toward it. **Boost** bottom-left, **Land** bottom-right (only in range), the Autopilot button top-left; the autopilot is the primary way to travel and opens first as a bottom sheet. The camera button stays in the HUD. Lower device tier by default.

## Reduced motion

Warp → crossfade; autopilot flights → short fade-through cuts; no camera shake; planets still orbit slowly (it's content position, not decoration) but no tumbling or blinking.

## Out of scope

Landing, cards and URLs (04); the black hole's gravity trap (06); nebula visuals (07); real-time sky (09); sound (10).

## Open questions

None left. Answered in [D-073](../decisions.md) to [D-079](../decisions.md): the cameras, the phone controls, the address after the warp, Land until feature 04, a tap on a destination, moving planets and planar flight.