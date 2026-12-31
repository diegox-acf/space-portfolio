# Contract: Flight DOM

What the flight exposes: the layers, the HUD, the autopilot, the land prompt, the phone controls, the state attributes, focus and announcements. CSS, tests and screen readers rely on it. Class names may differ; the attributes, roles, names and order may not.

## Layers (root layout)

```text
<a href="#main">Skip to content</a>          while flying: "Skip to flight", targets the flight area
<header inert>  <main id="main" inert>  <footer inert>     the plain map page, inert while flying (research R9)
<div class="universe-layer" data-scene="observatory|system" aria-hidden="true">
  <canvas>  WebGL (the one persistent canvas)
  <canvas class="universe-trail">  <canvas class="universe-ink">     hero only (feature 02)
  <canvas class="universe-warp">   the S1 warp (both scenes)
  <div class="flight-labels">      one label per destination, data-dest="<path>"
</div>
<div class="flight-hud" …state attributes…>    outside the hidden layer; rendered only while scene=system;
                                                hidden while parked, invisible during a warp (nothing to press)
  flight area · HUD bar · land prompt · phone controls · autopilot · hint · camera note
</div>
live region (feature 02): role="status"
```

- **On `/`** the layer sits over the hero's first screen, as in feature 02. **During a warp and in flight** it is fixed and fills the viewport, above the page. During a warp it takes the presses (a skip click never reaches the hero under the wash), and it stays shown until the warp ends even if the address changed meanwhile.
- **`inert`** is set on the header, `main` and the footer only while the System shows (phases `flying` and `approaching`, and the reveal), and removed before the plain page shows again (a return, park, failure, plain view). The plain map page stays in the HTML for search engines and readers of plain view.
- **The labels** are positioned with `style.translate` from projected points, written only when they move by half a pixel or more. Only the nearest destination shows its `label` line.

## State attributes on `.flight-hud`

Written by the journey store's subscription, never per frame.

| Attribute | Values |
|---|---|
| `data-journey` | `warping`, `flying`, `approaching`, `returning`, `parked` |
| `data-camera` | `top`, `chase`, `high` |
| `data-autopilot` | `open`, `closed`; and `data-target="<path>"` during an autopilot flight |
| `data-in-range` | the destination path, or absent |
| `data-pointer` | `fine` or `coarse` (which controls show) |

The ship's transform is read by tests from the scene (research R10), not from the DOM.

## Flight area

```text
<div class="flight-area" tabindex="0" role="group" aria-label="Flight"
     aria-describedby="flight-help">
<p id="flight-help" class="sr-only">W A S D or the arrow keys fly, Shift boosts, F opens the autopilot,
  E lands, C changes the camera.</p>                       phones: "Hold a finger on the sky to steer."
```

- Covers the canvas; receives pointer presses ([controls.md](./controls.md)). `touch-action: none` on `/system`.
- **Focus:** moves here after the warp's reveal, after the autopilot menu closes, and on any press on the sky. Its focus ring is the feature 01 ring, drawn inside the viewport edge.

## HUD bar

Order in the DOM = keyboard order.

| Control | Element and name | Where | Does |
|---|---|---|---|
| **Observatory** | `<button>` named "Observatory" (hidden text), with the mission patch, and "Diegox" visible beside it on a laptop, where its name is "Diegox Observatory" (WCAG 2.5.3, label in name) | Top left | [flight-routes.md](./flight-routes.md) › Observatory button |
| **Autopilot** | `<button aria-expanded aria-controls="autopilot" aria-keyshortcuts="F">Autopilot</button>` | Top right; top left beside the patch on phones | Opens and closes the menu |
| **Camera** | `<button aria-keyshortcuts="C" aria-label="Camera: high chase. Change view">` | Top right | Next view; the name always says the current one |
| **>_ Terminal** | `<button>Terminal</button>` | Top right | Parks the flight and S3 to the plain map (FR-030) |
| **plain view** | `<button>plain view</button>` | Top right | `switchToPlain()` from feature 02: S3, writes `sp:view=plain` |

