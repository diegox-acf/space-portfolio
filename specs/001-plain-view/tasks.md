---
description: "Task list for feature 001, plain view + foundation"
---

# Tasks: Plain View + Foundation

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX). Logic is written test-first: write the test, see it fail, then write the code. Run only the tests a task touches. Ask Diego before a full Playwright run; CI runs everything.

**Rules for every task**: pnpm only (`pnpm add`, `pnpm exec`, `pnpm dlx`). `docs/` is the source of truth. Colours, sizes and timings come only from the tokens. No `style` attributes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel with the other [P] tasks next to it (different files, no unfinished dependency)
- **[Story]**: the user story from spec.md (US1–US5)
- **⛔ Gate**: needs Diego; the tasks that depend on it wait

---

## Phase 1: Setup

**Purpose**: the design base (settled, D-052), the empty app, and a first preview address.

- [x] T001 [P] Build the comparison page `docs/explorations/plain-view-study.html` (done: Diego picked A, D-047; the page was then removed, D-048): 2 or 3 options for the home page (short forms from FR-032), a project page, and the header (laptop: Projects, Experience, About, Contact, Map; phone: Map only, D-042). Show the focus ring on an ink band (D-046) on navy and on cream. Each option at 320 px, a 390 px phone and 1280 px. Self-contained (no CDN), P1 values from `docs/design/art-direction.md`. Add a row to `docs/explorations/README.md`
- [x] T002 Design settled without a separate round (D-052): the layout of screen 10 of `docs/explorations/space-design-drafts.html`, the components of `docs/explorations/ui-kit.html` (D-051) and the night look of `docs/explorations/site-mock.html`, written into "Component tokens" and "Plain view layout" in `docs/design/components.md` and the text sizes in `docs/design/art-direction.md`. The plain view design round is in `docs/later.md`
- [ ] T003 [P] Scaffold the app at the repo root. In `package.json`: `packageManager: pnpm@12.29.0`, `engines.node: 26.x`, and the scripts from `specs/001-plain-view/contracts/commands.md`. Add the dependencies from plan.md with `pnpm add` (next 16.5.x, react and react-dom 19.3.x, react-markdown 10.x, tailwindcss and @tailwindcss/postcss 4.x) and `pnpm add -D` (typescript 6.0.x, zod 4, vitest 5, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, jsdom, @playwright/test, @axe-core/playwright, eslint 9, eslint-config-next, prettier, @types/react, @types/node). Also create `tsconfig.json` (strict, `noUncheckedIndexedAccess`, `allowImportingTsExtensions`, `erasableSyntaxOnly`), `next.config.ts` (`output: 'export'`, `images.unoptimized`, `trailingSlash: false`), `postcss.config.mjs` and the folders from plan.md
- [ ] T004 [P] Add Prettier in `.prettierrc.json` and `.prettierignore` (ignore `out/`, `.next/`, `tokens/generated/`, `docs/explorations/`)
- [ ] T005 [P] Configure ESLint in `eslint.config.mjs`: the Next.js core-web-vitals and TypeScript configs, plus these rules:
  - `react/forbid-dom-props` for `style`, except `app/og.png/route.tsx`.
  - `no-restricted-syntax` against hex colours, Tailwind square-bracket values (`-[…]`), and raw `ms` or `cubic-bezier` strings outside `tokens/`.
  - Ignore `tokens/generated/`, `out/` and `.next/`.
- [ ] T006 [P] Configure Vitest in `vitest.config.ts`: node environment for `tests/unit/`, jsdom for `tests/component/`. Add `tests/setup.ts` with jest-dom matchers
- [ ] T007 [P] Configure Playwright in `playwright.config.ts`:
  - Project `laptop`: Desktop Chrome, 1280 × 800.
  - Project `phone`: Pixel 7, with touch.
  - `webServer` runs `pnpm start`; `baseURL` comes from `BASE_URL` when it is set.
