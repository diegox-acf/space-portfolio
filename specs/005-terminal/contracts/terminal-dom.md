# Contract: The Console's DOM

Structure, focus, layouts and what assistive technology gets. Reasons: [research R3, R7, R11, R12](../research.md). Look: [components.md](../../../docs/design/components.md) and the picked study (S2, P2).

## Openers

| Where | Element | Name | Visible |
|---|---|---|---|
| Hero | Button, between Continue flight and plain view (it was a link) | Terminal | `>_ Terminal` |
| Flight's top bar | Button, as today | Terminal | `>_ Terminal` |
| Header of every plain page (D-105) | Button after the links, before "Enter the universe" | Terminal | `>_ Terminal`; under 760 px only `>_`, 44 × 44 px |

Beside it, "Enter the universe" shows only "Enter" under 900 px (D-113, D-115), so the header keeps one row from 320 px up. Under 360 px both buttons have less padding, which leaves room for wide system fonts, as on Linux.

All three have `aria-haspopup="dialog"`, `aria-keyshortcuts="Control+`"`, a tooltip with the shortcut, and `aria-busy` while the files load. When that takes over 0.55 s, it dims and "Loading the terminal" is announced. Without JavaScript the header's button isn't shown.

## Structure

```text
dialog.terminal  aria-label="Terminal"  aria-describedby=hint
├── p#hint.sr-only        "Type help for commands. Escape closes the terminal." ("Off closes…" on touch)
├── p.sr-only role="status"  what Tab completed, and what `cd`, `clear` and `reboot` did; empty otherwise
├── .terminal-dim         a press here does nothing
└── .terminal-console
    ├── .terminal-screen
    │   ├── div role="log" aria-label="Output" aria-live="polite" tabindex="0"      the text; it scrolls
    │   ├── form: prompt (aria-hidden), input aria-label="Command", described by the folder it runs in, MORE (aria-hidden)
    │   └── screen effects (aria-hidden)
    ├── ul.terminal-chips aria-label="Commands"        phone layout only
    ├── .terminal-panel (aria-hidden)                  lamps and switches
    └── .terminal-chin: name plate (aria-hidden), the Off button
```

- **Input:** `type="text"`, at most 200 characters, no autocomplete, capitals, correction or spell check, `enterkeyhint="go"`.
- **Pressable names** are buttons and links in the text, at least 24 px high. Only those of the last command are in the Tab order.
- **A drawing** has its description as hidden text, so the live region reads it (T069) ("The black hole with its bright disk, drawn in characters", "DIEGO and a spark in big letters"); its characters are `aria-hidden`. The line under the patch is text.
- **A page as text** has its headings (`role="heading"`: its title 2, one of several 3, sections 3 or 4), and items next to each other are one list.
- **The boot log** is `aria-hidden`. Enter, Space and the paging keys only finish it, except on Off and the chips, which do what they say.
- **The Off button** (the power key) reads "OFF · ESC" on a laptop and "OFF" on a phone. Its name starts with that text and goes on ", turn off the terminal", so voice control and screen readers agree.

## Focus

| When | Focus |
|---|---|
| It opens with a mouse or trackpad | The command line |
| It opens with touch as the main pointer | The text (`role="log"`), so the keyboard stays closed |
| A key is typed while the text has the focus, or after a press on the housing | Goes to the command line |
| A press on empty glass | The command line; on touch only a tap on the command line's row |
| A chip or a name is pressed | Stays where it was; if a pressed name leaves the Tab order, or the chip is gone, the command line, or the text on touch |
| It closes | See [overlay.md](./overlay.md#closing) |

Tab order, in both layouts: text, its names, command line, chips, Off. Nothing outside can be reached.

## Layouts

One set of elements; styles decide from the window's size, not the visible height, so a tablet's keyboard doesn't change the layout. A resize keeps the text, what is typed and the focus.

| | Laptop (S2) | Phone (P2) |
|---|---|---|
| When | At least 760 px wide and 600 px high | Otherwise, so also at 200 % and 400 % zoom |
| Console | 800 px wide, 28 px from the left, 22 px from the bottom; narrower if the window is | Edge to edge, the full visible height |
| Screen | 430 px high, less if the window is short; 21/23 px | Fills what is left; 20/22 px |
| Housing, ADDRESS, switches | Yes | No |
| Chips | No | One row, sliding sideways, 44 px high |
| DATA lamps | In the orange panel | In a thin orange strip at the bottom |

- **Above the keyboard:** the dialog takes the visible height and offset from `visualViewport`. While pinch-zoomed it has the height it would have without the zoom.
- **Under 260 px of visible height** in the phone layout, the chips, the strip and the name plate aren't shown, and Off sits at the end of the command line's row. The text keeps at least three lines, down to about 125 px.
- **Another set of chips** starts at its first one, so `open` is in view right after a `cat`. At the top folder `projects/` shows without sliding from 320 px up: under 360 px the chips sit closer, for wide system fonts.
- **Safe areas** (notch, home bar) are kept free by the browser: the page doesn't ask to go under them.
- **Nothing scrolls sideways** but the chips.

## Motion

| | Normal | Reduced |
|---|---|---|
| Opening | Rise 550 ms (`slide`), dim, power-on 750 ms from 300 ms: dot, line, picture | Fade 250 ms |
| Closing | Picture, line, dot 400 ms; sink from 300 ms (`leave`) | Fade 250 ms |
| Boot log, panic | Line by line | All at once |
| Switches | Three flick for 180 ms on each command | Still |
| `plot` | Disk turns for 6 s | Still |
| Lamps | Change at once | The same |

The site's switch and the device's setting both count, also while it is open. The power-on brightens once; nothing flashes more.

## Forced colours

System colours for text, borders and buttons. Glow, scan lines and gloss are gone. Lamps show on and off by filling.

## Test hooks

`dialog.terminal[data-phase]` (`open`, `closing`), `[data-booting]`, `[data-entered]` (it has come on), `[data-cwd]`, `[data-short]` (under 260 px), `html[data-terminal]`, `.terminal-panel [data-bits]`.

## Tests

`tests/component/terminal-console.test.tsx`: typing, keys, MORE, chips, focus, the log announcing once, reduced motion, layouts. `tests/e2e/terminal.spec.ts` and `terminal-phone.spec.ts`: both layouts with axe, 200 % and 400 % zoom, 320 px, landscape, forced colours.
