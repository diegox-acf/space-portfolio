# Quickstart: Checking Feature 06

Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

```bash
pnpm install && pnpm build && pnpm start      # http://localhost:4173
pnpm lint && pnpm typecheck && pnpm test
pnpm check:size                               # limits unchanged
pnpm test:e2e tests/e2e/void-trip.spec.ts tests/e2e/void-feed.spec.ts tests/e2e/void-trap.spec.ts --workers=2
```

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | From Earth, F, `/dev/null` | Turn, 2 s warp, landing, card within 8 s; the address is `/dev/null` | US1.1, SC-001, SC-002 |
| 2 | The same, press Space in the warp | Card within 5 s | US1.2 |
| 3 | Click the far black hole; on a phone tap it twice | The same trip | US1.4 |
| 4 | Read the card and the plain page | The same projects, word for word | US1.3, SC-003 |
| 5 | Take off | Free flight beside the hole, `/system`; nothing pulls | US1.5, FR-007 |
| 6 | Pick a project from there; Back; Forward | It warps home and lands; lands at the hole again; the project again | US1.6, US1.8 |
| 7 | Open `/dev/null` as a shared link | Page first, then printed in with the card | US1.7 |
| 8 | Land there, return to the hero, Continue flight | Straight to the hole, no streaks | V9 |
| 9 | Fly by hand to the edge on the hole's side, E; fly away from the hole, E | There, and back beside Earth. Without E the ship is turned back | FR-005, FR-006 |
| 10 | Observatory, Back, Forward and a link during the warp | As V5 to V8 | V5 to V8 |
| 11 | Watch beside the hole for a minute | Words drift in, break up, never over the card; the list starts over | US2.1, FR-009, FR-010 |
| 12 | Feed a text | Empty field, noodle, message, gone within 4 s | US2.2, SC-005 |
| 13 | Spaces, 80 signs, emoji families, `<b>x</b>`, right-to-left text | Nothing; cut at 60; whole signs; as typed | US2.3, US2.4, US2.6 |
| 14 | Send four quickly; hold Enter | The fourth waits in the field; one text | US2.5, FR-013 |
| 15 | Type `e f c` and a backtick in the field, then Esc | Typed; then take-off | Edge cases |
| 16 | Phone: tap the field, type, send | Field and button above the keyboard; it closes; the effect shows above the sheet | US2.7, K1 |
| 17 | The plain page: feed; then with JavaScript off | The hole in the field; no field at all | US2.8, FR-014 |
| 18 | Read requests, storage, address and history while feeding everywhere | Nothing contains the text | SC-004 |
| 19 | Content without abandoned projects | "Nothing has fallen in yet." and the field | Edge cases |
| 20 | Take off, thrust at the hole | Prompt, then the pull and the warning; S2; beside Earth; the note | US3.1, 2, 4 |
| 21 | Steer away and boost while falling | It keeps falling, 3 to 5 s | US3.3, SC-007 |
| 22 | F and a place while falling, by mouse, keys and touch | The ship is out and goes there | US3.5 |
| 23 | Let go of the keys short of the hole | It stops; no pull | FR-017 edge |
| 24 | Back after S2 | Where it led before | US3.7, FR-019 |
| 25 | Open the terminal while falling, close it | The fall waits, then goes on | Edge cases |
| 26 | `echo "my bugs" > /dev/null` over the hero, a card and a page | Drawing, letters gone, the message; a key ends it | US4.1, US4.2 |
| 27 | `open /dev/null` from the hero, the flight, a card, a page | The trip; on the page its page | US4.3, US4.4 |
| 28 | Reduced motion on: 1, 11, 12, 17, 20, 26 | Fades of at most 250 ms, nothing else moves | FR-023, SC-010 |
| 29 | axe on the card and the page, both sizes, 200 % and 400 %, 320 px, forced colours | No violations | SC-009 |
| 30 | Lose the graphics context landed there | The plain page with its notice | FR-028 |
| 31 | Ten trips there and back | Geometries, textures and programs as after the first | SC-011 |
| 32 | Draw calls and triangles beside the hole, three texts being eaten | Under 100 and 150,000 | SC-008 |

**By hand (Diego):** a laptop and a phone: 1, 9, 11, 12, 16, 20, 22, 26, and the frame rate beside the hole (SC-012).
