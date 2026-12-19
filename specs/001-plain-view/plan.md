# Implementation Plan: Plain View + Foundation

**Branch**: `001-plain-view` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md) (approved 2026-12-17)

**Status**: Approved by Diego, 2026-12-17

## Summary

Build the whole portfolio as fast static pages with no 3D, plus the base that every later feature uses: design tokens, checked content, shared visual pieces, tests, CI and deploys.

The site is a Next.js static export. Pages are server components that read typed content. The only code of ours that runs in the browser is the reduced-motion switch and a short script in the head. A step after the build adds a strict security policy to every page.

**The three open choices**

| Choice | Decision | Details |
|---|---|---|
| Content format | TypeScript objects with Markdown strings, checked by zod before the build | [R3](./research.md) |
| Styling | Tailwind CSS v4 with its default theme removed, so only our tokens exist | [R4](./research.md) |
| Security headers without a server | Headers from `vercel.json`, plus a policy with script hashes written into each page after the build | [R1](./research.md) |

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), Node 26

**Primary Dependencies**: Next.js 16.5.3, React 19.3.1, Tailwind CSS 4.3.5, react-markdown 10.1 (server only). Dev only: zod 4, Vitest 5, Testing Library, jsdom, Playwright, @axe-core/playwright, ESLint 9, Prettier

**Storage**: none. One `localStorage` key, `sp:motion`

**Testing**: Vitest + Testing Library; Playwright (Chromium, laptop and phone) with axe against the exported site

**Target Platform**: current Chrome, Edge, Firefox and Safari, from 320 px wide; hosted as static files on Vercel

**Project Type**: static website

**Performance Goals**: LCP under 2.0 s on a mid-range phone, CLS under 0.05, INP under 200 ms

**Constraints**: no server code; under 150 KB of Brotli scripts per page (117.1 KB measured for the base, under 5 KB expected for ours); no requests to other domains; every page works without scripting

**Scale/Scope**: about 23 pages, 3 forwards, 11 content types

## Constitution Check

*Checked before research and again after design. Result: passes, with no exceptions.*

| Principle | How this plan meets it |
|---|---|
| I. Content first | Every page is static HTML, tested with scripting off, by keyboard and with axe |
| II. Print physics | Only B4 buttons, ink-draw links and the focus ring. Open design choices go to a rendered comparison first |
| III. One palette, one source | Tokens generate the CSS and the TypeScript. Tailwind's own theme is removed, and lint blocks raw values |
| IV. Code-first 3D | Not used in this feature |
| V. Budgets are features | Cost measured in [R11](./research.md); CI fails over 150 KB |
| VI. Motion is optional | The `calm:` variant and the switch ship with the first hover effect |
| VII. Every metaphor earns its place | No decoration beyond the patch, spark and grain in the docs |
| VIII. Privacy | No cookies or outside requests. The policy blocks other domains. The content check blocks phone numbers and never prints them |
| IX. Tests are required | Test-first for the content check, token generator, export step, contrast and motion setting |
| X. Phones | One column from 320 px. The only difference is the shorter header, explained in FR-012. Tests also run at phone size |

Technical constraints: static export, pnpm only and English only all hold. react-markdown is new, so it needs a decision entry (see "Docs to update").

## Project Structure

### Documentation (this feature)

```text
specs/001-plain-view/
├── spec.md              what we build
├── plan.md              this file
├── research.md          decisions, with what was tested
├── data-model.md        content rules, placeholders, order, tokens
├── contracts/
│   ├── routes.md        every address and what it returns
│   ├── headers.md       security headers and the page policy
│   └── commands.md      pnpm commands, check messages, CI steps
├── quickstart.md        how to prove it works
└── tasks.md             next step, /speckit-tasks
```

### Source Code (repository root)

```text
app/                     one folder per route, root layout, not-found,
│                        sitemap, robots, og.png, favicon.svg
content/                 typed content, schemas, site settings
tokens/                  palette.json, motion.json, layout.json
└── generated/           CSS and TypeScript made by `pnpm tokens` (committed)
src/
├── ui/                  shared pieces: patch, spark, grain, button, link, card, chip
├── plain/               plain view only: header, footer, home sections, motion switch
└── lib/                 page metadata, JSON-LD, dates
scripts/                 tokens, check-content, finalize-export, check-size, serve-out
tests/
├── unit/  ├── component/  └── e2e/
public/                  grain.svg
.github/workflows/ci.yml
vercel.json
```

