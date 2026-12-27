# Contract: Opening, Closing and Travelling

How the terminal sits on top of the site. It adds to [feature 004's routes](../../004-landing-and-cards/contracts/routes.md) and **replaces its rule 14** (Terminal no longer parks the flight). Every other rule there stays. Reasons: [research R2 to R5](../research.md), D-100, D-104, D-106.

## Opening

| # | Where | How | What happens |
|---|---|---|---|
| O1 | Hero, flight or open card, plain page | `>_` button | The world pauses, the console rises and powers on. One history step is added at the same address |
| O2 | Anywhere, also inside the console | Ctrl + backtick: the key left of 1, or the key that types a backtick. Never with Alt or AltGr | As O1; if it is open, it closes |
| O3 | The flight area has the focus | The same keys alone | As O1. The backtick isn't typed |
| O4 | Loading screen, warp, print-in, landing, take-off, return, poster swap, the journey's own address change under way | Any | Nothing, and the press isn't kept |
| O5 | A page whose 3D is still loading | Any | The 3D is given up: the page stays plain, "Enter the universe" is on offer |
| O6 | First press of the visit | Any | The files load first; the button is marked busy. A second press cancels |

**In the universe view, below the hero,** no `>_` is on screen: the plain header is hidden there. The hero's button is a scroll away, and the shortcut works.

**Keys inside the console** don't reach the page or the flight, except the shortcut, which is heard first.

**The page behind** neither scrolls nor shifts, with the wheel, a finger or keys, also when the text is at its end.

On opening: held keys and touches are let go, the autopilot menu closes, an autopilot flight pauses where it is, the first flight's hint waits, and an open card becomes invisible.

## Closing

| # | How | What happens | History |
|---|---|---|---|
| O7 | `exit`, Esc, the power key, Ctrl + backtick, Android's back gesture (as a close request) | Power-off, sink, the world goes on, the card is back, the focus returns | −1 |
| O8 | Browser Back, or a back swipe | The same | The step is already gone |
| O9 | Back twice quickly | The first closes; the second acts on what is behind, by the rules of feature 004 | −2 |
| O10 | Forward afterwards | Nothing: the terminal stays closed | 0 |
| O11 | Reload while open | The page loads with the terminal closed; the left-over step is removed | −1 |
| O12 | The address changes under it for another reason | It closes at once, without touching the history | – |

Opening again while it closes waits until the step is gone.

After O7 and O8 the address, the title, `sp:view`, `sp:last`, the place, the card with its scroll position and role tab, and the scroll of the page are as before.

**Focus returns** to the element that had it. If that is gone or hidden: the card's heading when landed, else the flight area, else the page's heading. Pressing `>_` in the flight's bar while a card is open doesn't take the focus from the card.

## Travelling

`open <name>` for a place, after it printed its line:

| # | Where | Printed | Then |
|---|---|---|---|
| O13 | Hero on screen | `› AUTOPILOT ENGAGED` | Rule 2 for that place: crossfade to `/system`, fly, land |
| O14 | Flight | `› AUTOPILOT ENGAGED` | Fly and land, as an autopilot pick |
| O15 | Card at another place | `› AUTOPILOT ENGAGED` | Rule 7: take off, fly, land |
| O16 | Card at the same place | `› YOU ARE HERE` | Closes, and the card shows |
| O17 | *Gone since feature 006 ([terminal.md](../../006-dev-null/contracts/terminal.md)): O13 to O16 hold.* Universe, `/dev/null` | `› OPENING /dev/null` | Rule 15: S3 to its plain page; Back returns |
| O18 | Plain page, or home scrolled past the hero | `› OPENING /projects/…` | The place's page, as from a link. Focus on its heading. No 3D, `sp:view` unchanged |
| O19 | Plain page, already that page | `› YOU ARE HERE` | Closes; focus on its heading |

- **Hero on screen** means that at least half of the hero's stage is visible.
- **Order:** 0.4 s after the line the console powers off, and its history step is removed. When both are done, the trip starts. Until then everything behind stays paused, and no key or tap can start a second trip. The console does the waiting and tells the host when it is off. Closing it another way in those 0.4 s (Esc, Off, the shortcut, Back) calls the trip off.
- **Focus:** in flight it goes to the flight area, as after a pick in the autopilot.
- **Links in the text:** a site address that is a place acts like `open`. Another page of the site opens as O18, or by rule 16 in the universe; it isn't a command that can be typed, so it stays out of the history. A click for a new tab or window is left to the browser. Other addresses open as on the pages.

## Failure notice

- **Text:** "The terminal didn't load." with a link, "Open the map". It is an alert, shown at the bottom of the window in every mode, and goes away on the next press of `>_`, a page change or its close button, which gives the focus back as closing the console does.
- **The link** goes to `/system`. From the flight or a card it does what rule 14 did: a card closes first, the flight parks, S3 to the plain map.

## Tests

`tests/component/terminal-host.test.tsx`: O4 to O12 with a fake history. `tests/e2e/terminal.spec.ts`: O1 to O12 over the hero, the flight, a card and a plain page. `tests/e2e/terminal-travel.spec.ts`: O13 to O19 with address, Back and focus.
