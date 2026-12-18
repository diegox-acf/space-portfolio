# Quickstart: Checking Feature 01

How to prove the feature works. Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

## Setup

Needs Node 26 and pnpm 12.

```bash
pnpm install
pnpm exec playwright install chromium
pnpm build && pnpm start
```

## Automated

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm check:size
pnpm test:e2e tests/e2e/<file>   # only what the change touches; CI runs everything
```

## Scenarios

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Open every page in [routes.md](./contracts/routes.md) at 320 px, phone and laptop size, with scripting off | All content and links there, no sideways scrolling | US1, SC-004 |
| 2 | Open `/projects` with scripting off, then `/nope` | Home page at Projects; "404 · lost in space" with status 404 | US1 |
| 3 | Go through the home page and a project with Tab only | Skip link first, ring visible on the navy page, on cream cards **and** on the dark /dev/null card, logical order | US2, SC-006 |
| 4 | Choose "Always reduce", reload, open another page | Still on; hover changes colour, nothing moves | US2 |
| 5 | Read a page with NVDA | One main heading, clear names, the switch is announced | US2 |
| 6 | Change a project title, rebuild | New title on its page, home, map, page title and link preview | US3, SC-008 |
| 7 | Add a project; then empty `extras.ts` | New page everywhere; the Extras section disappears and the build passes | US3 |
| 8 | Add a wrong date, then a made-up phone number | The build stops and names the entry and field; the number is not printed | US3, SC-009 |
| 9 | Push a branch with a failing test and open a pull request | Preview address exists; merging is blocked | US4, SC-011 |
| 10 | Load every page type on the deploy with the console open; check the headers with `curl -I` | Headers match [headers.md](./contracts/headers.md); no errors or warnings | US4 |
| 11 | On the deploy, open `/about/`, `/dev/null` and `/dev/null/` | The right page each time | Edge case |
| 12 | Paste a link to each page type in a preview debugger | Title, description and patch | US5, SC-010 |
| 13 | Set `launched` to true locally (don't commit), build, run Lighthouse on a mobile profile for each page type | ≥ 95 / 100 / ≥ 95 / 100; LCP under 2.0 s, CLS under 0.05 | SC-001, SC-002, SC-007 |

Scenarios 3, 4 and 10 are also checked by hand on a real phone, through the preview address.
