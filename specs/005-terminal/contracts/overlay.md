# Contract: Opening, Closing and Travelling

How the terminal sits on top of the site. It adds to [feature 004's routes](../../004-landing-and-cards/contracts/routes.md) and **replaces its rule 14** (Terminal no longer parks the flight). Every other rule there stays. Reasons: [research R2 to R5](../research.md), D-100, D-104, D-106.

## Opening

| # | Where | How | What happens |
|---|---|---|---|
| T1 | Hero, flight or open card, plain page | `>_` button | The world pauses, the console rises and powers on. One history step is added at the same address |
| T2 | Anywhere | Ctrl + backtick: the key that types a backtick, or the key left of 1 | As T1; if it is open, it closes |
| T3 | The flight area has the focus | Backtick alone | As T1. The backtick isn't typed |
| T4 | Loading screen, warp, print-in, landing, take-off, return, poster swap, page change under way | Any | Nothing, and the press isn't kept |
| T5 | A page whose 3D is still loading | Any | The 3D is given up: the page stays plain, "Enter the universe" is on offer |
| T6 | First press of the visit | Any | The files load first; the button is marked busy. A second press cancels |

On opening: held keys and touches are let go, the autopilot menu closes, an autopilot flight pauses where it is, and an open card becomes invisible.

## Closing

| # | How | What happens | History |
|---|---|---|---|
| T7 | `exit`, Esc, the power key, Ctrl + backtick, Android's back gesture (as a close request) | Power-off, sink, the world goes on, the card is back, the focus returns | −1 |
| T8 | Browser Back, or a back swipe | The same | The step is already gone |
| T9 | Back twice quickly | The first closes; the second acts on what is behind, by the rules of feature 004 | −2 |
| T10 | Forward afterwards | Nothing: the terminal stays closed | 0 |
| T11 | Reload while open | The page loads with the terminal closed; the left-over step is removed | −1 |
| T12 | The address changes under it for another reason | It closes at once, without touching the history | – |

After T7 and T8 the address, the title, `sp:view`, `sp:last`, the place, the card with its scroll position and role tab, and the scroll of the page are as before.

**Focus returns** to the element that had it. If that is gone or hidden: the card's heading when landed, else the flight area, else the page's heading. Pressing `>_` in the flight's bar while a card is open doesn't take the focus from the card.

## Travelling

`open <name>` for a place, after it printed its line:

| # | Where | Printed | Then |
|---|---|---|---|
| T13 | Hero on screen | `› AUTOPILOT ENGAGED` | Rule 2 for that place: crossfade to `/system`, fly, land |
| T14 | Flight | `› AUTOPILOT ENGAGED` | Fly and land, as an autopilot pick |
| T15 | Card at another place | `› AUTOPILOT ENGAGED` | Rule 7: take off, fly, land |
| T16 | Card at the same place | `› YOU ARE HERE` | Closes, and the card shows |
| T17 | Universe, `/dev/null` | `› OPENING /dev/null` | Rule 15: S3 to its plain page; Back returns |
| T18 | Plain page, or home scrolled past the hero | `› OPENING /projects/…` | The place's page, as from a link. Focus on its heading. No 3D, `sp:view` unchanged |
| T19 | Plain page, already that page | `› YOU ARE HERE` | Closes; focus on its heading |

- **Hero on screen** means that at least half of the hero's stage is visible.
- **Order:** 0.4 s after the line, the console powers off and its history step is removed; when it is gone, the trip starts. A key or tap can't start a second trip meanwhile.
- **Links in the text:** a site address that is a place acts like `open`. Another page of the site opens as T18, or by rule 16 in the universe. Other addresses open as on the pages.

## Failure notice

- **Text:** "The terminal didn't load." with a link, "Open the map". It is an alert, shown at the bottom of the window in every mode, and goes away on the next press of `>_`, a page change or its close button.
- **The link** goes to `/system`. From the flight or a card it does what rule 14 did: a card closes first, the flight parks, S3 to the plain map.

## Tests

`tests/component/terminal-host.test.tsx`: T4 to T12 with a fake history. `tests/e2e/terminal.spec.ts`: T1 to T12 over the hero, the flight, a card and a plain page. `tests/e2e/terminal-travel.spec.ts`: T13 to T19 with address, Back and focus.
