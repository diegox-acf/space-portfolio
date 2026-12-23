# Contract: Flight Controls

Every input that moves the ship, the camera or the journey ([research R9](../research.md), D-073, D-074, D-077). Numbers are tokens ([data-model.md](../data-model.md) › Tokens).

## Keyboard (only while the flight area has focus)

| Key | Does | Notes |
|---|---|---|
| W, ↑ | Thrust | Held |
| S, ↓ | Brake, then a slow reverse | Held |
| A, ← / D, → | Turn left / right, banking into the turn | Held |
| Shift | Boost (with thrust) | Held |
| F | Open the autopilot, or move focus into it when it is already open (D-083) | Also the HUD button (which opens and closes it) |
| E | Land, when a destination is in range | Until feature 04: the stand-in ([flight-routes.md](./flight-routes.md), rule 5) |
| C | Next camera view: top-down → chase → high chase | Also the HUD button |
| Space, Esc | Skip a running warp | Esc also closes the autopilot, from inside it or from the flight area (D-083) |

- **Focus rule (WCAG 2.1.4):** these keys act only while the flight area has focus. In the autopilot menu the arrow keys move in the menu; on a HUD button, Space and Enter press it. When focus leaves the flight area, held keys are released.
- The page doesn't scroll on the arrow keys or Space while the flight area has focus.
- During an autopilot flight, any flight key hands control back (D-077).

## Mouse (fine pointer)

| Input | Does |
|---|---|
| **Click** on a destination (or its label) | Starts the autopilot to it (D-077) |
| **Hold** the button on the sky | After `touch.tapMs` (180 ms), the ship turns toward the point under the pointer and flies there; moving the pointer moves the point. Release: coast |
| **Click** anywhere during a warp | Skips it |

A click on the sky away from destinations only focuses the flight area.

## Touch (coarse pointer, D-074)

| Input | Does |
|---|---|
| **Hold** a finger on the sky | Steers toward that point from touch-down; dragging moves the point. Lift: coast and slow down |
| **Quick tap** on a destination (shorter than 180 ms, moved under 8 px) | Starts the autopilot to it (D-077). Hit area at least 22 px in radius |
| **Boost** button, held | Boost while held; works with a second finger steering |
| **Land** button | Land, when shown |
| **Tap** anywhere during a warp | Skips it |

- No joystick. Touches that start on the HUD, the autopilot sheet, Boost or Land never steer.
- The flight area has `touch-action: none` on `/system`: no page scroll, no pinch zoom of the page while flying. (Browser zoom through settings still works; the HUD reflows at 200 %.)
- Steering, Boost or a flight key during an autopilot flight hands control back where the ship is (D-077).

## Camera views (D-073)

| View | Pose | Turns with the ship |
|---|---|---|
| **Top-down** (`top`) | High above the ship, tilted about 20°, north up; rises as the ship speeds up | No |
| **Chase** (`chase`) | Close behind and above; pulls back with speed | Yes |
| **High chase** (`high`) | Behind and high, about 50°; pulls back with speed | Yes |

- Every view follows smoothly and widens the field of view with speed (not under reduced motion).
- A switch glides to the new pose, or cuts under reduced motion, and announces the view.
- A first visit starts in `high`; later visits use `sp:camera`.

## The soft edge and bodies

- Past radius 60 the ship slows and turns back toward the sun on its own; it can never get more than 10 units past the edge.
- The ship slides around the sun and the planets instead of passing through them (body radius + 0.9).

## What the autopilot does

- A dotted path from the ship to the arrival point, routed around the sun when the straight line would cross it.
- 2–3 s by length, following a moving planet; the ship ends beside the destination at its arrival distance, facing it, with the land prompt.
- Choosing another destination during a flight turns toward it from where the ship is.
- Reduced motion: a 250 ms fade-through cut to the arrival point.