- [ ] T008 [P] Create `vercel.json` with `framework: null`, `buildCommand: "pnpm build"`, `outputDirectory: "out"`, `cleanUrls: true`, `trailingSlash: false`, and immutable caching for `/_next/static/(.*)` (research R9). The security headers come in US4
- [ ] T009 [P] Create the first CI workflow `.github/workflows/ci.yml` on pull requests and pushes to `main`: Node 26, pnpm with the frozen lockfile, then `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Pin actions by commit SHA
- [ ] T010 ⛔ Gate: Diego connects the repo to Vercel, makes previews open without a login, and turns off the Vercel toolbar (`docs/engineering/deployment.md`). Push `001-plain-view` and check that the preview address opens

---

## Phase 2: Foundational

**Purpose**: tokens, content, the export pipeline and the root layout. Every story needs them.

**⚠️ No story work starts before this phase is done.**

- [ ] T011 [P] Write failing unit tests in `tests/unit/tokens.test.ts`:
  - The generator produces CSS variables, a Tailwind `@theme` that starts with `--*: initial`, the `calm` variant (research R6) and TypeScript constants.
  - The committed files in `tokens/generated/` are up to date.
  - Every pair in the `palette.json` pair list meets its minimum contrast (FR-015).
  - CSS files in `app/` and `src/` contain no hex colours and no raw `px` or `ms` values outside `var()` (FR-010).
- [ ] T012 [P] Create `tokens/palette.json` with the 15 P1 colours (D-051) and the allowed text pairs, limiting `teal` on `horizon` and `red` on `sky` to large text (research R12). Create `tokens/motion.json` from `docs/design/motion.md`, and `tokens/layout.json` from the T002 approval: the component tokens in `docs/design/components.md` and the text sizes in `docs/design/art-direction.md` (D-051), plus the values in "Plain view layout" (D-052) (data-model.md › Tokens)
- [ ] T013 Write the generator `scripts/tokens.ts` (`pnpm tokens`). It writes `tokens/generated/tokens.css` and `tokens/generated/tokens.ts`, so that T011 passes
- [ ] T014 Write `app/globals.css`: import Tailwind and the generated tokens; the navy `sky` page with grain and cream cards (D-052), system font stacks, the focus ring on an ink band for `:focus-visible` (D-046), the base link style, and transitions limited to colour under `calm:`. No raw values
- [ ] T015 [P] Write failing unit tests in `tests/unit/content-schema.test.ts` for data-model.md › Rules V1, V2, V3, V5, V6 and V7, and for data-model.md › Placeholders:
  - `Project.date` accepts `2025-06` and `[2025-06]`.
  - `Profile.careerStartYear` accepts `[YEAR]`.
  - `Link.href` accepts `[GitHub URL]`.
  - A Markdown link `[text](address)` is not a placeholder.
- [ ] T016 Write the zod schemas for all 11 content types in `content/schema.ts`, with fields from `docs/experience/content-model.md`, the rules in data-model.md › Rules V1–V3 and V5–V7, the forms in data-model.md › Placeholders, the inferred types, and an `isPlaceholder()` helper. T015 must pass
- [ ] T017 [P] Create `content/site.ts` with the site address (a local address until T080) and `launched: false` (FR-025)
- [ ] T018 Write the placeholder content: `content/profile.ts`, `projects.ts` (6), `experiments.ts` (4), `roles.ts` (5), `extras.ts` (4), `stack.ts` (the 17 seed items; Go is `occasional`), `now.ts` (3), `dev-null.ts` (3), `colophon.ts`, `void-feed.ts` and `off-cv.ts`. Only the full name, the nickname, the technology names and the number of roles are real (FR-022)
- [ ] T019 ⛔ Gate (not blocking): Diego confirms the tier of each technology in `content/stack.ts`. Needed before T086
- [ ] T020 [P] Write failing unit tests in `tests/unit/content-index.test.ts` for data-model.md › Order:
  - `Project.date`, `Extra.date`, `Experiment.year` and `Role.start`: newest first, equal dates by title.
  - Bracketed months sort by the value inside.
  - The stack is ordered by category, then tier, then name.
  - `NowItem.graduatedTo` hides the item.
- [ ] T021 Write `content/index.ts`: sorted lists and lookups by slug. Schema types are imported with `import type`, so no zod code runs. T020 must pass
- [ ] T022 [P] Write failing unit tests in `tests/unit/format.test.ts`: month formatting (`2025-06`, `[2025-06]`, `present`) and page titles from `specs/001-plain-view/contracts/routes.md` ("About · Diegox"; the home page title)
- [ ] T023 Write `src/lib/dates.ts` and `src/lib/metadata.ts` (only `pageTitle()` for now), so that T022 passes
- [ ] T024 [P] Write failing unit tests in `tests/unit/finalize-export.test.ts`, on a fixture folder in `tests/fixtures/export/`: Windows prefetch files are renamed (research R8), and the `_none` and `_not-found` output is deleted
- [ ] T025 Write `scripts/finalize-export.ts` (rename, delete `_none` routes and `_not-found`) and run it in `pnpm build` after `next build`. The CSP comes in T068. T024 must pass
- [ ] T026 [P] Write `scripts/serve-out.ts` (`pnpm start`): serve `out/` the way Vercel does, with clean URLs, a 308 redirect for a trailing slash, `404.html` with status 404, and the headers read from `vercel.json`. No new dependency
- [ ] T027 Write the root layout `app/layout.tsx`:
  - `<html lang="en" suppressHydrationWarning>`.
  - An inline boot script that applies `sp:motion` as `data-motion` and sets `data-js` before the first paint (data-model.md › Reduced-motion choice), and ignores blocked storage.
  - A skip link to `#main`, the grain overlay, and slots for the header and footer.

