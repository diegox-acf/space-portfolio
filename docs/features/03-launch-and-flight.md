# 03 · Launch + flight

**Tier:** must · **Depends on:** 02 · **Milestone:** M3 Flyable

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
- Camera tilts up, stars stretch into streaks, the black hole's bent light sweeps past, arrive near the sun with the ship ready.
- Skip: click, Space or Esc jumps to the end.
- The Observatory scene is unmounted after the warp (one scene at a time); the system scene was prefetched while the hero was showing.

**The solar system**
- All objects from [experience/concept-and-map.md](../experience/concept-and-map.md), positioned from content (date → orbit order, scope → size).
- Planets orbit slowly and spin; asteroids tumble; station lights blink; probes drift. Time is scaled so a full orbit takes minutes, not seconds.
- Objects owned by later features (nebula 07, black hole destination 06, Planet 404 11) appear here as simple placeholders until their feature lands.
- Background: a static star field (the real-time sky is only in the Observatory).

**The ship**
- The **V2 retro rocket** (cream body, red fins, teal window), the same design as the ship cursor (feature 08).
- **Arcade flight on the ecliptic plane** (2.5D): thrust, brake, turn, boost; slight banking and a halftone exhaust. No physics engine.
- Soft boundaries: flying past the outer edge slows the ship and turns it back gently (Planet 404 sits just beyond the visible edge; feature 11 adds the way through).
- **Three camera views ([D-073](../decisions.md)):** C1 top-down (tilted about 20°, north up), C2 chase (close behind and above, turning with the ship) and C3 high chase (behind and turning, about 50° up). All damped (maath) and widening with speed. The HUD camera button or `C` switches top-down → chase → high chase; the switch glides, or cuts with reduced motion. A first visit starts in C3; the last view picked is remembered on the device.

**Controls**

| Action | Desktop | Phone |
|---|---|---|
| Thrust / brake | W / S or ↑ / ↓ | Hold a finger on the sky: fly toward it; let go to coast ([D-074](../decisions.md)) |
| Turn | A / D or ← / → | (the same: the ship turns toward the finger) |
| Boost | Shift | Boost button (held) |
| Steer by pointer (optional) | Hold the mouse button: fly toward the pointer | – |
| Camera view | `C` or the HUD camera button | HUD camera button |
| Autopilot | Tab to the corner button, or `F` | Autopilot button |
| Land (feature 04) | E | Land button |
| Observatory | HUD button | HUD button |

**Autopilot**
- A grouped menu: About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact.
- Choosing a destination draws a dotted flight path, then flies the ship along it with a GSAP camera flight (2–3 s), ending in the landing of feature 04.
- Open the first time (with the controls hint), then folds into a corner button. Fully keyboard-operable (arrow keys, Enter, Esc).

**HUD (DOM)**
- Top: Observatory, Autopilot, Camera view ([D-073](../decisions.md)), Terminal (`>_`), Plain view, Mute (feature 10 wires sound).
- First-flight hint for controls; the newest planet pulses until the visitor lands somewhere.
- Optional "nearest destination" indicator at the screen edge for off-screen targets.

**Getting back and continuing**
- **Observatory** button: reverse warp to the hero (the hero scene re-mounts).
- The last destination (or position) is stored locally; the hero's **Continue flight** skips the warp and flies there.

**Cursor ship hand-off ([D-029](../decisions.md)):** on Launch, the cursor rocket flies into the scene and becomes the ship you pilot. If feature 08 isn't built yet, the ship simply appears.

## Acceptance criteria

- [ ] Launch plays the warp; click, Space or Esc skips it; reduced motion crossfades in 250 ms.
- [ ] The system shows every destination type from the map, placed from content data.
- [ ] Flying is responsive at 60 fps on a laptop and 30+ fps on a mid-range phone; input latency feels immediate.
- [ ] Every destination is reachable by autopilot in at most 2 interactions from flight.
- [ ] The autopilot menu works with keyboard only and with a screen reader (it is a proper menu/list with labels).
- [ ] The Observatory button returns to the hero; Continue flight restores the last destination.
- [ ] Whole-world download < 4 MB; < 150k triangles and < 100 draw calls in view.
- [ ] Only one scene is mounted at a time; memory does not grow across repeated launch/return cycles.

## Mobile

Touch to steer ([D-074](../decisions.md)): hold a finger on the sky to fly toward it. **Boost** bottom-left, **Land** bottom-right (only in range), the Autopilot button top-left; the autopilot is the primary way to travel and opens first as a bottom sheet. The camera button stays in the HUD. Lower device tier by default.

## Reduced motion

Warp → crossfade; autopilot flights → short fade-through cuts; no camera shake; planets still orbit slowly (it's content position, not decoration) but no tumbling or blinking.

## Out of scope

Landing, cards and URLs (04); the black hole's gravity trap (06); nebula visuals (07); real-time sky (09); sound (10).

## Open questions

| Question | Default |
|---|---|
| Planar (2.5D) or full 3D flight? | Planar on the ecliptic; easier to control, still looks 3D |
| Do planets move along their orbits during flight? | Yes, slowly; the autopilot targets the moving position |
| What does a short tap on a destination do on a phone? | Open for clarify: the journey says a first tap shows its label and a second lands (feature 04); the flight study starts the autopilot |