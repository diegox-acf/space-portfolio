# Quickstart: Checking Feature 04

How to prove the feature works. Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

## Setup

As feature 03: Node 26, pnpm 12.

```bash
pnpm install
pnpm exec playwright install chromium
pnpm build && pnpm start      # http://localhost:4173
```

## Automated

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm check:content             # instruments, at most 8 projects
pnpm check:size                # hero < 1 MB, whole world < 4 MB, first loads unchanged
pnpm test:e2e tests/e2e/<file> --workers=1   # one spec at a time while building; CI runs everything
```

New specs: `real-system.spec.ts`, `landing.spec.ts`, `cards.spec.ts`, `arrive.spec.ts`, `pointing.spec.ts`. These grow: `flight-routes`, `autopilot`, `continue`, `failure`, `security`, `a11y`, `pages`. The shared test setup sets the date before the page loads (`TEST_DATE`, or a test's own `testDate`); specs that step time also install Playwright's clock at that date. Specs about plain pages remember plain view first, so the 3D doesn't start on them.

## Scenarios

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Set the date to 2026-12-23, launch, read the bodies' positions; repeat for 2010-06-15 and 2050-01-01 | Every planet within 2° of [research R2](./research.md); the Moon within 12° | US1, FR-003, SC-001 |
| 2 | Launch and look around; again with the date on 2027-02-20 and 2031-05-08, when Mars is close | The ship starts beside Earth facing the sun, nothing in range on any of them, a dashed ring pulses at the Moon's mission; order and places as in [world.md](./contracts/world.md) | US1, FR-001, FR-006, FR-010 |
| 3 | Set the time to 00:00 and 12:00 UTC | Earth's lit side matches; city lights only on the dark side | FR-003, FR-005 |
| 4 | Fly to each destination by autopilot (US1 build) | 2–3 s each; the prompt names it; Land opens its plain page with S3, as in feature 03 | US1 alone, FR-011 |
| 5 | Click Uranus and the black hole; pick /dev/null in the autopilot | A short note for the first two; the plain page with S3 for the third, and Back returns to the flight | FR-009, FR-026 |
| 6 | Land on every destination from the autopilot | At most three actions; the card opens within 3 s; its text matches the plain page as FR-023 defines | US2, SC-003, SC-004, FR-023 |
| 7 | On a card: Tab around, press Esc; land again and drag the sheet down on the phone | Focus starts on the heading and stays inside; both take off; focus returns to the flight area or the autopilot button | FR-021, FR-037 |
| 8 | Press E twice; press Esc during the swoop | One landing; the second is called off with no new history entry | Edge cases, routes 6 |
| 9 | On the Experience card use ←, →, Home, End; resize between laptop and phone sizes | The tabs follow; the role, the scroll place and the focus stay | FR-038, edge cases |
| 10 | Press Next mission from the newest project until it comes around | Newest to oldest, then the newest again; address and title follow. Steering away on the way leaves the ship free at `/system` | FR-025, routes 7 and 12 |
| 11 | Press Share; block copying and press it again | "Link copied"; then the address selected in a field | FR-024 |
| 12 | Land at A, take off, press Back | The hero, not A | FR-030, routes 4 |
| 13 | Land at A, Next mission to B, press Back, then Forward | Take off, fly and land at A, then at B, each with its address and title | US3, FR-031, routes 8 |
| 14 | Visit three destinations; press Back three times quickly | Ends at the last place asked for, with at most one flight | FR-031, routes 11 |
| 15 | Open a project's address in a new tab | Its text first; then the dots, the card open; never the hero, the warp or a loading screen; "Start from the beginning" leads to the hero | US3, FR-032, routes 21 |
| 16 | Open it again and scroll while it loads; again, with the files held back for 9 s | The page stays both times and offers "Enter the universe" | FR-032, "the page wins" |
| 17 | Open it with plain view remembered, without WebGL2, and with data saver on | The plain page; no 3D file requested | FR-035 |
| 18 | On a project's plain page, press "Enter the universe" | The button counts up, then S4 at that project. Opened from the hero's sections instead (19), S4 plays without the count | FR-034, routes 25 |
| 19 | On the home page scroll to the projects, open one, press Back | The plain page, then the same spot in the list | FR-034, routes 28 |
| 20 | Laptop: point at each kind of destination, at the black hole, and at two in line | Reticle, label inside the screen, lit orbit; the one nearest for its size wins; the reticle stretches near the hole | US4, FR-012, FR-013, FR-016 |
| 21 | Phone: tap a destination, tap elsewhere, tap it twice | Label; cleared; flies there and lands | US4, FR-015 |
| 22 | Reduced motion on: repeat 6, 10, 15; turn it on with a card open | Cuts and fades of at most 250 ms; still camera; applies at once | FR-036, SC-011 |
| 23 | Ten landings and take-offs in a row | Geometries and textures equal the count after the first | SC-009 |
| 24 | Read draw calls and triangles at the start, at Earth and at the satellites, on each tier | Under 100 and 150k | SC-007 |
| 25 | Lose the graphics context while landed, and while a shared link loads | The page for that address with the notice; "try again" returns there | FR-040 and edge cases |
| 26 | axe on every kind of card at both sizes, at 200 % zoom and in forced colours | No violations | SC-010 |
| 27 | Add a ninth project and a leftover `moons` field; run the content check | Both fail with a clear line | FR-027, commands |

## By hand, on real devices

| Check | Where |
|---|---|
| **After US1:** Diego flies the real system on the preview and approves it before landing is built (SC-012) | Laptop and phone |
| The landings, the cards, S4 and the hover match the studies | Laptop and phone |
| Frame rate: 60 fps on the laptop, 30+ fps on the phone, at the start, at Earth and during S4 | Laptop and Android phone |
| A shared link shows its card within 2.5 s of the text (SC-005) | Laptop |
| A screen reader can open, read and close a card, and use the role tabs | Laptop |
