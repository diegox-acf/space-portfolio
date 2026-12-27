# Quickstart: Checking Feature 07

Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

```bash
pnpm install && pnpm build && pnpm start      # http://localhost:4173
pnpm lint && pnpm typecheck && pnpm test
pnpm check:content && pnpm check:size         # limits unchanged
pnpm test:e2e tests/e2e/now-comet.spec.ts tests/e2e/real-system.spec.ts --workers=1
```

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Watch the name come back in the hero | Exactly as before this feature | R1 |
| 2 | Autopilot, Now | The same rock and trail; lands ahead of it | US1.1, FR-001 |
| 3 | Look at the free part of the screen, laptop and phone | The whole comet, nothing over it, also inside the belt | US1.3, SC-003 |
| 4 | Stay for 13 minutes (every visit starts 11.6 minutes before the turn; by hand) | The trail grows; it turns around the sun and leaves trail first; still whole | US1.2, US1.4 |
| 5 | Turn a tablet or a phone on its side while landed | Whole again, without a jump | FR-009 |
| 6 | Fly once around it, and straight behind and ahead of it | No swing, no flicker; rings from behind | FR-004, SC-002 |
| 7 | Watch for half a minute | Slow tumble, tips, about three bulges | US1.5 |
| 8 | Reduced motion, two pictures 5 s apart; switch it while landed | The same; stops at once | US1.6, SC-006 |
| 9 | Read its name from the high camera, over the trail | Every letter has its dark edge | US1.7 |
| 10 | Compare the card, the page and `cat /now` | The same items and date; first line with the date | US2, SC-004 |
| 11 | Content with no items | The card and the page say so; home and terminal leave it out | FR-013 |
| 12 | Open `[Project 1]` as card, page and in the terminal | The stamp, "From /now 2025-06" | US3.2, FR-015 |
| 13 | Open another project | No stamp | US3.3 |
| 14 | Look for `[Shipped 1]` on the card, page, home and terminal | Nowhere | US3.1 |
| 15 | Set `sp:now` to `["now-4"]`, launch | After 2 quiet seconds, one message for 8 s; announced once; the key is gone | US3.4, FR-023 |
| 16 | Fly again, reload, launch | No message | US3.5, SC-009 |
| 17 | The same start, but open the menu, land or open the terminal first | It waits | Edge cases |
| 18 | The same start, but open `[Project 1]` first | No message | FR-024 |
| 19 | Read `/now` on the card, the page and in the terminal; read storage and requests | Three slugs in `sp:now`; nothing sent | FR-019 |
| 20 | Block storage; put rubbish in `sp:now` | No message, no error | US3.6 |
| 21 | axe on the card, both pages and the message; 200 % and 400 %; 320 px; forced colours | No violations; the stamp covers nothing | FR-018, SC-008 |
| 22 | Ten landings on the comet | Geometries, textures and programs as after the first | FR-020 |
| 23 | Draw calls and triangles on every tier | Under 100 and 150,000; the comet under 2,000 | SC-007 |

**By hand (Diego):** a laptop and a phone: 1 to 4, 6, 9, 12, 15, and the frame rate at the comet (SC-007, SC-010).
