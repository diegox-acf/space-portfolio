# 04 · Real solar system, landing + cards

**Tier:** must · **Depends on:** 03 · **Milestone:** M3 Flyable

> **Built and merged (PR #5).**

## Goal

Turn the world into a portfolio. First, replace feature 03's made-up system with the **real solar system** ([D-084](../decisions.md) to [D-086](../decisions.md), [D-088](../decisions.md)). Then hovering, approaching and landing on any destination opens its content card, and every destination has its own shareable URL.

Reference render: [explorations/space-real-system-study.html](../explorations/space-real-system-study.html) (the real system, its hover, landing and cards). The landing framing and the cards' look come from [explorations/space-landing-study.html](../explorations/space-landing-study.html).

## User stories

- As a visitor, I launch into the real solar system: the planets are where they really are today, Earth is home, and Diego's projects are missions to real bodies.
- As a visitor, I hover a destination and see what it is before I go there.
- As a player, I fly close, press E (or tap Land) and the camera swoops into orbit while the card opens.
- As a visitor, I read the content, follow its links, and take off again.
- As someone who received a link, I land straight on that project.
- As a visitor, the browser Back button takes me to where I was before.

## Behaviour

**The real solar system (first user story; Diego flies it on the preview before the rest is built)**
- What lives where: [experience/concept-and-map.md](../experience/concept-and-map.md). The scale rules, clocks and positions: [design/world-3d.md](../design/world-3d.md) › Layout.
- The eight planets and Pluto on their real ellipses with their real moons, rings and tilts; planets start at today's positions; two clocks ([D-085](../decisions.md)).
- Earth: real continents, ice, deserts, clouds, city lights on the night side, today's time of day. Around it: the station (Experience), six satellites (Stack), the Moon.
- Missions: the newest project goes nearest home; scope sets the craft (S flyby, M and L orbiter; L on a gas giant, an orbiter with an entry probe) ([D-161](../decisions.md)).
- The main belt with the 4 experiment asteroids, the Kuiper belt, the 4 probes leaving the system, the comet (Now, a placeholder until feature 07), the black hole far beyond (a placeholder until feature 06).
- The flight starts beside Earth, outside every land range on every date, facing the sun ([D-097](../decisions.md)). Uranus, Neptune and Pluto, a dwarf planet ([D-162](../decisions.md)), are scenery: a short note when clicked, not in the autopilot.
- Budgets hold: under 100 draw calls and 150k triangles in view on every tier ([design/world-3d.md](../design/world-3d.md) › Budgets; the study is at the edge; paint grids bring it down, [D-094](../decisions.md)).

**Hover in the world (desktop)**
- The pointer turns into the **reticle** over a destination (the ship cursor hands over, feature 08) and locks onto it.
- The destination grows slightly, its orbit line lights up, and a **printed label** appears on a leader line (above or below, kept inside the screen).
- The middle of a ring belongs to the body inside it: Earth's disc is Contact, the satellites around it are Stack.
- Labels near Earth (station, satellites, Moon) show only once Earth is big enough on screen to tell them apart.
- Near the black hole the reticle stretches toward it.

**Phones:** the first tap on a destination shows its label; a second tap flies there and lands. A click on a laptop, an autopilot pick and Continue flight also fly there and land by themselves ([D-089](../decisions.md)).

**Proximity:** a destination is in range when the ship is close to it across the flight plane, relative to its own reach; the closest one in range gets the prompt "Press **E** to land" / **Land** button. Near Earth: inside the satellites' orbit is Contact, just outside it is Stack, beside the station is Experience, beside the Moon is its mission. After a take-off, the ship keeps pace with that destination and its prompt stays (D-083); at the station it rests beside Earth instead, while the station goes around ([D-098](../decisions.md)).

**Landing (2–3 s)** ([D-087](../decisions.md))
- The camera swoops into an orbit around the destination; the destination fills the left of the screen and slowly turns (F1). Small bodies such as the Moon are framed closer; Earth is framed from its sunlit side, turned aside when the Moon would be in front.
- The card opens on the right: **C1 iris** out of the destination on desktop; on phones the **C2 print-run bottom sheet**, with the destination above it.
- When the card opens, the URL and the page title become the destination's ([D-095](../decisions.md)). A live region announces "Landing at [name]" at the start; focus on the card's heading reads the rest.

**Cards (DOM)** — anatomy and variants in [design/components.md](../design/components.md)

| Destination | Card content |
|---|---|
| Sun (`/about`) | Mission patch header, full name, bio, links |
| Satellites around Earth (`/stack`) | Stack by star type (core / regular / occasional) and category; the plain page groups it the same way ([D-097](../decisions.md)) |
| Station (`/experience`) | Mission log: 5 role modules with patches, step through with tabs or arrows |
| Earth (`/contact`) | Kicker "Earth · home · contact"; email and social links; clicking email plays the "transmission" animation |
| Mission (`/projects/<slug>`) | Kicker "[Body] · [craft] mission"; title, tagline, date, role, scope, stack chips, screenshot or clip, summary, highlights, instruments, links, **Next mission →** ([D-050](../decisions.md), [D-086](../decisions.md)) |
| Asteroid (`/experiments/<slug>`) | Small card: title, summary, year, link |
| Probe (`/extras/<slug>`) | Kind, title, issuer, date, summary, link |
| `/now`, `/dev/null`, Planet 404 | Defined in features 07, 06, 11 |

Every card has: **Take off** (and Esc) as a button at the bottom, **Share** (copy the URL), and a link to the same content in plain view.

**The HUD while a card is open** ([D-097](../decisions.md)): Autopilot and Camera are disabled; Boost, the prompt and the hints are hidden; Observatory, Terminal and Plain view close the card first and then work as in flight. From feature 05 the card steps aside for the terminal and comes back ([D-104](../decisions.md)). From feature 13 on, Camera, Terminal and Plain view are in the menu, which opens above the card ([D-171](../decisions.md)), and Tab leads from the card into it ([D-180](../decisions.md)).

**Take off:** reverses the swoop and the card animation; returns to flight near the destination.

**URLs and history**
- Landing pushes the route; taking off goes back to `/system`. All rules: `specs/004-landing-and-cards/contracts/routes.md` ([D-095](../decisions.md)).
- Browser **Back/Forward**: take off from the current destination and fly to the previous one (short autopilot hop).
- Routes are the same as plain view (feature 01), so a URL works in both modes.

**Deep links**
- Opening a destination URL directly: the plain page shows first, readable at once, with no loading screen ([D-091](../decisions.md)). If the universe is available, skip the hero and play **S4 halftone print-in** (~1 s) when the scene is ready, already in orbit around that destination, card open. If the visitor has already scrolled or pressed something, or the scene isn't ready after 8 seconds, the page stays and offers "Enter the universe" ([D-096](../decisions.md)). For the rest of that visit the Observatory button reads "Start from the beginning" ("Start" on a phone) and goes to the hero.
- Without WebGL: the plain page (it's the same URL).
- Links followed in the home page's plain sections or on a plain page open the plain page; Back returns to the same spot ([D-092](../decisions.md)). "Enter the universe" on a destination's page arrives at that destination: the page stays readable while the button counts up, then S4 plays.
- `/projects`, `/experiments` and `/extras` keep forwarding to that section of the home page ([D-093](../decisions.md)).

**`/dev/null` until feature 06:** the autopilot opens its plain page with S3, without changing the remembered view choice; Back returns to the flight. Clicking the black hole only shows a short note ([D-090](../decisions.md)).

**Keyboard and focus**
- When the card opens, focus moves to its heading; Tab stays inside the card until Take off (Esc). Focus returns to the autopilot button or the canvas afterwards.

## Acceptance criteria

- [ ] The real system matches the study: real order and ellipses, today's positions, two clocks, Earth's real time of day, the Moon's phase; missions placed from content.
- [ ] Hover shows reticle, growth, orbit highlight and label on desktop; first tap/second tap works on phones.
- [ ] E / Land lands from within the proximity range, including the near-Earth rule; the autopilot also ends in a landing.
- [ ] Each destination type opens the right card with content from the content layer.
- [ ] The URL, title and announcement update on landing; Back/Forward move between destinations.
- [ ] A deep link lands directly with S4 and the card open, in under ~2.5 s after first paint on a laptop.
- [ ] Cards meet WCAG 2.2 AA: focus management, Esc closes, headings, contrast, 44 px targets on touch.
- [ ] Under 100 draw calls and 150k triangles in view on every tier; 60 fps laptop, 30+ fps phone.
- [ ] Reduced motion: swoop → cut, iris/print-run → 250 ms fade.

## Mobile

Bottom sheet (C2) with a drag handle; it covers ~70% of the screen, the destination stays visible above. Swipe down or Take off closes it. At 400 % zoom it covers the whole screen, without the handle ([D-099](../decisions.md)).

## Reduced motion

Camera cuts instead of swoops; cards fade in; no growth on hover, only the outline and label. Orbits keep moving very slowly, since they show position.

## Out of scope

The special content and visuals of /now (the comet's items, 07), /dev/null (06) and Planet 404 (11); the terminal's way of opening cards (05 reuses these cards); the real-time sky (09).

## Open questions

None. Clarify settled D-089 to D-093. Two defaults were kept: taking off changes the URL to `/system`, and the station has one URL (`/experience`), with the roles as tabs inside the card.
