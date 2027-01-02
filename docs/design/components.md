# Components

The DOM building blocks (everything that is not the 3D canvas). All of them use P1 tokens ([art-direction.md](art-direction.md)) and motion tokens ([motion.md](motion.md)). **Design base: `explorations/ui-kit.html`** ([D-051](../decisions.md)), with `space-design-drafts.html`, `site-mock.html`, `space-terminal-study.html` and `space-motion-study.html`.

## Component tokens

| Token | Values |
|---|---|
| Text sizes | See [art-direction.md](art-direction.md) › Typography |
| Borders | thin **2 px** (chips, prompt pills, icon buttons); thick **3 px** (buttons, fields, labels, cards, panels) |
| Hard shadows | **4 px** (buttons: straight down; labels and toasts: diagonal); **6 px** diagonal (cards, panels). Ink on paper; `void` under secondary buttons on navy |
| Spacing | 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px |
| Corners | **6** keys, checkboxes · **10** fields, labels, toasts · **14** cards, panels · **22** phone sheet, console · **pill** buttons, chips |
| Touch size | 44 px minimum for every control |
| Focus ring | 2 px solid `sun`, 3 px offset, on a 7 px solid `ink` band. The whole screen: four corner marks of 24 px, 2.5 px wide ([D-168](../decisions.md)) |

A surface sets the line colour: `cream` lines on navy, `ink` lines on cream and paper. A cream card on navy counts as paper.

## Basics