**Checkpoint**: `pnpm build && pnpm start` serves an empty styled page; the tokens, content and finalize tests pass.

---

## Phase 3: User Story 1 - Read everything about Diego (Priority: P1) 🎯 MVP

**Goal**: every page in the page list, with all its content, on a phone and a laptop, with scripting on or off.

**Independent Test**: open every address in `contracts/routes.md` at 320 px, phone and laptop size, with scripting off, and see its content (quickstart 1–2).

### Tests for User Story 1 ⚠️

- [ ] T028 [P] [US1] Write failing unit tests in `tests/unit/site-map.test.ts`: the list of pages from content contains every page in `contracts/routes.md`, except the 404 page and the forwards (FR-005)
- [ ] T029 [P] [US1] Write failing component tests in `tests/component/cards.test.tsx`:
  - The short form of each card shows the fields from FR-032; the full form shows everything.
  - A missing optional part leaves no empty label (edge case).
  - A placeholder `Link.href` shows as text, not a link (data-model.md › Placeholders).
- [ ] T030 [P] [US1] Write failing component tests in `tests/component/markdown.test.tsx`: raw HTML and `<script>` show as text; `javascript:` links are dropped; only `https:`, `mailto:` and site paths stay links (data-model.md › Rules V7)
- [ ] T031 [P] [US1] Write the failing e2e test `tests/e2e/pages.spec.ts`. For every route in `contracts/routes.md`, at laptop and phone size:
  - One `h1`, its content and its title.
  - Content and links are there with scripting off.
  - No console errors, apart from the 404 document itself.
  - No sideways scrolling at 320 px, and touch targets of at least 44 px on the phone project.
  - The 404 page returns status 404 and links home and to the map.
  - `/projects`, `/experiments` and `/extras` forward with scripting off.
  - `/dev/null` and `/about/` open the right page.
- [ ] T032 [P] [US1] Write the failing e2e test `tests/e2e/navigation.spec.ts`:
  - Laptop header: Projects, Experience, About, Contact and Map. Phone header: Map only (D-042).
  - The home page and the map are one step from every page.
  - Every page is reachable in at most 2 steps (SC-005).
  - Home sections link to their item pages.
  - No "Enter the universe", terminal or cursor links (FR-007).

### Implementation for User Story 1

- [ ] T033 [P] [US1] Write the page list `src/lib/site-map.ts`. The map page, and later the sitemap and the header, use it. T028 must pass
- [ ] T034 [P] [US1] Build the signature pieces in `src/ui/` (FR-009):
  - `src/ui/mission-patch.tsx`: SVG in the sizes from `docs/design/components.md`, ring text from `Profile.fullName` and `Profile.careerStartYear`, decorative unless it heads the About page.
  - `src/ui/spark.tsx`.
  - `src/ui/grain.tsx` with `public/grain.svg`.
- [ ] T035 [P] [US1] Build the controls in `src/ui/` (FR-009, FR-016):
  - `src/ui/button.tsx`: B4 riso shift on hover and stamp on press; colour only under `calm:`.
  - `src/ui/ink-link.tsx`: built on `next/link` with `prefetch={false}`; ink-draw underline.
  - `src/ui/chip.tsx`.
