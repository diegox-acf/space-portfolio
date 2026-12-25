# Contract: Labels, Landing and Cards on the Page

Adds to [feature 03's flight-dom.md](../../003-launch-and-flight/contracts/flight-dom.md) and [controls.md](../../003-launch-and-flight/contracts/controls.md). What isn't mentioned stays.

## Layers

From back to front: plain page (inert while flying) · 3D canvas · warp and print-in canvas · labels, orbit names, reticle · HUD · card. The first four are `aria-hidden`; the HUD and the card are not.

While a page is being replaced by an arrival, the layer is fixed, full size and invisible, and takes no input.

## State attributes on `.flight-hud`

| Attribute | Values | New or changed |
|---|---|---|
| `data-journey` | feature 03's, plus `printing`, `landing`, `landed`, `takingOff` (the store's own names) | Changed |
| `data-at` | destination path, or absent | New |
| `data-hover` | destination path, or absent | New: what the reticle is on |
| `data-in-range` | destination path, or absent | As before |

On `<html>`: `data-touched` once the visitor has scrolled, pressed or typed.

## Reticle and label

- Drawn as page elements over the canvas, moved with transforms only.
- **Laptop**: shown while the pointer is on a destination in free flight. The label has the name, the kind and a leader line. The normal pointer stays.
- **Kinds**: "the sun" · "Earth · home" · "space station · in Earth orbit" · "satellites around Earth" · "[Body] · [craft] mission" (plus "· newest") · "asteroid · main belt" · "probe · leaving the solar system" · "comet · passing through" · "black hole · far beyond the system". The name above it is the destination's, so a mission shows the project's title.
- **Phone**: the first tap shows the reticle and the label with a second line, "Tap again to go". A tap elsewhere, steering or a landing clears it.
- **Scenery**: a click or tap shows its note in the camera note's place. It is announced, too.
- **Reduced motion**: they appear and disappear without snap, growth or pulse.

## Input

| Input | In free flight | While landed |
|---|---|---|
| Click on a destination | Fly there and land | – |
| Tap on a destination | Label, then fly there and land | – |
| E, Land (E), Land on a phone | Land at the prompt's destination | – |
| Autopilot pick | Fly there and land | Not open; F does nothing |
| Esc | Closes the autopilot (003) | Take off |
| Flight keys, C | As 003 | Nothing |
| Drag the sheet's handle down 80 px or more | – | Take off |

The same landing never starts twice. Esc during the swoop calls it off.

## The card

```html
<section class="land-card" role="dialog" aria-modal="true" aria-labelledby="land-title">
  <div class="land-handle" aria-hidden="true"></div>          <!-- phone -->
  <div class="land-scroll" tabindex="0" role="region" aria-labelledby="land-title">
    <!-- the plain page's own card: kicker, <h2 id="land-title" tabindex="-1">, content -->
  </div>
  <footer class="land-actions">
    <button>Take off · Esc</button>
    <button>Next mission →</button>                            <!-- projects only -->
    <button>Share</button>
    <a href="[same address]">Plain view</a>
  </footer>
</section>
```

- **Order**: Take off is first in the footer and always visible; only `.land-scroll` scrolls. `tabindex="0"` is there only while it overflows.
- **Laptop** (640 px and wider): right side, up to 390 px wide, C1 iris out of the destination. **Phone**: bottom sheet up to 70 % of the height, C2 print run. The same elements in both. The opening plays once (`data-opening`, gone when it ends), so a pause, a resize or a motion switch never replays it; take-off plays it backwards (`data-closing`).
- **Headings**: one level under the card's `h2`: `h3` for parts, stack groups and roles, `h4` for the parts of a role.
- **Same content as the plain page**: defined in FR-023. The test reads the plain page's content, without its `h1`, intro line and "Next project", and finds every text in the card, tab by tab.
- **Forced colours**: borders come from the system colours; nothing is told by colour alone.
- **Take off · Esc** reads "Take off" to screen readers, with `aria-keyshortcuts="Escape"`. On touch the "· Esc" is hidden.

### Role tabs (Experience)

`role="tablist"` labelled "Mission log", one `tab` per role, one `tabpanel`. ←/→ move and select, Home and End go to the ends, and only the selected tab is in the Tab order. The tab shows the years; its accessible name is the company and the years.

### Contact

The email button is an `<a href="mailto:…">`. Pressing it plays the "transmission" and opens the mail app straight away. The address is also written as text. A placeholder address is text, not a link.

### Share

1. The device's share sheet, on touch devices that have one.
2. Else copy: the button reads "Link copied" for `motion.hud.note`, and it is announced.
3. Else a read-only text field with the address, selected and focused, under the buttons.

## Focus

| When | Focus goes to |
|---|---|
| The card opens (landing or S4) | The card's heading |
| Tab in the card | Around inside the card |
| Take-off settles | The flight area, or the autopilot button when the landing began in the menu |
| Next mission | Stays on the flight area during the flight, then the new heading |
| The card returns after a park | The card's heading |

While landed the HUD bar is out of the Tab order. By mouse and touch, Observatory, Terminal and Plain view keep working; Autopilot and Camera are disabled from the swoop to the end of take-off; Boost, the land prompt and the first flight's hint aren't shown (D-097).

When the visit began by an address, the Observatory button is named "Start from the beginning" for the whole visit. A laptop shows that text in place of "Diegox"; a phone shows the patch and "Start".

## Announcements

| Event | Text |
|---|---|
| Landing starts | "Landing at [name]" |
| Card opens | Nothing: focus on the heading reads it |
| Landing called off, take-off | "Back in flight near [name]" |
| Print-in to a destination | "Universe on. [name]" |
| Print-in to free flight | "Universe on. Solar system" |
| Entering by the button | "Loading the universe", then nothing until it is on. The count on the button is only visible: its name stays "Entering… press to stop" |
| Stopped by the button | "Stopped. Plain view on" |
| Share | "Link copied", or "Copy the link from the field" |
| Scenery | Its note |
| Email | "Sending the transmission…", then "Transmission sent: your mail app opens" |

## Reduced motion

Landing and take-off are cuts, the card and S4 fade in at most 250 ms, the landed camera is still, and the transmission is only a change of text. The switch applies at once: turning it on during a swoop finishes it.

## Sizes

44 px targets on touch, 24 px with a mouse; everything usable at 320 px wide and at 200 % zoom. When the height is under 480 px, the sheet takes the full height minus the HUD bar (two rows on a phone). Under 352 px on a narrow screen (400 % zoom, [D-099](../../../docs/decisions.md)), it covers the bar too, without its handle, so there is room to read; Take off and Plain view are in the card.