| Component | Spec | Accessibility |
|---|---|---|
| **Button** | Pill, 44 px tall, 700 at body size. **Primary:** `orange`, 3 px ink border, 4 px ink shadow straight down. **Secondary:** filled with the surface colour (`sky` on navy, `cream` on paper), 3 px line-colour border, 4 px shadow (`void` on navy, `ink` on paper). **Hover:** the next ink slides in from the left, `sun` on orange and on paper, `cream` on navy, with ink text ([D-170](../decisions.md)), and the 16 px ✦ goes round it, 8 px outside (4 px at small and round buttons and the flight's tools; [D-167](../decisions.md)). **Press:** drops 4 px onto its shadow (the stamp). **Small:** the button element is 44 px tall (the touch area) and draws a 36 px pill inside it, 13 px text ([D-054](../decisions.md): a margin is not part of the touch area). **Disabled ("unprinted"):** dashed line-colour outline, no fill, no shadow, no hover | Native `<button>`; focus ring; 44 px touch area |
| **Launch button** | Primary button with a ▶ | Label "Launch" |
| **Icon button** | Round, drawn 36 px inside a 44 px element (the touch area), 2 px line-colour border, 19 px icon. Hover fill `horizon` on navy, `sun` on paper; press drops 2 px | `aria-label`; the icon is `aria-hidden` |
| **Icons** | Line icons on a 24 px grid, 2–2.3 px round strokes in the text colour: autopilot, terminal, sound, muted, menu, share, external, plain view, back, close, info | Decorative |
| **Mute button** | Round, 44 px, `sky` with a 2 px `cream` edge and a speaker in lines: waves when on, a cross when muted ([D-147](../decisions.md)). At the top right of all three screens, left of the menu button ([D-171](../decisions.md)) | Named "Mute", with `aria-pressed`; the name never changes. `M` works in flight, in the sky and on an open card |
| **Link** | `cream` on navy, `ink` on paper, 700. A 1 px underline at rest, replaced on hover and focus by a 2.5 px line drawn from the left (L1) | Always underlined, so links inside sentences pass WCAG |
| **Current page** | A 4 px bar under the nav link: `orange` on navy, `orangeInk` on paper | `aria-current="page"` |
| **Chip** | Pill in the body font, 700 at chip size, 2 px ink border, `paper` fill. Interactive chips (terminal quick commands) turn `sun` on hover | Buttons when interactive |
| **Hover label** | Printed tag: `cream`, 3 px ink border, 10 px corners, 4 px diagonal shadow; name (15 px bold) over kind | Mirrors an HTML label |
| **Prompt pill** | `cream` pill, 2 px ink border, 700 13 px: "[Project 1] · E to land" | Announced with the prompt |
| **Key** | 1.5 px line-colour border with a 3 px bottom edge, 6 px corners, 700 12 px | `<kbd>` |
| **Toast** | `cream`, 3 px ink border, 10 px corners, 4 px diagonal shadow, small 600 text after a `teal` info icon. Drops in from the top (`arrive` easing) and stays about 3 s | `role="status"` |
| **Mission patch** | SVG component with ring text and centre art; sizes: favicon, 48, 160, full | Decorative unless it is the About header (`alt` = full name) |
| **Paper grain** | Fixed overlay, pointer-events none | Hidden from assistive tech |

## Loading screen

- Centre: mission patch inside a **12-segment progress ring**; segments fill with real progress.
- Under it: **T-minus** countdown in mono (T–03 … T–00).
- The HTML wordmark and tagline stay visible around it.
- After ~8 s: a "continue in plain view" link.
- `role="progressbar"` with `aria-valuenow`; countdown text is `aria-hidden` (the progress value is announced instead).

## Hero block

Full name (the `h1`: small caps, `sun`, letter-spaced) above the wordmark **DIEGO✦** (cream, 4 px red offset shadow), then the tagline ([D-050](../decisions.md)), then **▶ Launch**, **>_ Terminal**, a small **plain view** link, and **Continue flight** for returning visitors.

**Tagline line** ([D-065](../decisions.md), [D-070](../decisions.md)): in the universe hero, the lead "Software developer" sits on its own line with the typed line under it ([D-067](../decisions.md)), left-aligned on a laptop and centred on a phone: `cream` letters in the monospace font at 700 (0.92 em), as wide as the longest phrase, with a `sun` block cursor (0.55 em × 1 em) blinking after the last letter. On narrow screens the letters shrink until the longest phrase fits one line. The typed line is `aria-hidden`; a visually hidden line gives screen readers the lead and every phrase once. Plain view shows the still line in the hero. The tagline keeps the height of the lead's line plus the typed line from first paint, so the swap moves nothing.

**About line** ([D-066](../decisions.md)): under the bio in the About section, on the home page and on `/about`, one bold line with the lead in `sun` and every phrase in `cream`, "·" between them. On a cream card (`/about`) the lead is `orangeInk` and the phrases `ink`, for contrast. Page text: it shows in every mode and with JavaScript off.

## HUD (in the universe)

| Area | Content |
|---|---|
| Top left | Mission patch (small) + "Diegox"; acts as the Observatory button |
| Top right | Speaker and menu ([D-147](../decisions.md), [D-171](../decisions.md)). On a laptop Autopilot stands before them; on a phone it is at the top left, beside the patch |
| Bottom left | Phone: the joystick ([D-173](../decisions.md)). Laptop: the line of keys ([D-174](../decisions.md)) |
| Bottom right | Phone: Boost, and Land above it near a place, with the place's name |
| Bottom centre | Laptop: context prompt with its Land button |
| Screen edge | Optional off-screen indicator for the nearest or chosen destination |

All HUD controls are real buttons in a logical tab order; the canvas itself is `aria-hidden`.

While a card is open ([D-097](../decisions.md)): Autopilot and the menu's Camera are disabled ("unprinted"), the joystick, Boost, the prompt and the line of keys are hidden, and the Observatory button, the speaker and the menu keep working. In a visit that began by an address, the Observatory button reads "Start from the beginning" on a laptop and "Start" on a phone.

## Autopilot menu

- Grouped list: About · Now · Projects ▸ 6 · Experiments ▸ 4 · Experience · Stack · Extras ▸ 4 · /dev/null · Contact.
- Opens as a cream paper panel (3 px ink border, 14 px corners, 6 px shadow); groups expand in place. Rows are small text; hover tints them orange; the newest project is in `orangeInk` with "newest".
- First flight: open on a laptop, closed on a phone ([D-173](../decisions.md)); afterwards folded into its button.
- Keyboard: arrow keys move, Enter selects, Esc closes; announced as a menu with item counts.

## Planet label and reticle

- **Reticle:** a ring with 4 ticks that snaps around the hovered destination; stretches toward black holes.
- **Label:** printed cream tag with ink border on a leader line; name over kind (e.g. "[Project 3]" over "Mars · orbiter mission"); placed above or below the destination, clamped to the screen.
- **Names in flight** (`sun`, beside each place) have a hard 2 px `ink` edge all around, no blur, so they read over the comet's trail too ([D-123](../decisions.md)).

## The message for a returning visitor

"New mission: [title] was on /now last time you were here." ([D-124](../decisions.md), [D-128](../decisions.md)): `cream` with a 3 px ink frame, 10 px corners and a 4 px shadow straight down, at the top under the flight bar, at most 88% of the width; it wraps. It has no button and takes no presses. It waits for two quiet seconds of free flight, stays for eight, steps back when anything covers the flight, and is announced once. Reduced motion: it appears without sliding.

## Content card

Anatomy (all variants):

```
┌──────────────────────────────────────┐
│ KICKER · kind                         │
│ Title                                 │
│ meta row: date · role · scope         │
│ ──────────────────────────────────── │
│ body (markdown)                       │
│ highlights / modules / list           │
│ chips (stack)                         │
│ links ·  Share  ·  Plain view         │
│ [Take off · Esc]  [Next mission →]    │
└──────────────────────────────────────┘
```

| Variant | Specifics |
|---|---|
| Project (mission) | Kicker "[Body] · [craft] mission", scope in the meta row, a screenshot or clip slot, instruments listed with small instrument icons, **Next mission →** ([D-050](../decisions.md), [D-086](../decisions.md)). One that began on `/now` carries a tilted ink stamp, "From /now [month]": `red` frame, `orangeInk` letters ([D-124](../decisions.md)). It stands beside the title, or under it without room, and never over text ([D-128](../decisions.md)) |
| Experiment (asteroid) | Compact: title, summary, year, link |
| Experience (station) | Mission log: 5 module **tabs** coloured like the station modules (orange, teal, sun, red, cream), 3 px ink, 10 px top corners; the selected tab rises; arrow keys move between them. The panel below (`paper` fill) holds the role, company, dates and shipped list ([D-051](../decisions.md)) |
| About (sun) | Patch as header, full name, bio, the About line (the lead and every phrase, [D-066](../decisions.md)), links |
| Stack (satellites around Earth) | Groups by star type and category |
| Extra (probe) | Kind badge, issuer, date |
| Contact (Earth) | Big email button with the "transmission" animation; social links |
| Now (comet) | "Passing through": list with the updated date in the kicker ([D-086](../decisions.md)) |
| /dev/null | "Things that fell in": graveyard entries + feed the void input |
| Planet 404 | "Lost & found": off-CV facts, downloadable patch, secret command |

- **Look:** `cream`, 3 px ink border, 14 px corners, 6 px diagonal shadow, 16 × 18 px padding. Kicker in label caps (`orangeInk`), title 26 px, meta in `muted`, media slot with a 2 px dashed ink border and 10 px corners, highlights with ✦ bullets, instruments with small instrument icons, links row, then **Take off · Esc** (small secondary) and, on projects, **Next mission →** (small primary).
- Desktop: floating panel beside the destination, opened with **C1 iris**.
- Phones: **bottom sheet** (C2 print run): `cream`, 3 px ink top border, 22 px top corners, a 44 × 5 px handle, title 22 px, about 70% of the screen height.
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
│ ADDRESS ○○○ ○○○ ○○○ ○○○   (12)            │  orange front panel
│ DATA    ○○ ○○○ ○○○        (8)             │
│ SWITCHES ┃┃┃ ┃┃┃ ┃┃┃ ┃┃┃  (12)            │
└─────────────────────────────────────────────┘
```

- Lamps: unlit = dark orange, lit = sun with a small glow; DATA = bits of the last key, ADDRESS = history position.
- Switches flick when a command runs.
- Laptop: 800 px wide, screen 430 px high, VT323 at 21/23 px (S2, [D-101](../decisions.md)).
- Phones: only the amber screen, edge to edge and full height, without the housing; name plate and Off at the top, one row of quick-command chips, a thin orange strip with the DATA lamps (P2, [D-101](../decisions.md)). The phone's keyboard opens only on a tap on the command line, and everything moves above it ([D-107](../decisions.md)). When less than 260 px of height is left, the chips and the strip step aside and Off sits at the end of the command line's row ([D-112](../decisions.md)).
- Input: labelled text field; output: `aria-live="polite"` log; lamps/switches `aria-hidden`.
- Colours ([D-109](../decisions.md)): text `#ffb347`, bright `#ffe2a8`, dim `#e0a54e` on glass `#170e03`, from `tokens/terminal.json`, used only here.
- The phone layout also shows under 760 × 600 px, so at 200 % and 400 % zoom. Phone text is 20/22 px.
- It opens from "Terminal" in the menu of the three screens ([D-171](../decisions.md)) and from the plain header's button. Structure, focus and layouts: `specs/005-terminal/contracts/terminal-dom.md`.

## Mobile controls

- **Joystick** (J1, T1, [D-173](../decisions.md)): bottom left, a 124 px ring, `sky` at 72 % with a 2 px `cream` line and four ticks, and a 56 px `cream` knob with a 3 px `ink` edge that moves 42 px at most. The ship turns to where the knob points. A press beside the knob counts at once, so nobody has to drag.
- **Boost** bottom right, 76 px, `sky` with a `cream` edge, `orange` while held. **Land** (or Warp) above it, 76 px, `sun` with an `ink` edge, only in range, with the place's name above it (B1).
- The exact sizes are those of [space-phone-study.html](../explorations/space-phone-study.html).
- All ≥ 44 px, inside the thumb zone, never covering the card.

## Feed the void input

Single-line field with a monospace placeholder ("type anything; the void will take it") and the note "nothing is sent anywhere · 60 characters at most". Enter submits; a longer text is cut, and a message says so. On a phone the keyboard closes after each text. On the plain page a small hole opens at the end of the field and swallows the letters ([D-116](../decisions.md)). When three texts are still being eaten, the next one stays in the field and the message says "Still chewing. One moment." The field has no name, no address to send to, and no completion or spell checking ([D-120](../decisions.md)).

## Form controls

- **Text field:** 44 px tall, 10 px corners, 3 px ink border, `paper` fill, 16 px mono, 12 px side padding. Label above (800, small); help below (`muted`). **Error:** `redInk` border and bold `redInk` help (`sun` on navy), with `aria-invalid` and `aria-describedby`. **Disabled:** dashed border, no fill.
- **Switch** (ship cursor, reduced motion, sound): a 48 × 28 px pill track with a 3 px line-colour border. Off: empty track, knob in the line colour on the left. On: `orange` track, `ink` knob on the right with a small `sun` ✦. The knob slides with the `arrive` easing. `role="switch"`.
- **Checkbox:** 24 px, 6 px corners, 3 px border; checked = `orange` fill with an ink tick. **Radio:** 24 px circle; checked = `orange` with an ink dot (none are needed yet).
- Every control sits in a label row at least 44 px tall.

## Menu

The round burger button at the top right of the landing page, the flight and the sky ([D-171](../decisions.md); it replaces the `···` Settings menu of [D-133](../decisions.md)). On a phone a `cream` sheet from the bottom with the title "Menu" and a close button (M1); on a laptop a `cream` panel under the button. Rows at least 44 px tall: an icon, the words, and on the right a switch or the current value; small links at the end. What it holds on each screen is listed in [features/13-phones-and-flight.md](../features/13-phones-and-flight.md).

## Line of keys

Bottom left of the flight, where there is a mouse ([D-174](../decisions.md)): keys in `sun`, words in `cream`, 13 px mono, with a 2 px `ink` edge around the letters and no box; a ✕ at its end closes it for good, and the menu's switch brings it back.

## Ship cursor

The picked render is [space-cursor-study.html](../explorations/space-cursor-study.html) ([D-022](../decisions.md), [D-131](../decisions.md)).

- **Rocket:** 33 px long, nose on the click point; `cream` body, `red` fins, `teal` window, `orange` flame, `ink` outline.
- **Docking ring:** 24 px, dashed `sun` on a solid `ink` ring, around the nose. Over buttons, links and the observatory ([D-169](../decisions.md)). A click stamps the same ring once, growing and fading.
- **Aiming mark:** the reticle made small, 22 px: a ring, four ticks and a dot, `sun` on `ink`.
- One of them at a time, never together with the system pointer. Text fields keep the system's text pointer.
- **The system pointer stays** with forced colours and where the device asks for more contrast ([D-137](../decisions.md)).

## Plain view layout

Built from what is approved ([D-052](../decisions.md)): the layout of drafts screen 10, the components of `explorations/ui-kit.html` ([D-051](../decisions.md)) and the night look of `explorations/site-mock.html`. Screen 5 is the item card and screen 2 the hero. A dedicated design round is in [later.md](../later.md).

- **Page:** the navy `sky` with paper grain, as in the site mock. Content sits on cream paper cards; text directly on navy is `cream` (13.5:1), section labels `orange` label caps (6.7:1).
- **Header:** the patch and "Diegox" lead home. Page links on the right: Projects, Experience, About, Contact and Map on a laptop; Map only on a phone ([D-042](../decisions.md)). From feature 05 a `>_` button opens the terminal: "`>_` Terminal" on a laptop, only the icon on a phone ([D-105](../decisions.md)). Cream text and a 3 px cream line under it; the current page has the 4 px `orange` bar. "Enter the universe" joins the links in feature 02; under 900 px it shows only "Enter" ([D-113](../decisions.md), [D-115](../decisions.md)). The header stays on one row from 320 px up.
- **Footer:** navy, with a 3 px cream line above it; contact, map and colophon links, the reduced-motion switch and, where there is a mouse, the ship-cursor switch from feature 08.

- **Grid:** item cards in 3 columns on a laptop (screen 10), one full-width column under 760 px (FR-012).
- **Item pages:** the full card. A project page ends with **Next project →**: the next older project, and the oldest leads to the newest. Take off is universe-only ([D-054](../decisions.md)).

Same card components as the universe, without the 3D.

## 404 page

Planet 404 illustration: a poster in plain view, with the words on one side and the planet large and cut off by the page ([D-151](../decisions.md)); the 3D planet in the universe. "404 · lost in space", **Autopilot home** and **Plain view** buttons.