- [ ] T036 [P] [US1] Build `src/ui/markdown.tsx`, react-markdown in a server component, with the link rule from data-model.md › Rules V7. T030 must pass
- [ ] T037 [US1] Build the content cards in `src/ui/cards/`: `project`, `experiment`, `role`, `extra`, `stack-group`, `now-item`, `dev-null-entry`, `contact-links` and `about`. Each has a `short` form (FR-032) and a `full` form. A placeholder link shows as text. T029 must pass
- [ ] T038 [US1] Build `src/plain/site-header.tsx`: the patch and "Diegox" link home; laptop links and the phone Map link per D-042. Build `src/plain/site-footer.tsx` with contact, map and colophon links and a place for the motion switch. Add both to `app/layout.tsx`
- [ ] T039 [US1] Build the home page `app/page.tsx` with section parts in `src/plain/home/`:
  - Hero: the DIEGO✦ wordmark with the spark, the full name as the `h1`, and the tagline.
  - The nine sections with the ids from `contracts/routes.md`, in the short forms of FR-032.
  - A section is left out when its type has no entries.
- [ ] T040 [P] [US1] Build the single pages: `app/about/page.tsx`, `app/experience/page.tsx`, `app/stack/page.tsx`, `app/now/page.tsx` (with `updatedAt`), `app/dev/null/page.tsx`, `app/contact/page.tsx` and `app/colophon/page.tsx`
- [ ] T041 [P] [US1] Build the item pages `app/projects/[slug]/page.tsx`, `app/experiments/[slug]/page.tsx` and `app/extras/[slug]/page.tsx`: `generateStaticParams` with the `_none` fallback (research R8), `dynamicParams = false`, and the full card
- [ ] T042 [P] [US1] Build the forwards `app/projects/page.tsx`, `app/experiments/page.tsx` and `app/extras/page.tsx`: meta refresh to the home section, a plain backup link, `noindex` (research R2, FR-031)
- [ ] T043 [P] [US1] Build the map page `app/system/page.tsx` from `src/lib/site-map.ts` (FR-005)
- [ ] T044 [P] [US1] Build the 404 page `app/not-found.tsx`: "404 · lost in space", with links to the home page and the map
- [ ] T045 [US1] Build, then run T028–T032 until they pass: `tests/unit/site-map.test.ts`, `tests/component/cards.test.tsx`, `tests/component/markdown.test.tsx`, `tests/e2e/pages.spec.ts` and `tests/e2e/navigation.spec.ts`. Run each Playwright file on its own
- [ ] T046 [US1] Run the review agents in parallel, `ecc:typescript-reviewer` and `ecc:react-reviewer`, on the US1 changes in `app/`, `src/` and `content/`. They report only; fix the findings here

**Checkpoint**: the whole portfolio can be read in plain pages. This is the MVP.

---

## Phase 4: User Story 2 - Keyboard, screen reader and less motion (Priority: P1)

**Goal**: the same content and controls without a mouse, without sight, and without motion.

**Independent Test**: quickstart 3–5.

### Tests for User Story 2 ⚠️

- [ ] T047 [P] [US2] Write failing unit tests in `tests/unit/motion-preference.test.ts`: reading and writing `sp:motion`; blocked storage throws nothing and keeps the choice for the current page (data-model.md › Reduced-motion choice)
- [ ] T048 [P] [US2] Write failing component tests in `tests/component/motion-switch.test.tsx`: two labelled radio buttons ("follow my system", "always reduce") in a fieldset; works with the keyboard; sets `data-motion` at once; saves the choice (FR-017)
- [ ] T049 [P] [US2] Write the failing e2e test `tests/e2e/a11y.spec.ts`, on every route at both sizes:
  - axe with the WCAG 2.2 AA tags (SC-006).
  - The skip link comes first, Tab follows reading order, and the focus ring is visible on cream and on the dark /dev/null card.
  - One `h1` and a correct heading order.
  - Forced colours, and 200% zoom without lost content.
- [ ] T050 [P] [US2] Write the failing e2e test `tests/e2e/motion.spec.ts`:
  - With the device set to reduce motion, hover changes colour but nothing moves.
  - "Always reduce" survives a reload and other pages.
  - "Follow my system" follows the device setting.
  - Without scripting the switch is hidden.
  - With storage blocked, nothing errors.

### Implementation for User Story 2

