# Contract: The menu and the bars

The entries and their order are the table in [FR-003](../spec.md). Looks: the study, M1 and L2.

## The button

| # | Rule |
|---|---|
| ME1 | 44 px round, last in the bar, right of the speaker. Name "Menu", `aria-expanded`, `aria-controls` |
| ME2 | The same place on all three screens: `--spacing-3` from the top and the right |
| ME3 | Hidden whenever the bar is: launch, trip, print-in, iris |

## Open

| # | Rule |
|---|---|
| ME4 | A region named "Menu", right after the button in the page's order. Title "Menu" and a close button on a phone, neither on a laptop |
| ME5 | Below the laptop breakpoint a sheet with the margins of the autopilot's, sliding up; above it a panel under the button, `width.menu` wide. With reduced motion both are simply there |
| ME6 | It scrolls inside itself and never covers the bar. At 400 % zoom every entry can be reached |
| ME7 | The focus goes to its first entry. Tab past the last entry leaves it, and it stays open |
| ME8 | Camera, arrows and switches leave it open. Terminal, Plain view and the links close it first, then do what the old buttons did |
| ME9 | Esc, the close button, the menu button and a press beside it close it. That Esc and that press do nothing else |
| ME10 | After closing, the focus is on the menu button; with a card open, in the card |
| ME11 | Opening it lets go of knob, Boost and keys; the flight goes on |
| ME12 | Opening it closes the autopilot's list, and the other way round |

## With a card open

| # | Rule |
|---|---|
| ME13 | It lies above the card. Tab: the card's last control → menu button → open menu → the card's first control; Shift+Tab the other way |
| ME14 | The card is a dialog without `aria-modal`. Everything else behind it can't be reached |
| ME15 | Camera is there but disabled |

## Entries

| Entry | Row |
|---|---|
| Look around | The words, then four 44 px arrows named "Look left" and so on |
| Constellations, Skills | Switches; one turns the other off |
| Camera | The name of the view at the right. Its accessible name is the one of today's button. A press announces the new view |
| Terminal | `>_` and the word |
| Contact, Map, Colophon | Links. Map and Colophon are small, in one row at the end |
| The four switches | The plain footer's two, "Keyboard shortcuts" and "Pause moving details", all in the same look |

## The bars

| Screen | Left | Right |
|---|---|---|
| Landing page | – | speaker, menu |
| Flight | patch (with "Start" when the visit began at an address); on a phone also Autopilot | on a laptop Autopilot (the drawing L2); speaker, menu |
| Sky | patch | speaker, menu |

- One row from 320 px on, at most 60 px high on a phone. Without sound the menu button takes the speaker's place.
- **Landing page on a phone:** Launch and Continue flight in one row, equally wide. Alone, Launch takes the row. On a laptop they stand as today, without Terminal and plain view.
- **The sky's strip:** the caption; under it the compass and the round location button. The refusal's message shows as today.

## Gone

The `···` button, the Settings panel and its sound switch; the Camera, Terminal and plain view buttons on the three screens. The loading screen keeps its plain view link, the plain header its `>_`.
