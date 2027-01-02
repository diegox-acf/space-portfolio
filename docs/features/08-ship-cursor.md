# 08 · Ship cursor

**Tier:** should · **Depends on:** 02 (hero), 04 (reticle hand-off) · **Milestone:** M4 Dev toys

> **Built and merged (PR #11).**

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
| Over a button, a link or the observatory ([D-169](../decisions.md)) | **Docks:** flame off, a dashed `sun` ring on an `ink` one around the nose; a click stamps the ring ([D-131](../decisions.md)) |
| Over the sky while the ship is on the screen | Gives way to a small **aiming mark**, the reticle made small. Over the flight bar, the autopilot, Settings, the land prompt and the terminal it is the rocket again ([D-131](../decisions.md)) |
| A card is open (the ship is out of sight) | The rocket, everywhere |
| Over a destination in the world | Hides; the **planet reticle** (feature 04) takes over |
| Near a black hole (hero or `/dev/null`) | Turns toward it and stretches (spaghettification lite) |
| Over a text field | The native text cursor is used; the rocket hides |
| Launch | Leaves the pointer, leads the way through the warp and is the ship on the other side, in the same place ([D-132](../decisions.md)) |

- **Hotspot = the nose**, so it aims like a normal arrow. No lag on the hotspot itself: the body follows with damping, the nose position is exact.
- Implemented as one small DOM/SVG layer moved with `transform` only, outside React and without GSAP: a loop of its own that rests when nothing changes ([D-134](../decisions.md)).
- The native cursor is hidden only once the rocket is drawn (its stylesheet arrives with its code and acts on `<html data-cursor>`), so a script failure leaves the normal pointer.
- Where the device forces its colours or asks for more contrast, the system pointer stays ([D-137](../decisions.md)).
- A "Ship cursor" switch in the footer and in the flight bar's `···` Settings menu ([D-133](../decisions.md)), remembered locally. Both only where there is a mouse. With a card open, Settings lies above the card, the keyboard stays in the card, and Esc closes Settings first ([D-136](../decisions.md)). From feature 13 on, the switch is in the menu of all three screens ([D-171](../decisions.md)).
- The picked render is [space-cursor-study.html](../explorations/space-cursor-study.html).

## Acceptance criteria

- [x] On fine pointers, the rocket replaces the pointer across the site; the click point is the nose, matching the native hotspot within 1 px.
- [x] Facing, trail, still angle, docking, reticle hand-off and black-hole stretch work as listed.
- [x] In flight the pointer is the aiming mark over the sky and the rocket over the controls; there is always exactly one pointer.
- [x] A click on Launch sends the visitor's rocket ahead through the warp, and the ship takes its place without a jump.
- [x] The switch works in the footer and in Settings, by mouse and keyboard, and is remembered.
- [x] Text fields show the native text cursor.
- [x] Disabled on touch devices (`pointer: coarse`), when the toggle is off, and with forced colours or a wish for more contrast.
- [x] No layout work per frame; no measurable effect on frame rate in the 3D scenes.
- [x] Reduced motion: still rocket at the arrow angle, no trail, no stretch; docking ring still shows (it's state, not motion).

## Mobile

Not shown (touch has no pointer), and neither are its switch and the Settings menu. A phone never downloads the rocket's own files; the universe's files grow by at most 3 KB for the launch and Settings ([D-136](../decisions.md)). From feature 13 on, the rocket rises from the Launch button there ([D-179](../decisions.md)).

## Reduced motion

Static rocket, no trail, stretch or take-off. The docking ring shows without turning.

## Out of scope

Rocket skins, cursor trails customisation.

## Open questions

| Question | Default |
|---|---|
| On by default? | Yes, with the toggle |
