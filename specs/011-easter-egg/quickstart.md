# Quickstart: Planet 404

Prerequisites: `pnpm install`, `pnpm build`, `pnpm start` (port 4173). Rules are in [contracts/](./contracts/): W = way-through, P = planet, N = not-found.

## Automatic

| Command | Proves |
|---|---|
| `pnpm test heliopause` | W1 to W5 at 30, 60 and 120 frames a second, and SC-001: 36 directions, with and without boost |
| `pnpm test found-404 planet-404 world system-budget` | The store, the drawing, no trace in any list before it is found, 80 objects and 140k triangles inside and outside |
| `pnpm test terminal` | Every row of [terminal.md](./contracts/terminal.md), and the card's text against the card |
| `pnpm exec playwright test tests/e2e/planet-404.spec.ts --workers=1` | Scenarios marked A for the flight, at both sizes, with axe |
| `pnpm exec playwright test tests/e2e/not-found.spec.ts --workers=1` | Scenarios marked A for wrong addresses, with axe, also at 400 % zoom |
| `pnpm check:content`, `pnpm check:size` | V14; FR-025 |

## By hand

| # | Do | Expect | |
|---|---|---|---|
| 1 | Fly to the edge anywhere but at the lamp | Turned back as before | A |
| 2 | Fly past the Kuiper belt on the lamp's side, all three cameras | The lamp shows, 4 · 0 · 4 | hand |
| 3 | Fly straight at it for 3 s; again, and turn away after 2 | Through; nothing | A |
| 4 | A phone: hold a finger on it | Through | A, hand |
| 5 | Open the terminal while the dots fill, close it | With thrust again within a second the count goes on where it was; later it starts again | A |
| 6 | Fly past the planet; then back inward | Turned back softly; nothing holds the ship | A |
| 7 | Land, read the card, download both files, take off | [planet.md](./contracts/planet.md); address `/system` throughout | A |
| 8 | Look at the corner in flight, in `/sky`, on a plain page; reload | New, new, mission patch; the same | A |
| 9 | Search the autopilot, map, sitemap, `help`, Tab and `ls` before and after | SC-003 | A |
| 10 | Block storage, find it | Found for the visit, no error | A |
| 11 | Open `/nope` and `/projects/nope`, without scripting too | Status 404, the poster, two links | A |
| 12 | The same where the universe runs | Page, then the scene with the box; no prompt at the planet | A |
| 13 | Autopilot home; Esc; steering back by hand | Beside Earth or inside, address `/system` | A |
| 14 | **After 13, land somewhere, take off, press Back** | The document never reloads (research R8) | A |
| 15 | Follow a wrong link from a page of the site | The page stays plain | A |
| 16 | `ls -a`, `cat`, `open`, `cd`, `whoami --really` over the hero, in flight and on a plain page | [terminal.md](./contracts/terminal.md) | A |
| 17 | Reduced motion on: 2, 3 and 12 | Lit lamp in a ring; a fade; a fade | A, hand |
| 18 | Earth to the open card, knowing the way, by keyboard and by finger | Under 60 s (SC-002) | hand |
| 19 | Diego looks for it with only the probe's hint | Found, laptop and phone (SC-008) | Diego |