- Every control is at least 44 × 44 px on touch screens, with the feature 01 focus ring, and keeps WCAG AA contrast on the navy (cream on night).
- No Mute button until feature 10.

## Autopilot

```text
<div id="autopilot" class="autopilot" data-open>        cream panel under the HUD (laptop); bottom sheet (phone)
  <h2 id="autopilot-title">Autopilot</h2>
  <ul role="menu" aria-labelledby="autopilot-title">
    <li role="none"><button role="menuitem">About</button></li>
    <li role="none"><button role="menuitem">Now</button></li>
    <li role="none"><button role="menuitem" aria-haspopup="menu" aria-expanded="false">Projects</button>
      <ul role="menu" aria-label="Projects" hidden>
        <li role="none"><button role="menuitem">[Project 1]</button></li> …
      </ul></li>
    … Experiments ▸, Experience, Stack, Extras ▸, /dev/null, Contact (FR-021), Tonight’s sky (feature 009)
  </ul>
</div>
```

- **Roving focus:** one item has `tabindex="0"`, the rest `-1`. ↑/↓ move, → or Enter opens a group, ← closes it, Enter chooses, Esc closes the menu, Home and End jump. Focus returns to the flight area on close.
- **Choosing** an item flies there (`fly(id)`) and closes the menu (on phones, the sheet).
- **First flight:** open on arrival with the hint; focus stays on the flight area, and the menu is one Tab away.
- **Phone:** the sheet sits above the Boost and Land buttons, scrolls inside itself, and has a close button of at least 44 px.
- **A small window with a mouse,** as at 400 % zoom: the same sheet without the close button. It never covers the bar, so the Autopilot button closes it (WCAG 1.4.10).

## Land prompt

```text
<div class="land-prompt" data-dest="<path>">
  [Project 2] · <button class="land-key">Land (E)</button>   laptop (D-083)
  [Project 2] · <button class="land">Land</button>   phone (the Land button, below)
</div>
```

- Shows while `inRange` is set; never covers the autopilot or the HUD. After an autopilot arrival the ship keeps pace with the destination until the visitor steers, so the prompt stays (D-083).
- **E** (flight area focused) or the button runs Land's stand-in ([flight-routes.md](./flight-routes.md)).

## Phone controls (pointer: coarse)

| Control | Element | Where | Size |
|---|---|---|---|
| **Boost** | `<button aria-pressed>Boost</button>`, held | Bottom left | Round, at least 64 px (44 px minimum) |
| **Land** | `<button>Land</button>`, only in range | Bottom right | Round, at least 64 px |

Both take their own pointer, so a second finger can steer at the same time ([controls.md](./controls.md)).

## Hint and camera note

- **Hint** (first flight only, `sp:hints`): laptop "W A S D fly · Shift boost · F autopilot · E land · C camera"; phone "Hold a finger on the sky to steer · Boost · Land". It fades after the first flight input or `hud.hint`, and is not a live region (the flight area's description already carries it).
- **Camera note:** "Camera: top-down" (or chase, high chase) for `hud.cameraNote` after a switch, `aria-hidden` (the announcement below says it).

## Announcements (the live region)

| When | Says |
|---|---|
| The warp's reveal | "Solar system. Fly with W A S D, or open the autopilot with F." (phones: "Solar system. Hold the sky to steer, or open the autopilot.") |
| An autopilot flight starts | "Autopilot: flying to [Project 2]." |
| It arrives | "Arrived at [Project 2]. Press E to land." (phones: "… Tap Land.") |
| Entering a destination's range by flying | "[Project 2] in range. Press E to land." Once per entry |
| A camera switch | "Camera: chase." |
| The return | "Observatory." Then focus moves to the hero's `h1` |
| Failure, plain view, Land, Terminal | As feature 02's switches (S3 announcements) |

## Reduced motion

- No banking, exhaust, tumbling, blinking or pulse; orbits at `orbits.reduced`.
- The warp, the return, Continue flight and autopilot flights are 250 ms crossfades or cuts; camera switches cut.
- The hint and the camera note appear and disappear without movement.