- [ ] T051 [US2] Write `src/plain/motion-preference.ts` (read, write and apply the choice), so that T047 passes
- [ ] T052 [US2] Build the client component `src/plain/motion-switch.tsx`: native radio buttons, hidden until `[data-js]`. Add it to `src/plain/site-footer.tsx`. T048 must pass
- [ ] T053 [US2] Accessibility pass in `src/plain/`, `src/ui/` and `app/`:
  - Landmarks and `aria-current` on header links in `src/plain/site-header.tsx`.
  - Forced-colours styles in `app/globals.css`.
  - Alternative text: the patch's `alt` is the full name only on About.
  - A target for the skip link in every page.
- [ ] T054 [US2] Build, then run T047–T050 until they pass: `tests/unit/motion-preference.test.ts`, `tests/component/motion-switch.test.tsx`, `tests/e2e/a11y.spec.ts` and `tests/e2e/motion.spec.ts`
- [ ] T055 [US2] Run the review agents in parallel, `ecc:typescript-reviewer` and `ecc:react-reviewer`, on the US2 changes in `src/plain/` and `app/`, then fix the findings

**Checkpoint**: US1 and US2 work; keyboard, screen-reader and reduced-motion paths are tested.

---

## Phase 5: User Story 3 - Edit content in one place (Priority: P2)

**Goal**: one edit changes every page; broken or forbidden content stops the build with a clear message.

**Independent Test**: quickstart 6–8.

### Tests for User Story 3 ⚠️

- [ ] T056 [P] [US3] Write failing unit tests in `tests/unit/content-check.test.ts`, on broken samples in `tests/fixtures/content/`, for data-model.md › Rules V1–V10:
  - A missing field.
  - A wrong `Project.date`.
  - A repeated slug.
  - An unknown `Project.stack` name and an unknown `NowItem.graduatedTo`.
  - `tel:`, `sms:` and WhatsApp links.
  - Messages in the form file › entry › field from `contracts/commands.md`; every problem is listed, not only the first.
  - Placeholders are listed; the exit codes are right (SC-009).
- [ ] T057 [P] [US3] Write failing unit tests in `tests/unit/phone.test.ts` for data-model.md › Rules V9: a number with spaces, dots, dashes, brackets or a leading `+` is found; ISO dates, `2021–2022` and `[2025-06]` are not; the number never appears in the message
- [ ] T058 [P] [US3] Write a failing unit test in `tests/unit/no-copied-content.test.ts`: no title, tagline or name from `content/` is written literally in `app/` or `src/` (FR-018)
- [ ] T059 [P] [US3] Write failing tests for an empty content type in `tests/unit/site-map.test.ts` and `tests/component/home-sections.test.tsx`: the section, its map entries and its header link disappear, and the `_none` param helper returns the fallback (edge case)
- [ ] T060 [US3] Write the phone detector `content/phone.ts`, so that T057 passes
- [ ] T061 [US3] Write `content/check.ts`: `checkContent()` returns the problems and placeholders for data-model.md › Rules V1–V10, including the cross-references in V4. T056 must pass
- [ ] T062 [US3] Write `scripts/check-content.ts` (`pnpm check:content`) with the output from `contracts/commands.md`. Run it as the first step of `pnpm build` and before `pnpm dev`
- [ ] T063 [US3] Handle empty types: `src/lib/static-params.ts` (the `_none` helper used by T041); hide the section in `src/plain/home/`; hide the header link in `src/plain/site-header.tsx`. T058 and T059 must pass
- [ ] T064 [US3] Run quickstart 6–8 by hand: one title change, one new project, an empty `extras.ts`, a wrong date and a fake phone number. Undo the changes afterwards. Then run the review agents in parallel, `ecc:typescript-reviewer` and `ecc:react-reviewer`, and fix the findings

**Checkpoint**: content is safe to edit, and mistakes stop the build.

---

## Phase 6: User Story 4 - Publish every change safely (Priority: P2)

**Goal**: previews per branch, a production deploy from `main`, every check blocking merges, and the security headers live.

**Independent Test**: quickstart 9–11.

### Tests for User Story 4 ⚠️

- [ ] T065 [P] [US4] Write failing unit tests in `tests/unit/csp.test.ts`, on fixture pages, for `contracts/headers.md`:
  - Every inline script is hashed, including JSON-LD.
  - The meta tag comes right after the charset tag and before every script.
  - `'unsafe-inline'` and `'unsafe-eval'` never appear.
  - A page without a charset tag stops the build.
