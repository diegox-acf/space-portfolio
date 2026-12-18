# 04 · Landing + cards

**Tier:** must · **Depends on:** 03 · **Milestone:** M3 Flyable

## Goal

Turn the world into a portfolio: hovering, approaching and landing on any destination opens its content card, and every destination has its own shareable URL.

## User stories

- As a visitor, I hover a planet and see what it is before I go there.
- As a player, I fly close, press E (or tap Land) and the camera swoops into orbit while the card opens.
- As a visitor, I read the content, follow its links, and take off again.
- As someone who received a link, I land straight on that project.
- As a visitor, the browser Back button takes me to where I was before.

## Behaviour

**Hover in the world (desktop)**
- The pointer turns into the **reticle** over a destination (the ship cursor hands over, feature 08) and locks onto it.
- The destination grows slightly, its orbit line lights up, and a **printed label** appears on a leader line (above or below, kept inside the screen).
- Near the black hole the reticle stretches toward it.

**Phones:** the first tap on a destination shows its label; a second tap (or the Land button) lands.

**Proximity:** within a destination's radius, a prompt appears: "Press **E** to land" / **Land** button.

**Landing (2–3 s)**
- GSAP camera swoop into an orbit around the destination; the destination fills one side of the screen.
- The card opens: **C1 iris** out of the planet on desktop, **C2 print-run bottom sheet** on phones.
- The URL updates (`history.pushState`) to the destination's route; the page title updates; a live region announces "Landed on [name]".

**Cards (DOM)** — anatomy and variants in [design/components.md](../design/components.md)

| Destination | Card content |
|---|---|
| Sun (`/about`) | Mission patch header, full name, bio, links |
| Satellites (`/stack`) | Stack by star type (core / regular / occasional) and category |
| Station (`/experience`) | Mission log: 5 role modules with patches, step through with tabs or arrows |
| Relay beacon (`/contact`) | Email and social links; clicking email plays the "transmission" animation |
| Planet (`/projects/<slug>`) | Title, tagline, date, role, scope, stack chips, screenshot or clip, summary, highlights, moons, links, **Next planet →** ([D-050](../decisions.md)) |
| Asteroid (`/experiments/<slug>`) | Small card: title, summary, year, link |
| Probe (`/extras/<slug>`) | Kind, title, issuer, date, summary, link |
| `/now`, `/dev/null`, Planet 404 | Defined in features 07, 06, 11 |

Every card has: **Take off** (and Esc) as a button at the bottom, **Share** (copy the URL), and a link to the same content in plain view.

**Take off:** reverses the swoop and the card animation; returns to flight near the destination.

**URLs and history**
- Landing pushes the route; taking off goes back to `/system`.
- Browser **Back/Forward**: take off from the current destination and fly to the previous one (short autopilot hop).
- Routes are the same as plain view (feature 01), so a URL works in both modes.

**Deep links**
- Opening a destination URL directly: if the universe is available, skip the hero and play **S4 halftone print-in** (~1 s), mount the system already in orbit around that destination, card open. A "start from the beginning" link goes to the hero.
- Without WebGL: the plain page (it's the same URL).

**Keyboard and focus**
- When the card opens, focus moves to its heading; Tab stays inside the card until Take off (Esc). Focus returns to the autopilot button or the canvas afterwards.

## Acceptance criteria

- [ ] Hover shows reticle, growth, orbit highlight and label on desktop; first tap/second tap works on phones.
- [ ] E / Land lands from within the proximity radius; the autopilot also ends in a landing.
- [ ] Each destination type opens the right card with content from the content layer.
- [ ] The URL, title and announcement update on landing; Back/Forward move between destinations.
- [ ] A deep link lands directly with S4 and the card open, in under ~2.5 s after first paint on a laptop.
- [ ] Cards meet WCAG 2.2 AA: focus management, Esc closes, headings, contrast, 44 px targets on touch.
- [ ] Reduced motion: swoop → cut, iris/print-run → 250 ms fade.

## Mobile

Bottom sheet (C2) with a drag handle; it covers ~70% of the screen, the planet stays visible above. Swipe down or Take off closes it.

## Reduced motion

Camera cuts instead of swoops; cards fade in; no growth on hover, only the outline and label.

## Out of scope

The special content of /now, /dev/null and Planet 404 (their own features); the terminal's way of opening cards (05 reuses these cards).

## Open questions

| Question | Default |
|---|---|
| Does taking off change the URL to `/system` or keep the last destination? | `/system` |
| What do `/projects`, `/experiments` and `/extras` do in the universe? | Open `/system` with the autopilot on that group |
| Station: one URL or one per role? | One URL (`/experience`); roles are sections inside the card |
