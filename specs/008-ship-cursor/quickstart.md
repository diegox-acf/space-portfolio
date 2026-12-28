# Quickstart: Checking Feature 08

Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

```bash
pnpm install && pnpm build && pnpm start      # http://localhost:4173
pnpm lint && pnpm typecheck && pnpm test
pnpm check:size                               # the cursor: at most 8 KB
pnpm test:e2e tests/e2e/cursor.spec.ts tests/e2e/cursor-space.spec.ts tests/e2e/cursor-launch.spec.ts --workers=1
```

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Open `/about`, move the mouse | The rocket flies nose first, with flame and trail; stops: turns up-left | US1, FR-001, FR-003 |
| 2 | Compare nose and mouse at 50 points, at 100, 200 and 400 % | Within 1 px | SC-001 |
| 3 | Cross links, buttons, switches, tabs, and a disabled button | Docks on all but the last | SC-003 |
| 4 | Click a link, select text, right-click, use the wheel | As without the rocket; one stamp per click on a control | FR-005 |
| 5 | Cross a text field, a scrollbar, the project's video | The system pointer, and no rocket | FR-005 |
| 6 | Scroll with a still mouse; open a tab with a key | Docks or undocks within a moment | Edge cases |
| 7 | Leave the window, switch windows, touch a touchscreen | Nothing is left behind; back with the next movement | Edge cases |
| 8 | Open `/` | The system pointer until the loading screen has gone, then the rocket | FR-007 |
| 9 | Block the cursor's files | The system pointer, no error shown | FR-007 |
| 10 | Turn the switch off, reload, open another page | The system pointer at once and afterwards; no file fetched | FR-009, SC-004 |
| 11 | Block storage | The switch works for the visit | FR-011 |
| 12 | Forced colours, more contrast; reduced motion | System pointer; a still rocket that docks | FR-012, FR-020, SC-008 |
| 13 | Phone size, also in the universe | No switch, no Settings, no request for its files | FR-008, SC-006 |
| 14 | axe on the footer; Tab through a page | No violations; focus rings as before | SC-009, FR-021 |
| 15 | In the hero, circle the black hole | Turns to it and stretches, about twice as long at the centre | FR-013 |
| 16 | Fly; cross the sky, a planet, the bar and its gaps, the autopilot | Mark, reticle, rocket; one at a time, no flicker | FR-014, FR-015, SC-002 |
| 17 | Hold to steer | The mark stays, no stamp | Edge cases |
| 18 | Land and take off in each camera view | Changes once each way | FR-014 |
| 19 | Read the `/dev/null` card, move near the hole | Stretches beside the card, not over it | FR-013 |
| 20 | Open the terminal over a page, the hero, a flight and a card | The rocket above its glass; the text pointer over the command line | FR-016 |
| 21 | Open Settings by mouse and by keyboard; use both switches; Esc; the same by mouse with a card open | Contract › Settings; the footer agrees | FR-010 |
| 22 | The bar at 768, 1024 and 1280 px, with a wide font too | One row | FR-010 |
| 23 | Click Launch, in each camera view | One rocket from the pointer to the ship; no jump | FR-017, SC-007 |
| 24 | Time it with and without the rocket | The same length | FR-018 |
| 25 | Click Launch, then move the mouse | Nothing, then the mark | FR-006 |
| 26 | Hold back the solar system's files | The rocket waits with the stars, then the flash | FR-018 |
| 27 | Skip; press Back; break the 3D during the warp, and in flight | Contract › The launch | FR-018 |
| 28 | Launch by keyboard, by touch, switched off, reduced motion | As before this feature | FR-019 |
| 29 | Return to the hero; go to the black hole and back | Those warps as before, with the mark for the mouse; the rocket on arrival | FR-014, FR-019 |
| 30 | Ten seconds of movement, in the hero and in flight | No layouts from it; 60 fps | FR-022, SC-005 |
| 31 | `pnpm check:size`; read the first requests of a plain page | At most 8 KB, no 3D code, fetched after the paint; the universe's files at most 3 KB larger | FR-023, SC-006 |
| 32 | Look for colours and times in `src/cursor/` and `lead.ts` | All from the tokens | FR-024 |

**By hand (Diego):** a laptop with a mouse and with a trackpad: 1, 3, 8, 15, 16, 19, 20, 23 in all three views, and ten minutes of normal use (SC-010).