- [ ] T066 [P] [US4] Write failing unit tests in `tests/unit/check-size.test.ts`, on fixtures: the size is the Brotli total of each page's scripts, `noModule` scripts are skipped, and anything over 150 KB fails
- [ ] T067 [P] [US4] Write the failing e2e test `tests/e2e/security.spec.ts`:
  - The headers from `contracts/headers.md` (through `pnpm start`).
  - No policy violation on any route, or after following links.
  - A script added to a page by hand does not run.
  - No cookies, and no requests to other domains (FR-026).

### Implementation for User Story 4

- [ ] T068 [US4] Add the CSP step to `scripts/finalize-export.ts`: hash each page's inline scripts and write the meta tag (research R1, D-045). T065 must pass. **Hard task**
- [ ] T069 [US4] Add the security headers from `contracts/headers.md` to `vercel.json`. T067 must pass through `pnpm start`. **Hard task**
- [ ] T070 [P] [US4] Write `scripts/check-size.ts` (`pnpm check:size`), so that T066 passes
- [ ] T071 [US4] Finish `.github/workflows/ci.yml` in the order from `contracts/commands.md`: add `pnpm audit --audit-level high`, `pnpm check:size`, the Chromium install, both Playwright projects, and the report as an artifact when a run fails
- [ ] T072 [US4] ⛔ Gate: Diego turns on the branch rule for `main` that requires the CI check from `.github/workflows/ci.yml`. Check that it works with a deliberately failing commit on a test branch (quickstart 9); delete that branch afterwards
- [ ] T073 [US4] Check the preview deploy against `specs/001-plain-view/contracts/headers.md`:
  - `curl -I` shows the headers.
  - `/about/`, `/dev/null` and `/dev/null/` open the right page.
  - The console is clean on every page type, also on a real phone.
  - Vercel used the pinned pnpm version (research R9); if not, set `installCommand`.

  Write the results in the PR description. **Hard task**
- [ ] T074 [US4] Run the review agents in parallel, `ecc:typescript-reviewer` and `ecc:react-reviewer`, on the US4 changes in `scripts/`, `vercel.json` and `.github/workflows/ci.yml`, then fix the findings

**Checkpoint**: a broken change can't be merged, and the live site has the security headers.

---

## Phase 7: User Story 5 - Share a link and be found (Priority: P3)

**Goal**: link previews with the patch; nothing is listed by search engines until launch.

**Independent Test**: quickstart 12.

### Tests for User Story 5 ⚠️

- [ ] T075 [P] [US5] Write failing unit tests in `tests/unit/seo.test.ts`:
  - Every page gets a title, description, canonical address, and Open Graph and Twitter tags with `/og.png`.
  - `noindex` while `launched` is false; indexable when it is true.
  - JSON-LD `Person` has the name, `alternateName` "Diegox", and `sameAs` without placeholder links.
  - `robots.txt` matches both settings; the sitemap equals the page list.
- [ ] T076 [P] [US5] Write the failing e2e test `tests/e2e/seo.spec.ts`:
  - Each page type has its tags.
  - `/og.png` is a 1200 × 630 PNG.
  - `/sitemap.xml`, `/robots.txt` and `/favicon.svg` are served.
  - The forwards carry `noindex` and are not in the sitemap.

### Implementation for User Story 5

- [ ] T077 [US5] Finish `src/lib/metadata.ts` (full metadata for each page) and write `src/lib/json-ld.ts`. Add `generateMetadata` to every page, and JSON-LD to the home and About pages. T075 must pass
- [ ] T078 [P] [US5] Write `app/og.png/route.tsx` with `ImageResponse`: the patch art with the ring text placed letter by letter from `Profile.fullName` and `Profile.careerStartYear`, colours from `tokens/generated/tokens.ts`. Write `app/favicon.svg/route.ts` with the simplified patch. Both are `force-static` (research R7)
- [ ] T079 [P] [US5] Write `app/sitemap.ts` and `app/robots.ts` (`force-static`) from `src/lib/site-map.ts` and `content/site.ts` (contracts/routes.md › Files)
- [ ] T080 [US5] Set the production address from T010 in `content/site.ts`
- [ ] T081 [US5] Build, run `tests/unit/seo.test.ts` and `tests/e2e/seo.spec.ts`, then run the review agents in parallel, `ecc:typescript-reviewer` and `ecc:react-reviewer`, on the changes in `app/` and `src/lib/`, and fix the findings

