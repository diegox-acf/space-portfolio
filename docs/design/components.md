# Components

The DOM building blocks (everything that is not the 3D canvas). All of them use P1 tokens ([art-direction.md](art-direction.md)) and motion tokens ([motion.md](motion.md)). Visual references: `explorations/space-design-drafts.html`, `space-terminal-study.html`, `space-motion-study.html`.

## Basics

| Component | Spec | Accessibility |
|---|---|---|
| **Button** | Cream paper (or orange for primary) with ink border and a hard offset shadow; B4 hover (riso shift) and press (stamp) | Native `<button>`; dashed sun focus ring; min 44 px on touch |
| **Launch button** | Primary button + B3 orbiting ✦ | Label "Launch" |
| **Link** | Teal on dark / tealInk on cream; ink-draw underline on hover | Underline always present on focus |
| **Chip** | Mono label in a small rounded rectangle (stack items, quick commands) | Buttons when interactive |
| **Toast** | Small cream paper strip that slides in from the top (e.g. "garbage-collected") | `role="status"` |
| **Mission patch** | SVG component with ring text and centre art; sizes: favicon, 48, 160, full | Decorative unless it is the About header (`alt` = full name) |
| **Paper grain** | Fixed overlay, pointer-events none | Hidden from assistive tech |

## Loading screen

- Centre: mission patch inside a **12-segment progress ring**; segments fill with real progress.
- Under it: **T-minus** countdown in mono (T–03 … T–00).
- The HTML wordmark and tagline stay visible around it.
- After ~8 s: a "continue in plain view" link.
- `role="progressbar"` with `aria-valuenow`; countdown text is `aria-hidden` (the progress value is announced instead).

## Hero block

Kicker (sun, mono), wordmark **DIEGO✦** (cream, 4 px red offset shadow), full-name line (the `h1`), tagline, then **▶ Launch**, **>_ Terminal**, a small **plain view** link, and **Continue flight** for returning visitors.

## HUD (in the universe)

| Area | Content |
|---|---|
| Top left | Mission patch (small) + "Diegox"; acts as the Observatory button |
| Top right | Autopilot, Terminal `>_`, Plain view, Mute, and a small menu with the ship-cursor and reduced-motion switches |
| Bottom centre | Context prompt ("Press E to land" / Land button), first-flight hints |
| Screen edge | Optional off-screen indicator for the nearest or chosen destination |

All HUD controls are real buttons in a logical tab order; the canvas itself is `aria-hidden`.

## Autopilot menu

- Grouped list: About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact.
- Opens as a cream paper panel; groups expand in place.
- First flight: open; afterwards folded into the corner button.
- Keyboard: arrow keys move, Enter selects, Esc closes; announced as a menu with item counts.

## Planet label and reticle

- **Reticle:** a ring with 4 ticks that snaps around the hovered destination; stretches toward black holes.
- **Label:** printed cream tag with ink border on a leader line; name + kind (e.g. "[Project 1] · planet"); placed above or below the destination, clamped to the screen.

## Content card

Anatomy (all variants):

```
┌──────────────────────────────────────┐
│ KICKER · kind               [×] Take off │
│ Title                                 │
│ meta row: date · role · location      │
│ ──────────────────────────────────── │
│ body (markdown)                       │
│ highlights / modules / list           │
│ chips (stack)                         │
│ links ·  Share  ·  Plain view         │
└──────────────────────────────────────┘
```

| Variant | Specifics |
|---|---|
| Project (planet) | Moons listed as "sub-features" with small moon icons |
| Experiment (asteroid) | Compact: title, summary, year, link |
| Experience (station) | Mission log: 5 modules as tabs or a stepper, each with its mission patch, company, dates, shipped list |
| About (sun) | Patch as header, full name, bio, links |
| Stack (satellites) | Groups by star type and category |
| Extra (probe) | Kind badge, issuer, date |
| Contact (beacon) | Big email button with the "transmission" animation; social links |
| Now (nebula) | "Nursery" list with updated date |
| /dev/null | Graveyard entries + feed the void input |
| Planet 404 | "Lost & found": off-CV facts, downloadable patch, secret command |

- Desktop: floating panel beside the destination, opened with **C1 iris**.
- Phones: **bottom sheet** (C2 print run) with a drag handle, ~70% height.
- Focus moves to the title on open; Tab stays inside; Esc = Take off.

## Terminal console (T4)

```
┌─────────────────────────────────────────────┐  cream housing, ink outline
│ ┌─────────────────────────────────────────┐ │
│ │  amber CRT screen (VT323)               │ │  scanlines, slight curvature
│ │  > ls projects                          │ │
│ │  [project-1]  [project-2]  …            │ │
│ │  > _                                    │ │
│ └─────────────────────────────────────────┘ │
│ ADDRESS ○○○○○○○○○○○○○○○○   DATA ○○○○○○○○   │  orange front panel
│ ┃ ┃ ┃ ┃ ┃ ┃ ┃ ┃  switches        ⏻ power   │
└─────────────────────────────────────────────┘
```

- Lamps: unlit = dark orange, lit = sun with a small glow; DATA = bits of the last key, ADDRESS = history position.
- Switches flick when a command runs.
- Phones: the console fills the lower part of the screen; only the DATA lamps; quick-command chips above the keyboard.
- Input: labelled text field; output: `aria-live="polite"` log; lamps/switches `aria-hidden`.

## Mobile controls

- **Joystick** bottom-left (cream ring, ink knob), **Boost** and **Land** bottom-right; autopilot button top-right.
- All ≥ 44 px, inside the thumb zone, never covering the card.

## Feed the void input

Single-line field with a monospace placeholder ("type anything; the void will take it") and the note "nothing is sent anywhere". Enter submits; max ~60 characters.

## Plain view layout

Header (patch, Diegox, "Enter the universe"), sections as cream cards on the navy page, footer (contact, colophon link, reduced-motion switch, ship-cursor toggle). Same card components as the universe, without the 3D.

## 404 page

Planet 404 illustration (static poster in plain view, the 3D planet in the universe), "404 · lost in space", **Autopilot home** and **Plain view** buttons.
