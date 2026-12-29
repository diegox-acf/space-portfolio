# Quickstart: Checking Feature 09

Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

```bash
pnpm install && pnpm build && pnpm start      # http://localhost:4173
pnpm lint && pnpm typecheck && pnpm test
pnpm check:size                               # the sky: at most 120 KB, its stars 60 KB
pnpm test:e2e tests/e2e/sky.spec.ts --workers=1       # also sky-look, sky-routes, sky-words
```

Browser tests set the clock (`page.clock`), the time zone and, for US5, a made-up position. Never the full run here ([D-122](../../docs/decisions.md)).

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Unit tests: 3 places × 3 times, 20 stars, Moon, planets, against astronomy-engine | Within 1°, lit part within 2 points | SC-001 |
| 2 | Unit tests: every zone, every hour of four days | At least five whole figures | SC-003 |
| 3 | Open `/`, don't touch the sign | No file of the sky; pictures as before apart from the sign | US1, SC-006, SC-009 |
| 4 | Point at the sign, then at the observatory; focus the sign | Light, breath, files; settles afterwards | FR-002 |
| 5 | Press the sign | The turn; address `/sky`; focus on the sky | FR-003, K1 |
| 6 | Look for ten stars at their pixels | There, within 1° | SC-002 |
| 7 | Madrid by night, La Paz by day, Sydney | Now; 22:00 with its caption; facing north, Moon the right way round | FR-011, FR-014 |
| 8 | Move the clock on by an hour | The sky has moved, no jump | US1 |
| 9 | "Diegox", Esc, the observatory, Back | The turn back; focus on the sign | FR-003, K3, K4 |
| 10 | Esc in the middle of the turn; press twice; Launch while loading | Contract › The turn | Edge cases |
| 11 | Hold back or break the sky's files | "Loading the sky"; then the page with its message, and Launch works | K14 |
| 12 | In and back ten times | No more memory than after the first; the loop runs | SC-008 |
| 13 | Open `/sky` with 3D, plain, without scripting, and scroll while it loads | K6, K7, the explanation, the page wins | US2 |
| 14 | Plain view and "Enter the universe" on `/sky`; the map page; `sitemap.xml` | K8, K9, both list it | US2 |
| 15 | Drag, swipe, buttons and keys: once round, and to the top | Ends where it began; stops softly; announced | US3, SC-005 |
| 16 | Turn, wait, rest the mouse on a figure; switch Constellations off | Names come and go | FR-019 |
| 17 | Skills on, at laptop and phone size, all the way round | Every tool once; no label covers another | US4, SC-011 |
| 18 | "use my location": allow, refuse, ignore, block | Contract › "use my location" | US5 |
| 19 | During 18, record requests, storage and addresses | No coordinate anywhere | SC-004 |
| 20 | Back to `/sky` from the flight, reached by `open /about` in the sky; `date`, `cat sky`, `open sky` over the hero, flight, a card, a page and the sky | Contract › The terminal, K16 to K20 | US6 |
| 21 | "Tonight's sky" in the autopilot | The return ends in the sky | K11 |
| 22 | Reduced motion: in, back, look, wait ten seconds | Fades; at once; two equal pictures | SC-010 |
| 23 | axe on the landing page, the sky and the page; 400 % zoom; Tab through | No violations; everything reachable | SC-012 |
| 24 | Time zone hidden, an old name, the longest name | Greenwich, the new name, fits | Edge cases |
| 25 | A narrow and a wide window, turn the phone in the sky | Same direction | Edge cases |

**By hand:** the frame rate on a laptop and on a phone (SC-007), and Diego's comparison with the real sky or a planetarium program (SC-013).
