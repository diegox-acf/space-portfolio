# Contract: Commands and Build Checks

## Commands

| Command | Does |
|---|---|
| `pnpm dev` | Local development server |
| `pnpm build` | Content check → `next build` → finalize the export (file names, CSP) |
| `pnpm start` | Serves `out/` with the headers and address rules from `vercel.json` |
| `pnpm tokens` | Regenerates the token CSS and TypeScript files |
| `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | Code quality |
| `pnpm test` | Unit and component tests |
| `pnpm test:e2e` | Playwright against `out/`; `BASE_URL=…` points it at a deploy |
| `pnpm check:content`, `pnpm check:size` | One check on its own |

## Content check output

Each problem is one line: file, entry, field, what is wrong. The command lists every problem before it stops, not only the first one.

```text
Content: 2 problems
  projects.ts › project-2 › date: expected YYYY-MM
  roles.ts › role-1 › summary: looks like a phone number (D-038)
```

A message may name the wrong value (`"Cobol" is not in stack.ts`), but a phone number is never printed, because CI logs are public: anything printed that looks like one is shown as `[hidden: looks like a phone number]`.

```text
Content: OK · 41 placeholders
  profile.ts › tagline: [Software developer · builds systems from cloud to pixels]
  …
```

| Result | Exit code |
|---|---|
| Valid, with or without placeholders | 0 |
| Any problem | 1; the build stops |

## Size check output

One line per page type with its Brotli script size. Exit code 1 if any page is over 150 KB. Later features added lines with their own limits: the hero, the whole world, the terminal (60 KB), the ship cursor (8 KB, feature 008), tonight's sky (120 KB, of which 60 KB for the star list, feature 009) and sound (10 KB, feature 010); the last four may be in no page's first load, and the sky and sound not in the hero either.

## CI

One workflow, on pull requests and on pushes to `main`, in this order: install with the frozen lockfile, audit, lint and format, type check, unit and component tests, build, size check, Playwright with axe. Playwright runs beside the other steps, on ten machines with a tenth of the tests each. One failing step fails the run: the last job, `check`, then fails, and the branch rule blocks the merge.
