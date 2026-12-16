# 08 · Ship cursor

**Tier:** should · **Depends on:** 02 (hero), 04 (reticle hand-off) · **Milestone:** M4 Dev toys

## Goal

The mouse pointer becomes a small **retro rocket** (V2: cream body, red fins, teal window) that flies around the page, docks on buttons, hands over to the planet reticle, and gets pulled by black holes. Diego's idea, inspired by the flight parallax study.

## User stories

- As a desktop visitor, my pointer is a little rocket that feels alive but still aims precisely.
- As a visitor, I can tell when I'm over something clickable because the rocket docks.
- As a visitor who prefers a normal pointer, I can turn it off.

## Behaviour

| State | What the rocket does |
|---|---|
| Moving | Faces its direction of travel; a short trail of orange halftone dots behind it |
| Still | Settles to the usual arrow angle (nose up-left, about −125° as in the study) |
| Over a button or link | **Docks:** flame off, a dashed ring around the nose; a click stamps a ring |
| Over a destination in the world | Hides; the **planet reticle** (feature 04) takes over |
| Near a black hole (hero or `/dev/null`) | Turns toward it and stretches (spaghettification lite) |
| Over a text field | The native text cursor is used; the rocket hides |
| Launch (if confirmed) | Flies into the scene and becomes the ship (feature 03) |

- **Hotspot = the nose**, so it aims like a normal arrow. No lag on the hotspot itself: the body follows with damping, the nose position is exact.
- Implemented as one DOM/SVG element moved with `transform` only (GSAP `quickTo`), outside React render.
- The native cursor is hidden only after the script runs (`cursor: none` set by JS), so a script failure leaves the normal pointer.
- A toggle in the HUD/footer ("ship cursor on/off"), remembered locally.

## Acceptance criteria

- [ ] On fine pointers, the rocket replaces the pointer across the site; the click point is the nose, matching the native hotspot within 1 px.
- [ ] Facing, trail, still angle, docking, reticle hand-off and black-hole stretch work as listed.
- [ ] Text fields show the native text cursor.
- [ ] Disabled on touch devices (`pointer: coarse`) and when the toggle is off.
- [ ] No layout work per frame; no measurable effect on frame rate in the 3D scenes.
- [ ] Reduced motion: still rocket at the arrow angle, no trail, no stretch; docking ring still shows (it's state, not motion).

## Mobile

Not shown (touch has no pointer).

## Reduced motion

Static rocket, no trail or stretch.

## Out of scope

Rocket skins, cursor trails customisation.

## Open questions

| Question | Default |
|---|---|
| On by default? | Yes, with the toggle |