**Checkpoint**: all five stories work.

---

## Phase 8: Polish and finishing

- [ ] T082 [P] Add the real scripts to the Commands section of `CLAUDE.md`; update the status in `docs/README.md`
- [ ] T083 Run the final review agents in parallel, `ecc:code-reviewer` and `ecc:a11y-architect`, on the whole feature, then fix the findings. `ecc:performance-optimizer` is skipped because the feature has no 3D; the budgets are checked in T085
- [ ] T084 Ask Diego first, then run `ecc:e2e-runner` for the full Playwright suite in `tests/e2e/` at both sizes
- [ ] T085 Run scenario 13 in `specs/001-plain-view/quickstart.md`: Lighthouse on a mobile profile for each page type, with `launched` set to true locally and not committed. Must meet SC-001, SC-002 and SC-007. Write the results in the PR description
- [ ] T086 Run scenarios 3, 4, 10 and 12 in `specs/001-plain-view/quickstart.md` by hand: keyboard, reduced motion and console on a real phone through the preview, plus link previews in a preview debugger (SC-010)
- [ ] T087 Run `/speckit-converge` and repeat it with `/speckit-implement` until it reports "Converged"
- [ ] T088 ⛔ Gate: Diego tries the preview and approves the feature against `specs/001-plain-view/spec.md`. Commit and push only when Diego asks

---

## Dependencies and execution order

### Phases

- **Setup (1)**: T001 and T003 start at once. T004–T009 need T003. T010 needs T009 and a pushed branch.
- **Foundational (2)**: needs Phase 1. **Blocks every story.**
- **US1 (3)**: needs Phase 2. This is the MVP.
- **US2 (4)**: needs US1's layout, header and footer (T027, T038).
- **US3 (5)**: needs Phase 2. T063 changes US1 files, so it runs after US1.
- **US4 (6)**: needs Phase 2. T073 needs T010; T072 needs T071.
- **US5 (7)**: needs US1's pages (T039–T044) and T033.
- **Polish (8)**: needs every story.

### Inside each story

Tests first, and they must fail. Then helpers, components, pages, a test run, and reviews last.

### Gates

| Gate | Blocks |
|---|---|
| After T045, Diego reviews the pages on the preview (D-052) | US2 and later, if he asks for changes |
| T010, Vercel connected | T073, T080 |
| T019, stack tiers | T086 only |
| T072, branch rule | Nothing in code; needed before merging |
| T088, Diego approves | The commit |

## Parallel examples

```text
Setup:        T001 (comparison page) alongside T003 (scaffold); then T004–T009 together
Foundational: T011, T015, T020, T022, T024 (tests) together; then T013, T016, T021, T023, T025
US1 tests:    T028, T029, T030, T031, T032 together
US1 build:    T033, T034, T035, T036 together; after T037–T039: T040, T041, T042, T043, T044 together
US2 tests:    T047, T048, T049, T050 together
US3 tests:    T056, T057, T058, T059 together
US4:          T065, T066, T067 together; T070 next to T068
US5:          T075 and T076; then T078 and T079 next to T077
```

Builder agents: at most two, only for [P] tasks in different folders (for example T040 in `app/` and T036 in `src/ui/`). Only one agent runs tests at a time.

## Implementation strategy

1. **MVP = Phases 1–3.** After T045 the whole portfolio can be read on the preview address. Stop and show Diego: this is his design review of the built pages (D-052).
2. **Then US2**, the other P1 story. Accessibility is a condition for shipping, not polish.
3. **Then US3 and US4** (P2), then **US5** (P3).
4. Each phase ends with its tests passing and its reviews done, so the work can stop safely after any of them.

## Effort level

From `docs/engineering/sdd-workflow.md`:

| Tasks | Effort |
|---|---|
| Most tasks | `high` |
| T068, T069, T073 (security policy on a static export) | `xhigh`, for those tasks only |
| T004, T008, T017, T018, T080, T082 (config, placeholder content, docs) | `medium` |
| A task that fails twice, or a fix that needs a plan change | Back to `xhigh` |