**Structure Decision**: the layout proposed in [architecture.md](../../docs/engineering/architecture.md), plus `src/plain/`, `src/lib/` and `scripts/`. Folders for later features (`universe`, `terminal`, `cursor`, `sky`, `audio`, `state`) are created by those features. `src/ui/` holds only what both plain view and the universe use.

## How it works

**Build**: `pnpm build` runs three steps, and each one can stop it.

```text
check content  →  next build  →  finalize export
 zod, links,       static HTML     fix file names,
 phone numbers,    in out/         remove empty routes,
 placeholders                      add the policy to each page
```

**Pages**: server components read from `content/index.ts`. Each content type has one card component with a short form (home page) and a full form (its own page), so the universe can reuse the full form in feature 04.

**Links**: all internal links go through one component built on `next/link`, which later keeps the 3D canvas alive between pages.

## Build order

`/speckit-tasks` turns this into steps.

1. **Design (done):** the layout of drafts screen 10, the UI kit's components (D-051) and the site mock's night look (D-052). Diego reviews the real pages on the preview after US1 (FR-011).
2. **Scaffold**, tokens, lint rules, CI and the first deploy, so every later step has a preview address.
3. **Content layer** with its checks, test-first, filled with placeholders.
4. **Shared pieces** and the layout, then the pages (US1).
5. **Accessibility and motion** (US2), then content edge cases (US3).
6. **Security policy** and publishing checks (US4). This is the feature's hard task.
7. **Sharing and search** (US5), then the final reviews.

## Needed from Diego

| When | What |
|---|---|
| Step 2 | Connect the repository to Vercel. Make sure previews open without a login, and turn off the Vercel toolbar (it loads from another domain, so the policy blocks it) |
| Step 2 | Turn on the branch rule for `main` that requires the CI check |
| Step 3 | Confirm the tier of each of the 17 technologies. The home page shows only the core ones |
| Step 4 | Review the built pages on the preview after US1 (D-052) |

## Docs updated after approval

Done on 2026-12-17, before `/speckit-tasks`.

| Doc | Change |
|---|---|
| `decisions.md` | **D-044** stack confirmed for feature 01, with react-markdown added, ESLint 9, and our own size check instead of size-limit. **D-045** how the security policy works on a static export. **D-046** focus ring on an ink band |
| `engineering/stack.md` | Move the confirmed rows to "Decided"; add react-markdown |
| `engineering/quality.md` | Security: part of the policy is in each page, not in the header |
| `engineering/architecture.md` | Final folder structure, `layout.json`, the finalize step |
| `engineering/deployment.md` | Vercel settings, Node 26, the audit step in the CI list |
| `design/motion.md` | Focus ring: dashed sun on a solid ink band |
| `experience/content-model.md` | Chosen format; placeholders for dates and links |
| `features/01-plain-view.md` | Close the open questions |
| `decisions.md`, `design/`, `experience/content-model.md`, `features/01-plain-view.md`, `later.md` | **D-047 to D-054**, added after the tasks (2026-12-18): the 15 P1 colours, text sizes and component tokens (D-051); the navy page, with the design gate closed (D-052); the hero order, `scopeNote` and `media` (D-050); the media rules, Next project, touch areas and the motion switch (D-054) |

## Risks

| Risk | What we do |
|---|---|
| A Next.js update changes its inline scripts | Hashes are computed on every build, and a browser test fails on any violation |
| Vercel uses an older pnpm than the pinned one | Checked on the first deploy; the fallback is an explicit install command |
| Next.js grows and uses up the script budget | CI shows the size on every pull request |
| The grain overlay makes scrolling slow on phones | Small repeated SVG tile; checked on a real phone, and moved into the backgrounds if needed |

## Complexity Tracking

No exceptions to the constitution.
