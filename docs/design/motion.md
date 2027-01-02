# Motion

Reference: `explorations/space-motion-study.html` (all picks below are tagged "picked" there).

## Principle: print physics

Things behave like ink and paper: they **slide** (paper moving), **stamp** (pressed down, a quick overshoot), **snap** (decisive stops) and **register** (layers lining up). Nothing floats, wobbles or blurs.

- Arrive with a small overshoot; leave with an ease-in.
- Motion always explains something: where a card came from, where the camera is going, what is clickable.

## Tokens

Source of truth: `tokens/motion.json` (feature 01), exported to CSS custom properties and TypeScript. Feature 02 adds `heroLoop` (the name loop's timetable), `parallax` (the X1 depths, limits and tilt mapping below), `plainOffer` (8 s) and `pull` (1.6× and the zone) ([D-062](../decisions.md)).

**Durations**

| Token | Value | Use |
|---|---|---|
| `hover` | 120–200 ms (default 160) | Hover and press feedback |
| `ink` | 260 ms | The next ink sliding into a button |
| `open` | 400–700 ms (default 550) | Cards, menus, terminal |
| `scene` | 1.0–1.5 s (default 1.2) | Scene transitions S2–S4 |
| `flight` | 2–3 s (default 2.5) | Camera swoops, autopilot flights |
| `warp` | ≈3 s | S1 launch warp (skippable) |
| `follow` | 0.9 s | Parallax `quickTo` follow |
| `reduced` | 250 ms | Every transition under reduced motion |

**Easings** (GSAP name / CSS equivalent)

| Token | GSAP | CSS | Use |
|---|---|---|---|
| `arrive` | `back.out(1.6)` | `cubic-bezier(.2,1.25,.35,1)` | Stamps, small overshoot on arrival |
| `slide` | `power3.out` | `cubic-bezier(.2,.7,.2,1)` | Cards and panels sliding in, parallax follow |
| `iris` | – | `cubic-bezier(.3,.7,.3,1)` | C1 iris card reveal |
| `leave` | `power2.in` | `cubic-bezier(.5,0,.75,0)` | Exits |
| `travel` | `power3.inOut` | – | Camera flights, exploded/assembled views |
| `linear` | `none` | `linear` | Loops (disk rotation, trails) |

## Picks

**Buttons** — hover: the next ink slides in from the left (`ink`, `slide`; [D-170](../decisions.md)) and the ✦ goes round the button like a moon, once in 3 s ([D-167](../decisions.md)); only with a mouse. Press: the button drops onto its hard offset shadow (stamp).

**The menu** ([D-171](../decisions.md)) — on a phone the sheet slides up from the bottom, on a laptop the panel comes down a little from its button (260 ms, `slide`). It closes at once. Reduced motion: it is simply there.

**The joystick** ([D-173](../decisions.md)) — the knob is exactly under the finger; let go, it springs back to the middle (`hover`, `arrive`). Reduced motion: it is back at once.

**Links** — ink-draw underline (draws left to right on hover, `hover` duration).

**Focus** — a thin `sun` line on a solid `ink` band, offset 3 px, so it shows on navy and on cream ([D-046](../decisions.md), [D-168](../decisions.md)); four corner marks where the whole screen has the focus. Never removed, never animated away.

**Cards**
- **C1 iris** (desktop): the card grows as a circle out of the planet's screen position (`open`, `iris` easing; end radius sized to cover the card).
- **C2 print run** (phones): the bottom sheet slides up like paper out of a printer (`open`, `slide`).

**Scene transitions** — one per moment, never mixed:

| Transition | Used for | Feel |
|---|---|---|
| **S1 warp** | Launch (reversed to return to the Observatory, 1.4 s) | A night wash rises while the camera tilts up, stars stretch into streaks, the rocket climbs away, a night flash fades on the ship near the sun. Drawn as in `space-flight-study.html`; timetable in the `warp` token ([D-082](../decisions.md), [D-160](../decisions.md)). Shorter, 2 s, for the trip to the black hole and back ([D-116](../decisions.md)). A click on Launch with the ship cursor on: the visitor's own rocket leaves the pointer, leads the way through the stars and is the ship on the other side ([D-132](../decisions.md)). A tap: it rises out of the Launch button ([D-179](../decisions.md)) |
| **S2 iris** | Gravity trap into `/dev/null` | The ship stretches like the hero's letters, then a black circle closes on the black hole; "garbage-collected"; it opens beside Earth ([D-117](../decisions.md)) |
| **S3 poster swap** | Plain view ⇄ universe | One poster slides off as the other slides in |
| **S4 halftone print-in** | Arrival from a shared link | The scene prints in over the page as growing halftone dots (1 s); the page shows between the dots until they join ([D-096](../decisions.md)) |
| **S5 turn round** | Observatory ⇄ tonight's sky | The black hole and the name slide out on the left while the real sky comes in from the right; the hill with the observatory stays in place, and the depth effect fades out: in the sky it is off ([D-145](../decisions.md)). 1.3 s in, 1.04 s back. Reduced motion: a 250 ms crossfade ([D-140](../decisions.md)) |
| **Breaking free** | Boost during the fall | The ship swings round and climbs straight out of the pull, 1.4 s at most, and springs back to its own shape ([D-175](../decisions.md)). Reduced motion: the same way out, without the stretch |
| **Passing the edge** | Out to Planet 404 | While the ship flies at the lamp for 3 s, the stars stretch into short lines, like a small launch; then the edge is behind it ([D-151](../decisions.md)) |

**Landing** ([D-087](../decisions.md), [D-095](../decisions.md)) — the camera swoops in for 2.2 s and the card opens at 72% of it; take-off reverses it in 1.3 s. Timetable in the `landing` and `framing` tokens, stepped by the frame driver.

**World hover** — the reticle locks onto the destination (snap), the destination scales up ~6%, its orbit line lights up, a printed label pops out on a leader line (`arrive`). Near the black hole the reticle stretches toward it.

**The telescope** ([D-140](../decisions.md)) — while the visitor points at it or at its sign, or focuses the sign, the observatory lights up and the telescope's tube grows and shrinks a little from where it leaves the dome: 7% at most, 1.6 s for one breath. It settles when they leave. Reduced motion: it only lights up.

**Looking around in the sky** — a drag follows the hand and glides on for a moment after it lets go; a press on an arrow, in the menu or on the keyboard, turns one step in 480 ms. The constellations' names are always there ([D-163](../decisions.md)). The brighter stars twinkle by 14 %. Reduced motion: each step is a jump, and nothing glides or twinkles.

**Terminal** — the console rises (`slide`, `open`), the world dims, the CRT powers on: dot → horizontal line → picture (750 ms, from 300 ms). Power-off reverses it in 400 ms, and the console sinks (`leave`). The boot log takes at most 4 s. These times are in `tokens/terminal.json`. Switch flicks on Enter. `plot`: the black hole's disk turns for six seconds ([D-102](../decisions.md)).

**Hero name loop** — see [features/02-loading-and-hero.md](../features/02-loading-and-hero.md): 12 s loop, readable ≥ 1/3, spaghettification (the ✦ first), then the asteroid return ([D-055](../decisions.md)).

**Tagline typewriter** ([D-065](../decisions.md), [D-070](../decisions.md)) — each phrase stays whole for 3 s, then is erased (28 ms a letter), a 180 ms pause, and the next one is typed (42 ms a letter plus up to 30 ms of random unevenness). The `sun` block cursor blinks once a second (`steps`, no fade).

**Paused** ([D-178](../decisions.md)) — with "Pause moving details" on, all that moves by itself stands still: the name whole, one whole phrase, the disk, planets, comet, words and stars. What the visitor causes moves as always. It is not reduced motion: launches and landings keep their full movement.

**Loading → hero** ([D-072](../decisions.md)) — at T–00 the patch stamps (`arrive`, `open`) and the loading screen fades out (`slide`, `open`); then the scene, the hero's buttons and the tagline fade in together (`slide`, `open`). The two never overlap.

**Parallax X1 (hero depth)**

| Layer | Depth factor |
|---|---|
| Sky | 0 |
| Far stars | 0.08 |
| Near stars | 0.22 |
| Black hole | 0.40 |
| Name | 0.60 |
| Hill | 1.00 |

Offset = −pointer (−1…1) × factor × max, with max **28 px** horizontal and **16 px** vertical, followed with `gsap.quickTo` (`follow`, `slide`). Phones: device tilt (gamma ÷ 25, (beta − 40) ÷ 25, clamped). Pointer leaving the window returns everything to 0. In 3D the same numbers drive a small camera nudge. Phones without tilt permission get an **idle drift**: a slow loop of 0.3 of the input range, 14 s across and 9 s up and down (`parallax.drift`). **Drag** on the sky turns the view at most 0.06 rad (about 3.4°) each way (`parallax.dragYaw`).

**Ship cursor** — faces its direction of travel, halftone dot trail, settles to −125° (arrow angle) when still, docks on buttons with a dashed `sun` ring on an `ink` one. Over the sky in flight it is a small aiming mark instead ([D-131](../decisions.md)). The nose is always exact; what follows it gently:

| What | Numbers (`cursor` tokens) |
|---|---|
| Turn | 20 % of the way per 1/60 s, the short way round; it keeps its angle for 160 ms after stopping |
| Flame | as long as the speed ÷ 540 px/s, at most 1.6 |
| Trail | twelve dots, one every 12 px from 240 px/s, gone in 480 ms |
| Click | ducks to 0.7; a stamped ring grows and fades in 450 ms |
| Docking ring | fades in 150 ms, one turn in 5.7 s |
| Near a black hole | up to 2.1 times as long and 0.6 times as wide, more the nearer |

On Launch ([D-132](../decisions.md), [D-135](../decisions.md), `lead` tokens) it flies straight on for 130 px, curves to the middle, grows to 2.7 times its size and turns to the ship's heading in the last quarter, at most 600° a second. See [features/08-ship-cursor.md](../features/08-ship-cursor.md).

**Ambient world motion** — planets spin and orbit slowly, asteroids tumble, station lights blink, probes drift. The tips of the comet's trail slowly stretch and shrink, and a soft bulge travels down it about every ten seconds ([D-125](../decisions.md)). All `linear` loops, paused when the tab is hidden.

## Reduced motion

`prefers-reduced-motion: reduce` (and an in-site toggle) maps every motion to a calm version that keeps its meaning:

| Motion | Reduced version |
|---|---|
| S1–S4, camera swoops, autopilot flights, camera view switches ([D-073](../decisions.md)) | 250 ms crossfade or cut |
| Passing the edge, the lamp on Planet 404 ([D-151](../decisions.md)) | A 250 ms fade; the lamp stays lit, inside a thin dotted ring |
| C1 / C2 cards | 250 ms fade |
| Hero name loop | Still name, slow glow on the ✦ |
| Tagline typewriter | First phrase, still, no cursor |
| Parallax, ship trail, stretch effects | Off |
| The message for a returning visitor ([D-128](../decisions.md)): slides in from 14 px above, `arrive`, `open` | Appears without sliding |
| Hover scale, stamps | Off; colour and outline changes stay |
| The next ink and the ✦ at a button | The colour is there at once; the ✦ stands still |
| Ship cursor | A still rocket at the arrow angle: no flame, trail, stretch or take-off. The docking ring shows without turning |
| Terminal power-on | Fade |
| Terminal `plot` | Still drawing |
| Ambient world loops | Orbits continue very slowly (they show position); tumbling and blinking stop, and the comet's trail and rock hold still |

## Engineering rules

- Animate only `transform` and `opacity` in the DOM; never layout properties.
- One frame loop: R3F's `useFrame` for 3D; GSAP's ticker for DOM. Long-lived GSAP animations are created inside a context and reverted on unmount.
- Pause everything when the tab is hidden.
- Nothing flashes more than 3 times per second (the warp streaks included).
