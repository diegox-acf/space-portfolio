# Decisions

A dated log of every decision, newest topics last. Each entry says what was decided, why, and what was rejected. To change a decision, add a new entry that supersedes the old one (do not delete history), then update the affected docs.

Study pages referenced below live in [explorations/](explorations/).

---

## Concept and content

**D-001 · Concept: hybrid (Observatory → solar system)** · 2026-12-16
- **Decided:** a calm Observatory landing that is easy to read, with a **Launch** button into the playable layer.
- **Why:** a strong first impression for everyone; play for those who want it; the readable view is always one click away.
- **Rejected:** single-mode concepts (only a ship, only a rover on a tiny planet, only an observatory, a space-station builder).

**D-002 · Playable layer: ship + planet close-ups (P1)** · 2026-12-16
- **Decided:** fly a ship around a small solar system; landing swoops the camera into orbit and opens a content card. An autopilot list reaches every destination.
- **Rejected for v1:** P2, a driveable rover on a planet (needs physics; moved to [later.md](later.md)).

**D-003 · Content counts and metaphors** · 2026-12-16
- **Decided:** 6 featured projects (planets), ~4 small projects (asteroid belt), 4 roles (station modules), ~4 extras (deep-space probes). Placeholders until real content.
- **Decided metaphors:** size = scope, orbit order = recency (newest closest to the sun), moons = sub-features; career as a mission log; stack as satellites and constellations.

**D-004 · Black hole hero** · 2026-12-16
- **Decided (Diego's idea):** the hero is a black hole above the Observatory that eats the name with a spaghettification effect; the name comes back through **Hawking radiation** (sparks leak from the ring and click back into letters).
- **Decided:** the black hole appears in **two places**: the hero and the `/dev/null` destination.
- **Rejected:** `git restore`-style regeneration in the main world; a jet spelling the name; stardust from the nebula.

**D-005 · /dev/null destination** · 2026-12-16
- **Decided:** 2–3 abandoned projects with lessons learned, "feed the void" (type text, watch it get eaten), and a gravity trap (fly too close → respawn at the sun, "garbage-collected"; autopilot never gets trapped).

**D-006 · Nebula = /now** · 2026-12-16
- **Decided:** a nebula holding ~3 protostars, things Diego is learning or building; a protostar becomes a planet when shipped.

**D-007 · Memorable moments** · 2026-12-16
- **Decided:** real-time sky, a hidden easter egg, terminal mode.
- **Rejected:** contact "transmission" as a headline moment (kept as a small animation), photo mode.

**D-008 · Audience** · 2026-12-16
- **Decided:** fellow developers and the creative community. Expressive first; plain view covers quick scanners.

**D-009 · Mobile** · 2026-12-16
- **Decided:** mobile may be simpler but keeps almost all features.

**D-010 · Visitor journey** · 2026-12-16
- **Decided:** HTML name paints first → T-minus loading → hero → skippable warp launch → first-flight hints → land → card → URL per destination; deep links skip the hero; returning visitors get "Continue flight"; sound starts only after the first click; plain HTML fallback; reduced-motion fades. Details in [experience/journey.md](experience/journey.md).

## Look and feel

**D-011 · Art direction: retro poster everywhere** · 2026-12-16
- **Decided:** mood C "retro poster" (cel-shaded, ink outlines, 70s palette) for the whole site, terminal included. Study: `space-mood-study.html`.
- **Rejected:** A toy world, B cinematic, D neon wireframe (first proposed for the terminal; Diego disliked it).

**D-012 · Naming** · 2026-12-16
- **Decided:** the hero wordmark is the nickname **Diegox** (rendered "DIEGO" + the spark ✦ as the X). The full name **Diego Adrian Charca Flores** is a small line in the hero, the page's real `h1`, and appears in plain view and About.

**D-013 · Type and colour** · 2026-12-16
- **Decided:** font A (system UI stack) + palette **P1 Poster night**, with paper grain, the X as a spark, the personal mission patch and riso misregistration as an accent. Study: `space-type-and-color.html`.
- **Rejected:** fonts B Unbounded, C Fraunces, D Barlow Condensed, E Archivo Expanded; palettes P2 Sunset dusk, P3 Mission blueprint, P4 Riso daylight.
- **Open:** ship a look-alike web font for font A (default: no).

**D-014 · Terminal: T4 front-panel console + VT323** · 2026-12-16
- **Decided:** T4, a cream poster-style 70s console with an amber CRT and an orange front panel (ADDRESS/DATA lamps show bits; switches flick on commands). Screen font VT323 (delegated to Claude). Study: `space-terminal-study.html`.
- **Rejected:** T1 amber CRT without panel, T2 teal phosphor, T3 teletype printout; Consolas as the screen font.

## Technology

**D-015 · Framework and rendering** · 2026-12-16
- **Decided:** Next.js as a **static export**; the 3D canvas lives in the root layout so it persists across routes. React Three Fiber + drei; @react-three/postprocessing; zustand for state. Terminal, cards and HUD are DOM over the canvas.

**D-016 · Code-first 3D models** · 2026-12-16
- **Decided:** every model is built in code (procedural), like the mood study. Diego asked whether Blender is needed after liking the code-built demo.
- **Rejected for v1:** hand-made Blender models (optional upgrade, [later.md](later.md)).

**D-017 · No physics engine in v1** · 2026-12-16
- **Decided:** arcade ship steering plus simple gravity-well math.
- **Rejected for v1:** Rapier (needed only for the P2 rover; [later.md](later.md)).

**D-018 · Animation: GSAP** · 2026-12-16
- **Decided:** GSAP for timelines, camera flights and pointer follow (`quickTo`); maath damping for continuous 3D motion; plain CSS for simple hovers.
- **Rejected:** Theatre.js (too much for this scope).

**D-019 · Real-time sky data** · 2026-12-16
- **Decided:** astronomy-engine + a trimmed naked-eye star catalogue (licence checked when chosen). Location guessed from the timezone; an optional "use my location" button.

## Motion

**D-020 · Motion picks** · 2026-12-16 · Study: `space-motion-study.html`
- **Principle:** "print physics": slide, stamp, snap, register.
- **Buttons:** B4 = riso shift on hover + offset press on click; the B3 orbiting spark only on Launch. **Links:** ink-draw underline. **Focus:** dashed sun-yellow ring.
- **Cards:** C1 iris out of the planet (desktop), C2 print-run bottom sheet (phones).
- **Scene transitions:** S1 warp = launch (reversed to return), S2 iris = gravity trap, S3 poster swap = plain view ⇄ universe, S4 halftone print-in = arrival from a shared link.
- **World hover:** reticle cursor that locks onto planets, hovered planet grows, its orbit lights up, printed label on a leader line.
- **Terminal:** console rises, world dims, CRT power-on.
- **Rejected:** B1/B2/B3 alone, C3 halftone card reveal.

**D-021 · Parallax: hero depth only (X1)** · 2026-12-16
- **Decided:** X1, the Observatory hero as layers that move by depth with the pointer (device tilt on phones).
- **Rejected:** X2 flight depth cues (dust, nebula sheets), X3 plain-view scroll parallax.

**D-022 · Ship cursor: V2 retro rocket** · 2026-12-16
- **Decided (Diego's idea, inspired by X2):** the mouse pointer is a small retro rocket (cream body, red fins, teal window); the reticle still takes over on planets.
- **Rejected:** V1 dart, V3 saucer.
- **Proposed, to confirm in the spec:** on Launch, the cursor rocket flies into the scene and becomes the ship you pilot.

## Project

**D-023 · English only** · 2026-12-16

**D-024 · Hosting: Vercel now, AWS later** · 2026-12-16
- **Decided:** deploy to Vercel. AWS (S3 + CloudFront via Terraform/Terragrunt) to be discussed later ([later.md](later.md)).

**D-025 · Process: Spec Kit + ECC; docs are the source of truth** · 2026-12-16
- **Decided:** GitHub Spec Kit runs spec → plan → tasks → implement; ECC's review and test agents help during implementation. `docs/` is the source of truth; Spec Kit files live in `specs/` and `.specify/`.
- **Rejected:** ECC's own planning flows alongside Spec Kit (two planning systems would duplicate specs).

**D-026 · Easter egg: Planet 404** · 2026-12-16
- **Decided (delegated to Claude):** a tiny unlisted planet past the edge; also the site's 404 page. Details in [features/11-easter-egg.md](features/11-easter-egg.md).

**D-027 · Defaults accepted** · 2026-12-16
- Must / should / could tiers in the roadmap; real-time sky location from the timezone; a few code-made sounds + one free ambient loop; feed-the-void text never leaves the browser; a `colophon` terminal command.

**D-028 · Project folder: `space-portfolio`** · 2026-12-16
- **Decided:** rename the project folder from `portfolio` to `space-portfolio`, then start the git repository.

**D-029 · The cursor rocket becomes the ship** · 2026-12-16
- **Decided:** on Launch, the cursor rocket flies into the scene and becomes the ship you pilot. This confirms the D-022 proposal. If feature 08 isn't built when 03 lands, the ship simply appears. How it looks: D-132.

**D-030 · Our own star data and ambient sound (no licensed assets)** · 2026-12-16
- **Leaning (Diego: "probably"), confirm in the plans for 09 and 10:** we make these ourselves instead of using licensed datasets or audio files.
  - **Stars:** our own trimmed star file. Star positions are public facts; compile them from a free public catalogue (e.g. the Yale Bright Star Catalogue, terms checked in the plan) so the sky stays accurate. We draw our own constellation lines.
  - **Ambient sound:** generated in code with Web Audio, like the effects. No audio file.
- **Replaces:** "licence checked when chosen" in D-019 and the free ambient loop in D-027.

**D-031 · Placeholders and open-question defaults** · 2026-12-16
- **Decided:** build with bracketed placeholder content for now. Each feature's open questions start from the written default; Diego reviews them before or during `/speckit.clarify`.

**D-032 · Stack review** · 2026-12-17
- **Decided:** the stack in [engineering/stack.md](engineering/stack.md) stands, with these changes after checking every library's current release:
  - **pnpm only** (Diego): no `npm`, `npx` or `yarn` anywhere, including CI and Vercel.
  - **TypeScript 6.0.x**, not 7.0: the 7.0 package has no `tsserver` and no stable JS API, which the language server, TypeScript ESLint and Next.js rely on.
  - **React 19.3.x** until React Three Fiber supports 19.4.
  - **drei `StatsGl` + a small dev overlay** replace r3f-perf.
  - **No hidden CDN downloads:** detect-gpu's benchmark data and drei `Text`'s fonts are self-hosted. The ✦ is drawn as a shape.
  - **@gsap/react** (`useGSAP`) added. Shaders are TypeScript template strings.
  - **ESLint (Next.js config) + Prettier** and a `typecheck` script.
- **Rejected:** r3f-perf (last release 2024-11, brings older drei and zustand), Biome.
- **To settle in feature plans:** Content-Security-Policy on a static export, where Next.js inline scripts can't use nonces (feature 01); the font file for the 3D wordmark, chosen from a comparison page (feature 02).

**D-033 · How Spec Kit and ECC work together** · 2026-12-17
- **Decided:** Spec Kit runs each feature and the main session writes most of the code. ECC subagents review and test: TypeScript + React reviewers after each user story; code, accessibility and 3D performance reviewers, then the e2e runner, at the end of the feature. Full table in [engineering/sdd-workflow.md](engineering/sdd-workflow.md).
- **Decided:** Diego approves the spec, the plan and the finished feature.
- **Decided:** reviewers run in parallel and only report. At most two builders, for `[P]` tasks in separate folders. One agent runs tests at a time.
- **Decided:** `/speckit-converge` joins the flow, and **@axe-core/playwright** checks accessibility inside the Playwright tests.
- **Tooling:** Spec Kit 1.5.1, pinned for this repo through `uvx`, with bash scripts and its event handlers off. The older global `specify` is untouched because other projects use it.
- **Rejected:** building features in parallel (they share the store, tokens and layout, and double the review work); screenshot comparison tests for 3D (they break with moving scenes and different graphics cards).

**D-034 · Plain view JavaScript budget: 150 KB Brotli** · 2026-12-17
- **Decided:** raise the first-load JavaScript limit for plain view from 120 KB to **150 KB, measured with Brotli**. The loading target (LCP under 2.0 s) does not change.
- **Why:** an empty Next.js 16.5 static export already uses 114 KB Brotli (134 KB gzip), which left about 6 KB for our code. The HTML shows before the JavaScript runs.
- **Rejected:** Astro (almost no JavaScript in plain view, but it reopens D-015 and makes the persistent canvas harder).

**D-035 · Changes halfway through a feature** · 2026-12-17
- **Decided:** fix the highest file that is wrong first (docs → spec → plan → tasks → code), then work down. Diego approves changes to the plan, the behaviour or a project-wide rule. Steps in [engineering/sdd-workflow.md](engineering/sdd-workflow.md).
- **Decided:** after a merge, the feature's `specs/` folder is a record and is not updated; only `docs/` stays current. Bugs after a merge use a short fix branch with a failing test first, not a full SDD cycle.
- **Rejected:** Spec Kit's bug-fixing extension (three more commands and report files for what a failing test and a pull request already show).

**D-036 · Content facts from the CV** · 2026-12-17
- **Decided (Diego):** show **all 5 roles**, so the station has 5 modules (replaces "4 roles" in D-003). Say **8+ years** of experience. **Go** is listed as learned, not used in a job. The 6 projects stay placeholders: most of Diego's work is enterprise backend, so what to show is still open.
- **Decided (Diego):** the email address may be public. The contact page keeps its email button and social links.

**D-037 · Phones are part of every feature** · 2026-12-17
- **Decided (Diego asked for it in the constitution):** D-009 becomes a project principle. Every spec describes its phone version and builds it in the same feature. It may be simpler, but it keeps all content, and anything left out is listed with the reason.
- **Added:** the Playwright tests also run as an emulated Android phone, and pages work from 320 px wide.

**D-038 · No phone number** · 2026-12-17
- **Decided (Diego):** the phone number never appears in the site, the content files or the repo. The city may be public.
- **How:** the content check from feature 01 fails the build if it finds one.

**D-039 · The features cover the whole project** · 2026-12-17
- **Why:** a check of all 11 feature files against the other docs found work that was promised but that no feature built.
- **Decided (Diego approved):** add **feature 12, real content + launch**. It is a must, always the last one.
- **Given an owner:** the reduced-motion switch, security headers, full CI checks and a small `/colophon` page go to feature 01. Switching between plain view and the universe, and the fallback when the 3D fails, go to feature 02.
- **Corrected:** the ship cursor (08) depends on 04, not 03.

**D-040 · Short addresses forward to the home page** · 2026-12-17
- **Decided (Diego):** `/projects`, `/experiments` and `/extras` forward to that section of the home page in plain view. What they do in the universe is settled in feature 04.
- **Rejected:** three list pages that repeat the home page; a 404 page.

**D-041 · The home page lists every item in short form** · 2026-12-17
- **Decided (Diego):** the plain home page shows every project, experiment, role and extra as a short entry, the core technologies, the names of the Now and /dev/null items, the bio and all contact links. The exact fields are in [features/01-plain-view.md](features/01-plain-view.md).
- **Why:** visitors can scan everything in one scroll, and D-040 leaves no other list page for projects, experiments and extras except the map.
- **Rejected:** projects first with the rest as bare links (says too little about experience and stack); everything in full (very long on a phone, repeats the other pages).

**D-042 · Header links in plain view** · 2026-12-17
- **Decided (Diego):** on a laptop the header links to Projects (that section of the home page), Experience, About, Contact and Map. On a phone it links to the Map only. The patch and nickname always lead home.
- **Why:** the main pages are one click away on a laptop, and the phone header fits 320 px with room for "Enter the universe" (feature 02) and no menu to open.
- **Rejected:** Map only on both (two clicks to most pages on a laptop); all nine sections with a Menu button on phones (crowded, and one more piece to build and test).

**D-043 · Effort level per step** · 2026-12-17
- **Decided (Diego):** `xhigh` for specify, clarify, plan and analyze; `high` for tasks, implement and converge; `medium` for small mechanical work. Named hard tasks get `xhigh` for that task only. The table and rules are in [engineering/sdd-workflow.md](engineering/sdd-workflow.md).
- **How:** Diego changes the level with `/effort`; Claude reminds Diego when it should change.

**D-044 · Feature 01 stack confirmed** · 2026-12-17
- **Decided (Diego approved the feature 01 plan):** the "proposed" rows of [engineering/stack.md](engineering/stack.md) for feature 01 are confirmed: Tailwind CSS v4 (default theme removed, only our tokens), zod (build only), Vitest + Testing Library + jsdom, Playwright, @axe-core/playwright, ESLint + Prettier.
- **Content format:** TypeScript objects with Markdown strings, checked by a separate step before `next build`. Markdown is rendered with **react-markdown** (new), in server components only, so it adds nothing to the page scripts.
- **Held back:** **ESLint 9**, because two plugins inside `eslint-config-next` don't support ESLint 10 yet.
- **Changed:** our own size check (the Brotli size of the scripts each exported page loads) replaces size-limit, which can't read a page's script list.
- **Pinned:** Node 26.x and pnpm 12.29.0.
- **Rejected:** JSON + Markdown files (no types while editing); MDX (content could run code); our own Markdown parser.

**D-045 · Security policy on a static export** · 2026-12-17
- **Decided (Diego approved the feature 01 plan):** the Content-Security-Policy comes in two parts. `vercel.json` sends `frame-ancestors 'none'` and the other security headers. A step after the build writes a `<meta>` policy into each page, with `script-src 'self'` plus a SHA-256 hash of each of that page's inline scripts. No `'unsafe-inline'`.
- **Why:** Next.js puts different inline scripts in every exported page. Nonces need a server, and Next.js's integrity option covers only external scripts. Hashes inside the page also work on AWS without changes. Tested in a throwaway export: pages work and an injected script is blocked.
- **Consequence:** no `style` attributes in components (`style-src 'self'`); a lint rule enforces it.
- **Rejected:** `'unsafe-inline'` (removes most of the protection); hashes in `vercel.json` (Vercel reads it before the build, so the hashes don't exist yet).

**D-046 · Focus ring on an ink band** · 2026-12-17
- **Decided (Diego approved the feature 01 plan):** the focus ring stays a dashed `sun` ring and is drawn on a solid `ink` band, so it is visible on navy and on cream.
- **Why:** sun on cream has a contrast of 1.15; WCAG asks for 3. Sun on ink is 12.1, and ink on cream is 13.9.

**D-047 · Plain view: a paper page, as drafted** · 2026-12-17 · Study: `plain-view-study.html` (removed, see D-048) · **On hold, see D-049; a later option, see D-052**
- **Decided (Diego):** option A. The plain pages follow screen 10 of `space-design-drafts.html`: a cream paper page with grain, a cream header with an ink line, the home hero on paper (the DIEGO✦ wordmark in ink with the red offset shadow, the patch beside it on laptops), small orange labels over the sections, cream cards with ink outlines and hard shadows, and a cream footer. `space-design-drafts.html` is the base design; the study shows how it applies to every plain page.
- **Replaces:** the "navy sky background" for plain view in `features/01-plain-view.md` and `design/components.md`. Navy stays for the hero and the universe.
- **Rejected:** B, a navy page with cream cards (what the docs said); C, a navy header and hero over a paper page.

**D-048 · The explorations are the design base** · 2026-12-17
- **Decided (Diego):** the options picked in `docs/explorations/` are the design base, not just references. Pages are built from their exact values: sizes, colours, borders, shadows and type. The docs describe them in words. When a doc disagrees with a picked render, the render wins and the doc is fixed, unless a later decision changed that part on purpose (for example D-046, the focus ring on an ink band).
- **Plain view:** the base is `space-design-drafts.html` (screen 10 for the page, screen 5 for the item card, screen 2 for the hero), with the picks from the type, colour and motion studies. `plain-view-mock.html` applies it to every plain page, and Diego approves it before the pages are built.
- **Removed:** `plain-view-study.html`, the three-option comparison behind D-047, so the folder holds one plain view design.
- **Replaces:** "references, not decisions" in `CLAUDE.md`, `docs/README.md` and `explorations/README.md`.

**D-049 · One site mock first, on the drafts' night look** · 2026-12-17 · Mock: `site-mock.html`
- **Decided (Diego):** the cream plain view mock (`plain-view-mock.html`) is rejected and removed: its page was too pale. The design is settled first in one connected mock of the whole site, `explorations/site-mock.html`, that joins screens 01–08 of `space-design-drafts.html` (loading, hero, launch, flight, planet close-up, /dev/null, /now, terminal) on the drafts' navy night look, updated with every decision made since the drafts.
- **Later rounds:** mobile (screen 09) and plain view (screen 10). Diego refines the site mock first.
- **Consequence:** D-047 (cream paper page) is on hold until the plain view round. Feature 01's design gate (T002) waits for those rounds; the plan's other parts stand.

**D-050 · Site mock v1: seven answers** · 2026-12-17 · Mock: `site-mock.html`
- **Hero:** the full name sits above the wordmark (small caps, `sun`, letter-spaced; it is the `h1`), then DIEGO✦, then the tagline, as in the drafts and the type study. The `kicker` line and its content field are dropped.
- **HUD top left:** the small mission patch + "Diegox" is the Observatory button (as `components.md` said), not the drafts' "← Observatory".
- **Project card:** keeps **Scope** in the meta row, a **screenshot or short clip** slot and a **Next planet →** button, as drafted. New content fields: `scopeNote` and `media`.
- **Take off:** a button at the bottom of every card ("Take off · Esc"), as drafted, not a [×] in the corner.
- **Card titles:** /dev/null is "Things that fell in" (kicker `/dev/null`) and /now is "The nursery" (kicker `/now · updated …`), as drafted.
- **Terminal:** 12 ADDRESS lamps, 8 DATA lamps and 12 switches, as in the drafts and the picked T4 study (the docs said 16).
- **Feed the void:** not in the hero; only on /dev/null and in the terminal (`echo "…" > /dev/null`).

**D-051 · UI kit: the components are defined** · 2026-12-17 · Kit: `ui-kit.html`
- **Decided (Diego picked K1–K13, all as recommended, and approved the proposals):** `explorations/ui-kit.html` is the design base for every DOM component; `design/components.md` holds its values.
- **Palette:** P1 grows to 15 colours: `paper` `#fff7e6` (chips, fields, tab panels) and `muted` `#57545f` (secondary text, 6.0:1 on cream) join, as the drafts use them (K1 A).
- **Tokens:** text sizes one step up for reading: body 16, card body 15, small 14, chip 13, label 12, fields 16 (K2 B; no iPhone zoom). Ink weights: borders 2 and 3, shadows 4 and 6 (K3 B). Spacing 4–64 on a 4 px grid; corners 6, 10, 14, 22 and pill.
- **Buttons:** secondary buttons are filled with a hard shadow like primary (K4 B); small and icon buttons are drawn at 36 px with a 44 px touch area (K5 A); disabled is "unprinted": dashed outline, no fill, no shadow (K12 B).
- **Links:** cream on navy and ink on paper, with a thin underline always and the ink-draw line on hover (K6 B). Teal links are dropped. The current page in a nav gets a 4 px bar (K13 A).
- **Chips** are pills in the body font (K7 A). Hover labels are printed tags and the in-range prompt is a pill (K8 A).
- **Controls:** pill switch with a ✦ knob, checkbox and radio in the same family (K9 A). **Icons:** line icons (K10 A). **Experience card:** tabs (K11 A).
- **Proposals approved:** text field with error state, bottom sheet, settings menu, autopilot panel and toast, as drawn in the kit.

**D-052 · Feature 01 is built on the night look; the plain view design round moves to later** · 2026-12-17
- **Decided (Diego):** the separate plain view design round (a mock of every plain page from drafts screen 10) moves to [later.md](later.md). Plain view itself stays feature 01 and is never cut.
- **Feature 01 is built from what is approved:** the layout of drafts screen 10, the components of the UI kit (D-051) and the night look of the site mock: a navy `sky` page with grain, cream poster cards, and a navy header and footer with cream lines. One column on phones (FR-012).
- **Review:** Diego reviews the real pages on the preview at the end of US1, not a mock. Changes found there follow the SDD workflow.
- **Mobile (screen 09)** covers the universe's phone controls, so it is designed with feature 03.
- **D-047** (cream paper page) becomes one of the options of the later design round.
- **Replaces:** the T002 design gate of feature 01 and the "later rounds" of D-049.

**D-053 · Black hole: the edge-on lensed disk (E)** · 2026-12-18 · Study: `space-blackhole-study.html`
- **Decided (Diego):** option E, the shape of his reference (NASA GSFC / J. Schnittman's edge-on black hole visualisation) in the P1 bands (sun → orange → red → orangeInk) with ink separators.
- **Shape:** a wide, almost edge-on disk that reaches about 4.7 hole radii to each side; the lensed far side of the disk rises over the hole as a wide hump that blends back into the disk; the underside shows as a smaller arc below; a thin `sun` photon ring circles the `void` shadow. Light streaks flow along the bands.
- **Built as:** a void sphere, a flat banded disk (band shader) and one camera-facing lensed image (shader) whose hump opens up near edge-on and shrinks to a ring face-on. About 8k triangles and 4 draw calls.
- **Hero:** the disk is tilted so the camera on the hill sees it from just above its plane, so the hump is always on top.
- **Same model** in the hero and at /dev/null (plus the gravity-trap ring there).
- **Rejected:** A open disk, B lensed disk (simple ring), C thick disk, D spiral drain; and the first sample's flat disk, which hid behind the hole.

**D-054 · Feature 01 analysis: Next project, media rules, touch areas** · 2026-12-18 · From `/speckit-analyze` on feature 001
- **Decided (Diego):** a plain project page ends with **Next project →**, like the card's "Next planet →". "Next" is the next older project; the oldest leads to the newest. Take off stays universe-only.
- **`Project.media`:** left out when missing, with no gap. `src` is a file on this site under `/media/` (the page policy allows only this site), `alt` is required, and a clip is a short muted video (`.webm` or `.mp4`). Placeholder content uses `[screenshot]`, which draws a dashed slot.
- **Small and icon buttons:** the element itself is the 44 px touch area and the 36 px shape is drawn inside it. A margin is not clickable, so it can't count as touch area.
- **Reduced-motion control:** the UI kit's pill switch (D-051), "Always reduce motion": off follows the system, on always reduces. This replaces the two radio buttons in the feature 01 plan.

**D-055 · Hero: the silhouette hill and the asteroid return** · 2026-12-19 · Study: `space-hero-study.html`
- **Hill (Diego):** H1, the drafts' silhouette. Hill and observatory are one `hill`-coloured shape, and the black hole lights their upper edge with a thin `orange` rim. This fixes the near-black hill hiding its own ink outline. From H3 the observatory takes an `orangeInk` door and `sun` windows. The telescope is `sun` and points at the black hole as it appears on screen.
- **The name comes back on an asteroid (Diego):** replaces the Hawking re-form (D-004), which Diego didn't like: the black hole spitting the name out. After the flare (8.5–9.5 s), a small toon-shaded `cream` rock with an ink outline flies in from the upper left on a straight line at constant speed, in about 0.6 s. It trails a comet tail of three tapered bands (`orange` with an ink edge, `sun`, `cream`) that starts behind the rock. It cracks open where the name sits, between E and G. A `cream` ring and ink-edged shards fly out, and the letters pop back from the middle outward with the landing pop and print offset. The name is whole again at about 10.8 s.
- **Depth:** the rock and its trail sit in the name's parallax layer (0.6), behind the HTML full-name line.
- **Spaghettification, as rendered:** each letter becomes a thin ribbon (stretched along its path, thinned and shrinking), steps cream → sun → orange → red, and vanishes at the event horizon instead of drawing over the hole.
- **Readable:** about half the loop (≈ 6 s of 12), above the ≥ 1/3 rule.
- **The ✦ first** now applies to the pull only. On the return the letters pop out from the impact.
- **Rejected:** hills H2 (lit poster) and H3 (layered print); returns R1 (slide in from the left) and R2 (print fade from the left), and the Hawking sparks.

**D-056 · Launch and Terminal lead to plain-view stand-ins until features 03 and 05** · 2026-12-19 · From `/speckit-specify` on feature 002
- **Decided (Diego):** the hero shows **▶ Launch** (with the orbiting spark) and **>_ Terminal** from feature 02, as designed. Until their features exist, they lead to real plain pages: Launch to the plain home page's Projects section, Terminal to the map page (`/system`). Both play the S3 poster swap.
- **The remembered choice doesn't change:** a stand-in is a visit to plain content, not a pick of plain view, so the next visit to the home page still opens the hero.
- **Feature 03** makes Launch play the warp; **feature 05** makes Terminal open the console.
- **Rejected:** hiding both until their features ship (an emptier hero whose layout changes later); showing them as not available yet (buttons that do nothing break "every object maps to real content or a real action").

**D-057 · The home page in universe mode: the hero first, the sections below** · 2026-12-19 · From `/speckit-clarify` on feature 002
- **Decided (Diego):** in universe mode the home page's first screen is the Observatory hero, as designed. Scrolling down shows the same plain sections as plain view (cream cards on navy) and the footer, visible to everyone and reachable by keyboard. The scene pauses once it is scrolled away.
- **Changes D-056 for Launch:** until feature 03, Launch scrolls down to the Projects section below the hero instead of swapping to plain view. Terminal still leads to the map page with the S3 poster swap.
- **Changes `architecture.md`:** the plain sections are no longer hidden behind the hero on the home page. Feature 03 decides what the page does after the warp; destinations (feature 04) still replace the plain content with the canvas and cards.
- **Why:** before the solar system exists, a visitor in universe mode can still read everything without an extra click, and sighted, keyboard and screen-reader visitors get the same page.
- **Rejected:** hero only, with the sections hidden on screen but kept for screen readers and search engines (needs a click to read anything, and screen readers would announce content nobody can see or reach with Tab).

**D-058 · "Continue in plain view" lasts one visit** · 2026-12-19 · From `/speckit-clarify` on feature 002
- **Decided (Diego):** the "continue in plain view" link that appears when loading takes more than ~8 s switches to plain view for this visit only. The next visit tries the universe again.
- **The deliberate pick stays the "plain view" link** (on the loading screen from the start, and in the hero): that one is remembered (`sp:view`).
- **Why:** slowness is often temporary. Only a deliberate pick changes the remembered choice; a failure (the feature 02 fallback) and a stand-in (D-056) don't either.
- **Rejected:** remembering it like the "plain view" link (one slow visit would turn the universe off until the visitor finds "Enter the universe").

**D-059 · A remembered universe choice wins over data saver and slow connections** · 2026-12-19 · From `/speckit-clarify` on feature 002
- **Decided (Diego):** data saver (Save-Data) and slow connections only change the default for visitors who haven't chosen: the site stays plain and offers "Enter the universe". A visitor who chose the universe before gets it every time.
- **Lower tier:** while data saver is on or the connection is slow, the universe runs one device tier lower ([world-3d.md](design/world-3d.md)).
- **Why:** it respects a deliberate pick, as D-056 and D-058 do, and plain view is always one click away.
- **Rejected:** data saver always wins (a returning visitor would have to press "Enter the universe" on every visit).

**D-060 · The hero is drawn like the picked study** · 2026-12-19 · From `/speckit-plan` on feature 002 (research R3)
- **Decided (Diego):** the name's moving letters and the impact are drawn on a 2D canvas above the HTML name, in the page's own font (the system stack at 900, read from the HTML wordmark). The asteroid's trail is on a second 2D canvas behind the name. The rock itself is a 3D toon mesh with an ink outline.
- **Grain over 3D:** the page's grain overlay covers the canvas, as in the study. There is no post-processing pass in feature 02.
- **No bloom and no screen-space lensing in feature 02:** black hole E's drawn hump and arc are the lensing (D-053). Bloom and lensing distortion wait for the feature that needs them (the sun in 03).
- **Why:** the wordmark's system font can't be loaded as a font file, so SDF text would need another font and the eaten letters wouldn't match the name. The 2D route costs no font download, no troika workers (blocked by the page policy) and about 35 KB less code, and the study already proves it (about 17.6k triangles, 15 draw calls). The render wins (D-048).
- **Rejected:** drei `Text` with one SDF mesh per letter (the feature doc's open-question default); a grain and halftone post pass now.

**D-061 · The stack for feature 02** · 2026-12-19 · From `/speckit-plan` on feature 002 (research R1, R7)
- **Pinned:** three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9 (`PerformanceMonitor` only), gsap 3.15.1 + @gsap/react 2.1.2, zustand 5.1.0, maath 0.10.8, detect-gpu 5.0.70.
- **Measured:** 232 KB Brotli for all of them together. The hero is estimated at about 280 KB of its 1 MB budget.
- **Not installed yet:** @react-three/postprocessing and drei `Text` (troika); they arrive with the feature that needs them.
- **Page security policy:** no change. Every library fits inside the feature 01 policy. Any worker, WASM, `blob:` or `data:` URL later needs its own decision.
- **GSAP stays out of the plain pages' first load:** the S3 swap, the stamp and the fades use CSS and the Web Animations API.

**D-062 · Starting and loading the universe** · 2026-12-19 · From `/speckit-plan` on feature 002 (research R4, R5, R10)
- **Before first paint,** the head script sets a provisional `data-view` (plain or universe) from `sp:view` and a cheap check, so the hero stage causes no layout shift.
- **At idle,** a small separate chunk runs the real check: WebGL2, detect-gpu with its benchmark data copied into `public/gpu-benchmarks/<version>/` by the build, and the connection. Tiers: no WebGL2 or GPU tier 0 → none; phones → low; desktop tier 1/2/3 → low/medium/high; one step lower with data saver or a slow connection (D-059).
- **With plain view remembered,** the device check doesn't run, so no universe file (scene, device check or benchmark data) is fetched (FR-021). "Enter the universe" shows from the head script's quick WebGL2 check, and runs the full check when it's clicked; if the tier is `none`, the visitor stays plain. Added after `/speckit-analyze` (I1).
- **Slow connection** = data saver on, or `effectiveType` `slow-2g` or `2g`. Browsers without the Network Information API count as not slow.
- **Real progress:** the finalize step writes `out/universe/files.json` (the universe's chunks and sizes). The loader reads those files as they stream, counting bytes for 11 segments, then imports them from the browser cache. The twelfth segment is the first frame. The build fails if the list can't be found.
- **One frame driver:** the canvas runs with `frameloop="never"`, and our loop calls `advance()` inside a `try/catch`, so every failure reaches plain view.
- **New motion tokens:** `heroLoop` (the 12 s timetable), `parallax` (depths, limits, tilt), `plainOffer` (8 s) and `pull` (1.6× and the zone).
- **`check:size`** now also fails when the hero passes 1 MB or when three.js reaches any page's first load.

**D-063 · The observatory gets antennas (O3)** · 2026-12-20 · From Diego's review of the built hero (T045), [space-hero-review.html](explorations/space-hero-review.html)
- **Decided (Diego):** the observatory stays as built (D-055). Beside it stand a radio mast with two cross-arms and a `red` light on top, and a radio dish on the hill: a `cream` toon bowl with an ink outline on a `hill` pedestal, with a tripod and a `sun` feed, aimed at the black hole like the telescope.
- **Nothing else changes on the building:** no lit slit, catwalk, railing, porthole or lamp.
- **Budget:** about 1.4k more triangles. The antenna parts are merged by material, so they add only a few draw calls.
- **Rejected:** O1 (as built: too plain); O2 (more detail on the building itself: too small to read at hero size); a 3D model file (no model files in v1, [world-3d.md](design/world-3d.md)).

**D-064 · Black hole E: the disk bends up into the arc (J1)** · 2026-12-20 · From Diego's review of the built hero (T045)
- **Decided (Diego):** the arc over the hole is no longer a separate image. The far half of the disk bends up over the hole and narrows to E's arc outline as the study draws it (its lowest point over the top of the hole, meeting the disk's outer edge at the sides), so every band runs from the disk into the arc without a break. The ink lines keep their width where the arc narrows.
- **The camera-facing image** now draws only the arc below the hole and the thin `sun` photon ring.
- **Thin, like E:** Diego asked for the arc as thin as the original design, not the wider first version of J1.
- **Why:** the separate arc spaced its bands by its own width, so at the sides they met the disk's bands at different radii and the join showed a seam.
- **Rejected:** J0 (as built, with the seam); J2 (an even ring with the disk laid over it: reads as a ringed planet).
- **Amends** D-053: the hump is now part of the disk.

**D-065 · The tagline turns on a split-flap board (T3)** · 2026-12-20 · From Diego's review of the built hero (T045)
- **Decided (Diego):** in the universe hero, the tagline is a fixed lead, "Software developer ·", and a phrase on a split-flap board, like an old departures board. Every 3 s the board flips to the next phrase: each letter flips through two random letters before it settles, 55 ms per half flap and 24 ms between neighbouring cells. Each phrase is centred on the board, with blank flaps on both sides.
- **The board:** one row of `ink` cells (0.66 em × 1.3 em, a `void` hinge line across the middle) with `cream` letters, as wide as the longest phrase. On narrow screens the letters shrink until the board fits the width; it never wraps.
- **Timing:** every 3 s, independent of the name loop (Diego's pick over flipping only while the name is whole).
- **Content:** the profile's tagline becomes a lead and a list of 1 to 6 phrases of at most 36 characters each ([content-model.md](experience/content-model.md)). Diego writes the phrases later; until then they are placeholders in brackets.
- **Plain view** shows one still line: the lead and the first phrase. Page descriptions, link previews and the terminal's `whoami` use the same still line.
- **Reduced motion** (the device setting or the site's switch): the board shows the first phrase and doesn't flip. The switch is also how a visitor stops the turning (WCAG 2.2.2), as it stops the name loop.
- **Screen readers** hear the lead and every phrase once, as one line ("Software developer: builds systems from cloud to pixels, …"). The board is hidden from them, so flips are never announced.
- **Rejected:** T0 (still), T1 (drum), T2 (roll); turning the tagline in plain view.
- **Amends** D-050: the hero block's tagline.

**D-066 · Plain view lists every tagline phrase in About (A)** · 2026-12-20 · From the analysis of the hero review changes
- **Decided (Diego):** the About section, on the home page and on `/about`, shows one line under the bio with the lead and every phrase: "Software developer · phrase · phrase · …". The plain hero keeps the still line (the lead and the first phrase).
- **Why:** with only the still line, phrases 2 to 6 could be read only in the universe, and the constitution says no content may be reachable only through 3D. The line is page text, so it shows with JavaScript off and screen readers read it.
- **Look:** bold, the lead in `sun` and the phrases in `cream`, with "·" between them. On a cream card (`/about`) the lead is `orangeInk` and the phrases `ink`: `sun` on cream fails contrast, and the art direction's contrast rule gives accents on cream their ink colour (found by the accessibility check, 2026-12-20).
- **In universe mode** the About section sits below the hero (D-057), so the line is there too.
- **Rejected:** B, every phrase in the plain hero line (2 lines on a laptop, 4 on a phone); C, treating the phrases as restatements of the Stack and Experience content.
- **Compared in** [space-tagline-plain.html](explorations/space-tagline-plain.html).
- **Amends** D-065: plain view.

**D-067 · The tagline board sits on its own line (L1)** · 2026-12-21 · From Diego's second look at the built hero (T045)
- **Decided (Diego):** in the universe hero the split-flap board sits on its own line under "Software developer": left-aligned on a laptop, centred on a phone. The lead drops its "·", since nothing is left on its line to separate.
- **One box:** from first paint the tagline is as tall as the lead's line plus a row of cells, on phones and laptops, so the swap from the still line to the board still moves nothing.
- **Unchanged:** the still line ("Software developer · first phrase", in plain view and until the universe is ready), the About line (D-066), what screen readers hear, and the timing.
- **Rejected:** L0 (as built: on a laptop the board on the lead's line); L2 (its own line, keeping the "·").
- **Compared in** [space-hero-review-2.html](explorations/space-hero-review-2.html).
- **Amends** D-065: where the board sits.

**D-068 · The telescope becomes a refractor (S1)** · 2026-12-21 · From Diego's second look at the built hero (T045)
- **Decided (Diego):** the telescope becomes a refractor: a `sun` tube with a wider dew shield at the front, `orangeInk` lips on the dew shield, two `orangeInk` cradle rings, and an `ink` focuser with an `orangeInk` eyepiece at the back. It sits a little further out of the dome so its front half shows, and it still points at the black hole and sways. No finder scope (Diego's pick).
- **Why:** the plain tube read as a stick at hero size.
- **Budget:** a few hundred more triangles; the parts are merged by material, so they add about two draw calls.
- **Rejected:** S0 (as built); S2 (a big, short tube); S3 (a spyglass in three sections); a finder scope on S1.
- **Compared in** [space-hero-review-2.html](explorations/space-hero-review-2.html).
- **Amends** D-055 (the telescope) and D-063 ("the building stays as it is": the telescope is the one change Diego asked for).

**D-069 · A narrower black hole disk (D1)** · 2026-12-21 · From Diego's third look at the built hero (T045)
- **Decided (Diego):** the disk's outer edge comes in from 4.7 to 4.2 times the hole's radius, about 15% narrower rings. The hole, the thin arc over it (D-064) and the black hole's place and size on screen stay as they are; the four bands keep their share of the disk, and the arc still meets the disk's edge at the sides.
- **Why:** the rings read too wide for the hole.
- **Rejected:** D0 (as built); D2 (about 30% narrower); D3 (about 40% narrower, the outer bands get thin).
- **Compared in** [space-hero-review-3.html](explorations/space-hero-review-3.html).
- **Amends** D-053 (black hole E's proportions).

**D-070 · The tagline is typed, not flipped (E1)** · 2026-12-21 · From Diego's third and fourth looks at the built hero (T045)
- **Decided (Diego):** the phrase under "Software developer" changes like a typewriter: it is erased back to nothing, then the next phrase is typed in, letter by letter, with a `sun` block cursor blinking after it. Each phrase stays whole for 3 s before it is erased. The letters are the site's monospace font at 700, so every letter has the same width. The line stays on its own line under the lead (D-067): left-aligned on a laptop, centred on a phone; on a narrow phone the letters shrink so the longest phrase fits one line.
- **Timing:** erase 28 ms a letter, a 180 ms pause, then type 42 ms a letter plus up to 30 ms of random unevenness.
- **Reduced motion:** the first phrase, still, and no cursor.
- **Unchanged:** what screen readers hear (the lead and every phrase once, never a letter), the still line in plain view and the About line (D-066).
- **Why:** on the split-flap board the hinge line crossed the letters, and wide letters such as W and m didn't fit their flap; Diego preferred another effect after comparing five.
- **Rejected:** E0 (the split-flap with fixed-width letters and the hinge behind them); E2 (decode); E3 (ticker); E4 (print stamp). The hinge options F0 to F3 of review 3 lapse with the board.
- **Compared in** [space-hero-review-3.html](explorations/space-hero-review-3.html) and [space-hero-review-4.html](explorations/space-hero-review-4.html).
- **Replaces** the split-flap effect of D-065 (its 3 s rhythm and the rest of D-065 stay) and the board of D-067 (the own line stays).

**D-071 · Constellations and three planets in the hero sky (B4)** · 2026-12-21 · From Diego's fourth look at the built hero (T045)
- **Decided (Diego):** the hero sky gets two placeholder constellations (a dipper and a W, faint `cream` lines between brighter stars) and three small planets in the style of the solar system's: a `teal` banded planet with `orange` and `sun` rings (the model samples' planet), a `red` planet with `orangeInk` craters, and a small `orange` planet with `sun` bands. Toon shaded with ink outlines, far away (they move like the far stars). The planets are spread across the sky (one high in the middle, one low in the middle, one on the right on a laptop), not grouped near the black hole (Diego), and everything stays clear of the name, the tagline, the black hole and "plain view" on a laptop and on a phone.
- **Why:** with stars only, the sky felt empty.
- **Placeholders:** feature 09 replaces them with the visitor's real sky: real constellations, and the real moon and planets.
- **Rejected:** B0 (stars only); B1 (constellations only); B2 (planets only); B3 (skill constellations, which stay planned for feature 09); a moon (Diego's pick).
- **Compared in** [space-hero-review-4.html](explorations/space-hero-review-4.html).

**D-072 · The hero waits for the loading screen to leave** · 2026-12-21 · From Diego's look at the built loading screen (T045)
- **Decided (Diego):** at T–00 the patch stamps and the whole loading screen (ring, countdown) fades out over 550 ms (`duration.open`). Only then do the black hole, the hero's buttons and the tagline fade in, together, over the same 550 ms. Nothing of the loading screen shows over the hero, and nothing of the hero shows under the loading screen.
- **Why:** before, the hero appeared at T–00 in one frame while the ring and "T–00" still sat over the black hole for half a second.
- **Reduced motion:** no stamp, so the hero arrives with the 250 ms fade as soon as its first frame is drawn, as before.
- **Cost:** the hero shows about half a second later than before.
- **Amends** the T–00 moment of feature 02 (FR-006).

**D-073 · Three flight cameras, switchable; a first visit starts in the high chase** · 2026-12-22 · From Diego's look at the flight study (feature 03)
- **Decided (Diego):** the flight has three camera views, and the visitor switches between them with a camera button in the HUD or the `C` key, in the order top-down → chase → high chase:
  - **C1 top-down:** high above the ship, tilted about 20°, north always up (the site mock's view);
  - **C2 chase:** close behind and above the ship, turning with it (the feature doc's camera);
  - **C3 high chase:** behind the ship and turning with it, but high up (about 50°), so the orbits and the next destinations stay in view.
- All three follow the ship with damping and pull back as it speeds up. A switch glides to the new view; with reduced motion it cuts. A short note names the new view, and the button's label says which view is on.
- **First visit:** C3. **Remembered:** the last view the visitor picked, on their device only (`localStorage`, `sp:camera`); it never leaves the browser.
- **Why:** Diego wanted all three after flying them. C3 shows the map and turns with the ship, so the keys feel natural from the first flight.
- **Rejected:** one fixed camera (C1, C2 or C3 alone).
- **Compared in** [space-flight-study.html](explorations/space-flight-study.html).
- **Amends** feature 03's "chase camera behind and above".

**D-074 · Phone flight: touch to steer (P4)** · 2026-12-22 · From Diego's look at the flight study (feature 03)
- **Decided (Diego):** on phones there is no joystick. Holding a finger on the sky turns the ship toward that point and flies there; letting go makes it coast and slow down. **Boost** (bottom-left, held) and **Land** (bottom-right, shown only in range of a destination) are round buttons of at least 44 px. The Autopilot button sits top-left, and the autopilot opens as a bottom sheet the first time.
- Steering aims at the point under the finger on the system's plane, so it works the same in all three camera views (D-073).
- **Why:** it is the simplest to learn on a touch screen and needs no fixed control on the scene.
- **Rejected:** P1 (the drafts' joystick and Land, boost at the stick's rim); P2 (the feature doc's joystick, Boost and Land); P3 (a strip of destinations with a small joystick and Land).
- **Still open (feature 03 clarify):** what a short tap on a destination does on a phone (the journey says a first tap shows its label and a second lands).
- **Compared in** [space-flight-study.html](explorations/space-flight-study.html).
- **Settles** D-052's open phone controls (drafts screen 09) and **replaces** the joystick in the feature doc, `design/components.md` and `experience/journey.md`.

**D-075 · Flight happens at `/system`** · 2026-12-22 · From `/speckit-clarify` on feature 003
- **Decided (Diego):** after the warp the address becomes `/system` ("free flight without a card", `concept-and-map.md`) and the system fills the screen. The autopilot is everyone's list of destinations, keyboard and screen-reader visitors included. Back or the Observatory button returns to `/`, with the hero and the plain sections below it.
- **Opening `/system` directly** stays the plain map page with "Enter the universe" until feature 04 adds direct links into the universe.
- **Why:** the docs already name `/system` as free flight, so Back returns to the hero by itself, and feature 04's destination addresses follow the same pattern.
- **Rejected:** staying at `/` with the sections hidden while flying (Back would need an extra history step); staying at `/` with the system as the first screen and the sections below it (scrolling and touch steering would share the screen).
- **Settles** what D-057 left to feature 03.

**D-076 · Land opens the plain page until feature 04** · 2026-12-22 · From `/speckit-clarify` on feature 003
- **Decided (Diego):** until feature 04 brings landing and cards, Land (E, or the Land button on a phone) opens that destination's plain page with the S3 poster swap, without changing the remembered view choice. "Enter the universe" on that page brings the visitor back to the hero.
- **Why:** it keeps every destination's content one press away from the flight, like feature 02's stand-ins (D-056); feature 04 swaps in the real landing.
- **Rejected:** a land prompt only after the autopilot; no Land at all until feature 04.

**D-077 · On a phone, a quick tap on a destination starts the autopilot** · 2026-12-22 · From `/speckit-clarify` on feature 003
- **Decided (Diego):** with touch steering (D-074), a quick tap on a destination (short, without moving) starts the autopilot to it, as a click does on a laptop; holding steers. A flight key, steering or Boost during an autopilot flight stops it and hands the ship back where it is, on phones and laptops.
- **Why:** one tap to travel matches the laptop, and the autopilot is the phone's main way to travel; handing control back makes a stray tap harmless.
- **Rejected:** a first tap that shows the name with a "Fly here" button (two taps); taps that do nothing special.
- **Changes** the journey's "first tap on a planet shows its label; a second tap lands" for feature 03; feature 04 decides landing by tap.

**D-078 · Planets keep orbiting during flight, from the same layout every visit** · 2026-12-22 · From `/speckit-clarify` on feature 003
- **Decided (Diego):** the planets, the station and the belt keep moving along their orbits while the visitor flies: the innermost planet takes about 2 minutes per orbit and each one further out takes longer. Every visit starts from the same layout. The autopilot follows a moving planet. With reduced motion the orbits continue very slowly, since they show position (`motion.md`).
- **Why:** the feature doc's default and what Diego flew in the flight study; a planet barely moves during a 2–3 s autopilot flight, and the fixed start keeps visits and tests predictable.
- **Rejected:** fixed planets that only spin in place; a layout set by the clock on each visit.

**D-079 · Planar flight** · 2026-12-22 · From `/speckit-clarify` on feature 003
- **Decided (Diego):** the ship flies only across the plane the planets orbit on: thrust, brake, turn and boost, banking into turns. Its height never changes, and the cameras look down at the plane. The models stay fully 3D.
- **Why:** the feature doc's default; touch steering (D-074) aims at a point on that plane, and the three cameras (D-073) were picked for it.
- **Rejected:** full 3D flight with climb and dive; planar flight that rises over obstacles by itself.

**D-080 · How flight is built** · 2026-12-22 · From `/speckit-plan` on feature 003
- **Decided (Diego approved the plan):**
  - The System scene is its own chunk (marker `sp:system-entry`), reached only by a dynamic `import()` from the universe entry. The entry imports it while the browser is idle once the hero is ready, keeps the promise, and Launch awaits it. The build lists its files as a `system` group in `universe/files.json`; `pnpm check:size` adds a whole-world line (hero + System, 4 MB) and fails if a System chunk lands in the hero's list.
  - One frame driver for the canvas (feature 02's driver moved up into the universe component). Scenes register their frame with it; it also draws the warp. One scene is mounted at a time, swapped early in the warp behind its wash; the reveal waits for the new scene's first frame.
  - A journey store (`src/state/journey-store.ts`, vanilla zustand) holds the rare values: scene, phase, camera view, autopilot, in range, last destination, hints. Per-frame flight state lives in plain objects owned by the System scene, never in React state.
  - Flight, steering, the autopilot path, the cameras, orbits, the world layout and the warp timetable are pure functions, unit-tested. The frame driver steps them; GSAP supplies the token easings (`parseEase`).
  - A destination's id is its plain page's path (`/about`, `/projects/<slug>`, `/dev/null`, …).
- **Why:** keeps the hero chunk small, keeps "one frame driver" (D-062) across the warp, makes flight deterministic under the test clock, and carries ids straight into feature 04.
- **Rejected:** the System inside the hero chunk; a second animation loop for the warp; GSAP tweens chasing moving planets; slug-style ids.
- **Changes** architecture.md (loading step 3, state, stage driver), stack.md (GSAP row), world-3d.md (autopilot paths) and the r3f-scene skill.

**D-081 · Flight and the address** · 2026-12-22 · From `/speckit-plan` on feature 003
- **Decided (Diego approved the plan):** the journey decides the scene and the address follows it (all rules in `specs/003-launch-and-flight/contracts/flight-routes.md`):
  - Launch and Continue flight push `/system` at the warp's swap point.
  - The address becoming `/` while the System shows (Back, the Observatory button, a link) plays the return. The Observatory button goes back in history when this visit launched from the hero, otherwise it pushes `/`.
  - Land (until feature 04) and Terminal in the HUD (until feature 05) **park** the flight: the layer hides and pauses, nothing unmounts, and Back to `/system` resumes it. Arriving at `/` while parked swaps the scenes while hidden.
  - Arriving at `/system` while the Observatory is the scene (a first load, Forward after a return, the hero's Terminal stand-in, a link) shows the plain map page, as feature 02.
- **Why:** one source of truth avoids loops between the router and the world, Back always means "back", and stand-in pages stay real HTML.
- **Rejected:** launching whenever the address becomes `/system` (surprise warps from links and Forward); a `#map` hash for the Terminal stand-in.

**D-082 · The flight's DOM, controls and tokens** · 2026-12-22 · From `/speckit-plan` on feature 003
- **Decided (Diego approved the plan):**
  - The HUD, the autopilot and the flight area render outside the `aria-hidden` universe layer; the canvases and the on-screen labels stay hidden (the autopilot is their accessible list).
  - While flying, the plain page under the flight (header, `main`, footer) is `inert`, and the skip link targets the flight area.
  - Flight keys act only while the focusable flight area has focus (WCAG 2.1.4).
  - One pointer path for mouse and touch: a press shorter than 180 ms that moves less than 8 px is a tap (on a destination it starts the autopilot); anything else steers. A finger steers from touch-down, a mouse after 180 ms. Destination tap areas are at least 22 px in radius.
  - The warp is the flight study's drawing on a 2D canvas, 3 s in all, with the camera tilting up while the wash rises; the return takes 1.4 s.
  - New motion tokens: `warp`, `flight`, `autopilot`, `cameras`, `orbits` (inner period 120 s, reduced-motion factor), `touch`, `ambient`, `duration.warpReturn`, `duration.warpFlash`. World distances stay in code.
- **Why:** WCAG 2.2 AA with a scene in front of the page, the study's tuning kept as tokens, and taps that never jerk the ship.
- **Rejected:** keys listening on the whole page; a joystick (D-074); hard-coded flight numbers.

**D-083 · Landing, the start point and the autopilot keys** · 2026-12-23 · From the final reviews of feature 003
- **Decided (Diego picked the recommended options):**
  - **The start point** moves about one unit outward (z 10.5), outside every destination's range, so nothing is in range until the visitor flies somewhere.
  - **After an autopilot arrival** the ship keeps pace with the destination along its orbit until the visitor steers, boosts or picks another destination, so the land prompt stays.
  - **Land is a button on every device:** the prompt shows "Land (E)" on a laptop (still E from the keyboard) and the round Land button on a phone.
  - **F with the autopilot open** moves focus into it instead of closing it; **Esc** on the flight area closes an open autopilot.
- **Why:** WCAG 2.2 AA from the accessibility and code reviews: a prompt that expires on its own (2.2.1), a single-letter key as the only way to land (2.1.1), and an announced "press F" that closed the menu on the first flight. The start point sat inside the ring's range with no prompt.
- **Rejected:** offering the ring's prompt at the start (it would overwrite the remembered destination); keeping "E to land" as text only; matching F, E and C by the typed letter for other keyboard layouts, and a tap-to-toggle Boost for screen readers (both left for later).

## The real solar system

**D-084 · The solar system is the real one (direction A)** · 2026-12-23 · From Diego's look at the landing study (feature 04)
- **Decided (Diego):** the playable system follows what we know about astronomy. The eight planets and Pluto sit in their real order on their real ellipses, with their real moons, rings and tilts: Jupiter's four big moons, Saturn's rings and Titan, Uranus on its side, Triton going backwards around Neptune, Mars with its two small moons and ice caps, Pluto with its heart. The hero stays a cartoon.
- **Standing rule:** when something doesn't fit real astronomy, ask Diego before building it.
- **Bent on purpose, so the system stays flyable** (Diego: sizes and scales can vary, as long as it makes sense):
  - **Distance:** a log scale, `7 + 14.5 · ln(a / 0.2 AU)` world units; the order is real and the outer system is squeezed most.
  - **Size:** one rule, `(radius ÷ Earth's radius)^0.4`, so the ranking is real but the giants and the sun are shrunk. The Moon is drawn 30% under that, so Earth stays the centre of home.
  - Moon and spacecraft orbits are drawn much closer than real.
  - Everything sits on one plane, since the flight is planar (D-079); the station's and the satellites' orbits keep their real tilt.
  - The rocket is about Earth's size and the spacecraft are enlarged; at true size they would be invisible.
- **Why:** Diego: "I want the project to have consistency, following what we know about astronomy." The made-up system put satellites around the sun.
- **Rejected:** feature 03's made-up poster system (satellites around the sun, a relay beacon, a nebula inside the system); even spacing like a classroom poster; true scale.
- **Compared in** [space-landing-study.html](explorations/space-landing-study.html) (made-up system) and [space-real-system-study.html](explorations/space-real-system-study.html).
- **Supersedes** the map in `concept-and-map.md` and the layout in `world-3d.md`. Feature 04 rebuilds feature 03's world (D-088).

**D-085 · Time in the real system: two clocks, today's positions** · 2026-12-23 · From Diego's look at the real system study
- **Decided (Diego):**
  - **Two clocks.** The planets keep their real speed ratios on a planet clock: Mercury takes 2 minutes an orbit (D-078), a year on Earth about 8 minutes, and Neptune barely moves. Everything near a planet (moons, the station, the satellites, cloud drift) runs on a slower local clock: the station circles Earth in about 40 s and a day on Earth lasts about 10 minutes. So a day on Earth lasts longer than its year, which Diego accepted.
  - **Today's positions.** Every planet starts where it really is on the visit's date (from its mean orbit, within about a degree), Earth's day and night match the real time of day (UTC), and the Moon shows today's phase.
- **Why:** visible motion on both scales; positions that are real, which also suits the real-time sky of feature 09.
- **Rejected:** one clock (true proportions, but the planets barely move during a visit); the same layout on every visit.
- **Supersedes** D-078's "every visit starts from the same layout". Tests set the clock themselves.

**D-086 · What lives where in the real system** · 2026-12-23 · From Diego's look at the real system study
- **Decided (Diego):**
  - **About:** the sun, as before.
  - **Earth is home, and Contact:** landing on Earth opens the Contact card. Earth shows real continents (Natural Earth 110 m), polar ice, deserts, clouds and city lights on the night side. No Observatory and no dish on Earth: the Observatory is the hero's.
  - **Experience:** the space station in low Earth orbit, inclined 51.6° like the ISS; its docked modules are the roles.
  - **Stack:** six satellites around Earth, one per stack category (language, frontend, backend, infra, data, tools), two in each of three planes at 55° like Galileo's. The card still lists every tool.
  - **The Moon:** real maria and bright rayed craters, one face always to Earth, today's phase.
  - **Projects are missions.** The newest goes nearest home: the Moon, Venus, Mars, Mercury, Jupiter, Saturn (Uranus and Neptune take a seventh and eighth). Scope sets the craft: **S** a flyby on its bent path, **M** an orbiter, **L** a lander; on a gas giant, L is an orbiter that drops an entry probe, like Galileo. Sub-features become the craft's **instruments** (the content field `moons` becomes `instruments`), listed on the card.
  - **Experiments:** named asteroids in the main belt between Mars and Jupiter. The Kuiper belt past Neptune is scenery.
  - **Extras:** probes leaving the system, past the Kuiper belt.
  - **Now:** a comet passing through on a long ellipse, falling toward the sun, with a green coma and its dust and ion tails pointing away from the sun. The card's title is "Passing through" (replaces D-050's "The nursery"). How the now items show in 3D is for feature 07.
  - **/dev/null:** the black hole, drawn far beyond the system in the real direction of the galactic centre. The real one is 26,000 light-years away and invisible; Diego accepted this as a cartoon allowance, like the hero. Feature 06 adds the trip there.
  - **Planet 404 is Planet Nine:** the planet astronomers predict far beyond the Kuiper belt and have never found, literally "404, not found". It sits just past the soft edge of the system; the rest of feature 11 stays.
  - **Scenery for now:** Uranus, Neptune and Pluto show a short note when clicked and aren't in the autopilot.
  - **The flight starts at home:** beside Earth, outside every land range, facing the sun (amends D-083's start point).
- **Why:** every object maps to something real; Earth as home keeps Contact one step from the start.
- **Rejected:** Contact as a ground dish on Earth (picked first, removed after the look) or as a relay satellite; 17 satellites, one per tool, or 7, one per core tool; a nebula and a black hole inside the system; a made-up Planet 404; dropping the sub-features.

**D-087 · Landing framing: F1, the destination on the left** · 2026-12-23 · From Diego's look at the landing study
- **Decided (Diego):** landing swoops the camera close; the destination fills the left of the screen and slowly turns, and the card floats on the right (C1 iris). On a phone the destination sits above the sheet (C2). Small bodies such as the Moon are framed closer; Earth is framed from its sunlit side, turned aside when the Moon would sit in front of the camera.
- **Why:** landing should feel like arriving, and the close view shows each model best; F2 would put the card where the autopilot list opens.
- **Rejected:** F2 (destination right, card left); F3 (pulled back, smaller).
- **Compared in** [space-landing-study.html](explorations/space-landing-study.html).

**D-088 · Feature 04 rebuilds the world first** · 2026-12-23 · From Diego
- **Decided (Diego):** feature 04 keeps its number and branch. Its first user story replaces feature 03's made-up system with the real one, and Diego flies it on the preview before landing and the cards are built. Features 05 to 12 keep their numbers.
- **Why:** no renumbering; landing and framing depend on the real bodies; Spec Kit's review after each story gives the checkpoint.
- **Rejected:** a separate feature for the real system.

**D-089 · Picking a destination lands there** · 2026-12-23 · From `/speckit-clarify` on feature 004
- **Decided (Diego):** an autopilot pick, a click on a destination and Continue flight fly there and land by themselves. E and Land are for flying there by hand. Steering during the flight hands the ship back, and then nothing lands by itself.
- **On a phone** the first tap on a destination shows its label and the second flies there and lands, as in the landing study.
- **Why:** picking a place already says "take me there"; a second press adds a step without a choice.
- **Rejected:** stopping beside the destination with the Land prompt, as in feature 03; landing only for autopilot picks.
- **Supersedes** D-077's single tap; amends D-083 (the ship keeps pace with the destination, now after a take-off).

**D-090 · /dev/null opens its plain page until feature 06** · 2026-12-23 · From `/speckit-clarify` on feature 004
- **Decided (Diego):** the black hole now sits far outside the system (D-086), so until feature 06 adds the trip, choosing `/dev/null` in the autopilot opens its plain page with the S3 poster swap, without changing the remembered view choice. Back returns to the flight. Clicking the black hole only shows a short note.
- **Why:** the content stays one pick away, like the earlier stand-ins (D-056, D-076).
- **Rejected:** only a note; leaving it out of the autopilot; zooming to a simple card, which builds part of feature 06 early.

**D-091 · A shared link shows its plain page first, then prints in** · 2026-12-23 · From `/speckit-clarify` on feature 004
- **Decided (Diego):** opening a destination's address shows its plain page, readable at once, with no loading screen. When the scene is ready it prints in over the page (S4) with the card open. If the visitor has already scrolled or pressed something, the page stays and offers "Enter the universe".
- **Why:** the content is there at once, which protects the 2-second budget on phones, and nobody is interrupted while reading.
- **Rejected:** the loading patch and countdown, as on the home page; staying plain until the visitor asks for the 3D.

**D-092 · Links followed while reading stay plain** · 2026-12-23 · From `/speckit-clarify` on feature 004
- **Decided (Diego):** a link in the home page's plain sections, or on any plain page, opens the plain page, with "Enter the universe" on offer to arrive at that destination in space. Back returns to the same spot. Opening an address directly still starts the 3D (D-091).
- **Why:** someone who scrolled past the 3D is reading; arriving in space would send Back to the top of the hero and lose their place.
- **Rejected:** arriving at the destination in space; an extra "See it in space" link on each tile.

**D-093 · List addresses keep forwarding to the home page** · 2026-12-23 · From `/speckit-clarify` on feature 004
- **Decided (Diego):** `/projects`, `/experiments` and `/extras` keep jumping to that section of the home page on every device.
- **Why:** it shows the list at once, works without scripting, and few people type these addresses.
- **Rejected:** free flight with the autopilot open on that group (the feature doc's earlier default); real list pages.

**D-094 · How the real system is drawn** · 2026-12-23 · From `/speckit-plan` on feature 004
- **Decided (Diego approved the plan):**
  - **Paint grids.** Painted bodies are low-poly spheres whose toon material reads its colours from a small table built in code from palette tokens, one cell per patch of surface, never smoothed (at most 144×72 cells). Craft, moons, satellites and rocks are instanced. The whole scene stays at **80 objects and 140k triangles** at most on every tier.
  - **Reading of constitution IV:** "small generated ramp textures are allowed" covers paint grids too, because they are generated, small and hold no picture file. The constitution's text doesn't change; image and model files stay forbidden.
  - **Earth's continents** are a 144×72 land map kept as text in the code (0.5 KB compressed), made once by `scripts/earth-land.ts` from Natural Earth's 1:110m outline and credited in the colophon.
  - **Positions** come from the published orbital elements as pure functions, with no library. Against NASA JPL Horizons on five dates from 2010 to 2050 the planets are at most 0.23° off, Pluto 1.3°, and the Moon's phase 0.2 days.
  - **Time:** the device's date is read once, when the System mounts; everything after is time flown × rate (D-085). Near Earth, angles are measured from the sun's direction, so the Moon's phase and the time of day stay right for the whole visit.
- **Why:** the study was at the edge of the budget (145k triangles at the start). The same view now takes 84k and looks the same.
- **Rejected:** coarser spheres coloured per triangle (blockier coasts); the `world-atlas` and `topojson-client` packages; `astronomy-engine` for the System (it stays planned for feature 09).

**D-095 · Landing, cards and the address** · 2026-12-23 · From `/speckit-plan` on feature 004
- **Decided (Diego approved the plan):** all rules are in `specs/004-landing-and-cards/contracts/routes.md`, which replaces feature 03's flight-routes.md.
  - The journey gets four phases: `printing`, `landing`, `landed`, `takingOff`. When Back and Forward are pressed quickly, only the last place asked for counts.
  - When the journey settles, the address follows. The destination's page is pushed **when the card opens**, so a landing called off leaves nothing in the history. Take-off goes back to the `/system` behind the card when the landing began in free flight; otherwise it replaces the card's address with `/system`.
  - The landing is a pure timetable stepped by the stage driver (2.2 s in, 1.3 s out), not a GSAP timeline.
  - Cards are the plain pages' own components in a modal dialog, loaded with the System's code. Formatted text adds 30 KB: the whole world is about 310 KB of 4 MB.
  - The start of a landing is announced ("Landing at [name]"); when the card opens, focus on its heading reads the rest.
- **Accepted:** after going back to a card and taking off from it, one Back press can appear to do nothing. The browser feature that would avoid it is missing on many phones.
- **Why:** real page changes keep the title and the failure path right, and one component can't show two different texts.
- **Rejected:** `history.pushState` without the page; always pushing `/system` on take-off (Back would land on the closed card); marking history entries, which Next.js drops.
- **Supersedes** D-081's rule for Land and its rules file; amends D-018 for landings.

**D-096 · Arriving by address** · 2026-12-23 · From `/speckit-plan` on feature 004
- **Decided (Diego approved the plan):**
  - On a destination's address or `/system`, the universe loads invisibly behind the page, with the System as its first scene; the hero's scene is never built. When it has drawn, S4 prints it over the page through growing dots.
  - Using the page keeps the page: a scroll, a press or a key before S4 starts, noted from the first moment by the head script, or a scroll position restored by a reload.
  - **After 8 seconds of loading the page stays too**, and offers "Enter the universe".
  - "Enter the universe" on these pages loads in place: the page stays readable while the button counts up, then S4 plays at that destination. "Try again" also stays on the address.
  - When a visit began by an address, the Observatory button reads "Start from the beginning".
- **Why:** nobody is interrupted while reading, and a slow phone never swaps the page late. Eight seconds is what the hero's loading screen already waits before offering plain view.
- **Rejected:** no time limit; a full wash of night colour before the dots, as in the study, because the text would vanish at once.
- **Amends** D-091 (the 8 seconds). **No new dependency and no page policy change** in D-094 to D-096.

**D-097 · Fixes from the analysis of feature 004** · 2026-12-23 · From `/speckit-analyze` on feature 004
- **Decided (Diego took the recommended options):**
  - **The start is clear on every date.** The fixed spot beside Earth fell inside Mars's land range on 311 days in 20 years (next 11 February to 7 March 2027) and inside Mars itself on 16. When the usual spot isn't clear, the ship starts at the nearest clear one around Earth, in steps of 15°. Checked for every day of 20 years: there always is one, at most 60° away.
  - **Stack:** the plain Stack page also groups by category inside each star type, so the page and the card match.
  - **While a card is open:** Autopilot and Camera are disabled, and Boost, the prompt and the hints are hidden. Observatory, Terminal and Plain view keep working, and close the card first.
  - **"Start from the beginning"** is written out on a laptop. On a phone the button shows the patch and "Start".
  - **The comet is made up,** and the colophon says so: its path is the same on every visit, always 1.4 years before it reaches the sun.
  - **Arriving by a shared link counts as a landing.** The first flight's help then shows after the first take-off.
- **Why:** everything else in the system is real, so what isn't must be said (D-084); the start must hold on any day; a card and its page must not differ.
- **Rejected:** a start spot fixed further out (Mars moves through any one spot); category labels only on the card.
- **Amends** D-086 (the start point) and D-096 (the button's text).

**D-098 · At the station, the ship rests beside Earth** · 2026-12-23 · From building feature 004's real system
- **Decided (Diego approved):** after arriving at the station the ship stays beside Earth, moving along with Earth, while the station goes around. The land prompt stays until the visitor steers, boosts or picks another destination. Everywhere else the ship still keeps pace with its destination (D-083).
- **Why:** the station circles Earth every 40 seconds (D-085). Keeping pace would carry the ship through Earth or the Moon on every orbit, and keep turning the chase view.
- **Rejected:** a fixed offset from the station (it crosses Earth); swinging around Earth with the station (it crosses the Moon).
- **Amends** D-083 (keeping pace after an arrival).

**D-099 · At 400 % zoom, the card covers the whole screen** · 2026-12-24 · From feature 004's final accessibility review
- **Decided (Diego approved):** on a narrow screen under 352 px high, which is what 400 % zoom leaves, the bottom sheet also covers the HUD bar and drops its drag handle. Take off, Share and Plain view are in the card. Every larger screen keeps the bar in view.
- **Why:** under the bar almost no room was left to read the card (WCAG 1.4.10 asks for 400 % zoom).
- **Amends** D-097 (the HUD while landed), only at that size.

## The terminal

**D-100 · In the terminal, `cat` reads and `open` travels (T1)** · 2026-12-25 · Picked by Diego in [space-terminal-console-study.html](explorations/space-terminal-console-study.html)
- **Decided:** `cat <name>` prints the content as text and stays in the terminal. `open <name>` powers the console off, then the ship flies there, lands and the card opens. From the hero, `open` crossfades into the system and lands, without the warp. Over a plain page, `open` goes to that page. A phone does the same.
- **Why:** the card and the console would cover each other, and the same text would show twice. Each verb now has one meaning.
- **Rejected:** T2, the console stays and prints while the ship lands behind it; T3, a small console beside the card (laptop only).
- **Replaces** "`open`/`cat` both print and land" in feature 05, and its default for plain view (print the text and offer a link).

**D-101 · The terminal's size: S2 on a laptop, P2 on a phone** · 2026-12-25 · Picked by Diego in the same study
- **Decided:** on a laptop the T4 console (D-014) is 800 px wide with a 430 px high screen and 21 px letters: 16 lines of about 80 characters. On a phone it is only the amber screen, edge to edge and full height: the name plate and Off at the top, then the text, one row of command chips that slides sideways, a thin strip with the DATA lamps, and the phone's keyboard.
- **Long text** stays at its first line. "MORE" shows there is more; Space on an empty line, PageDown, the wheel or a finger moves on.
- **Why:** a project takes about 26 lines; the first drawing showed 7. A phone has no room to spare for the housing.
- **Rejected:** S1, 540 px as first drawn; P1, the whole console above the keyboard; P3, big command keys before the keyboard.

**D-102 · The terminal's drawings: a turning black hole and big letters (L3, M2)** · 2026-12-25 · Picked by Diego in the same study
- **Decided:** `plot` prints the shaded black hole and its disk turns for six seconds; it stays still under reduced motion. `patch` prints DIEGO✦ in big letters, with the year and "software developer" under it; the boot log prints it too. A drawing is never wider than the screen.
- **Rejected:** L1, always still; L2, a line drawing; M1, the round patch.

**D-103 · In the terminal, `cd` only changes the folder** · 2026-12-25 · Confirmed by Diego after the terminal study
- **Decided:** `cd` never moves the ship or changes the page. Only `open` travels (D-100).
- **Why:** a folder such as `projects` isn't a place in the real solar system (D-084), and a real shell's `cd` does nothing else.
- **Replaces** "in the universe, the autopilot flies there" in feature 05.

**D-104 · Closing the terminal, with Back too, leaves everything as it was** · 2026-12-25 · From `/speckit-clarify` on feature 005
- **Decided (Diego):** while the terminal is open, the browser's Back button or the phone's back swipe closes it and does nothing else, on phones and laptops. The address never changes, and once the terminal is closed, Back leads where it led before. A card that was open steps aside and comes back where the visitor was reading it.
- **Why:** on a phone the terminal fills the screen, so Back is how many people will leave it; one swipe shouldn't also lose the place behind it. Back on a card already takes off instead of leaving the site.
- **Rejected:** Back acting on what is behind the terminal; closing it with Back on phones only.
- **Replaces** "Terminal closes the card first" in D-097.

**D-105 · Every plain page has a `>_` button in its header** · 2026-12-25 · From `/speckit-clarify` on feature 005
- **Decided (Diego):** "`>_` Terminal" on a laptop, only the icon on a phone.
- **Why:** the terminal works over plain pages, and without a button nothing there opens it by touch.
- **Rejected:** a button in the footer (few would find it); only the keyboard shortcut.
- **Amends** D-042 (the header's links).

**D-106 · The terminal's shortcut is Ctrl + backtick, and the backtick alone in flight** · 2026-12-25 · From `/speckit-clarify` on feature 005
- **Decided (Diego):** Ctrl + backtick opens and closes the terminal everywhere. The backtick alone opens it only while the flight area has the focus, like F, E and C.
- **Why:** WCAG 2.1.4 doesn't allow a single-key shortcut on every page unless it can be turned off. Ctrl + backtick is what VS Code uses for its terminal, so developers know it.
- **Rejected:** the backtick alone everywhere with a switch in the footer; Ctrl + backtick only; no shortcut.
- **Replaces** the backtick alone everywhere (feature 05, the key table in quality.md).

**D-107 · On a phone, the keyboard opens only when the command line is tapped** · 2026-12-25 · From `/speckit-clarify` on feature 005
- **Decided (Diego):** the terminal opens with the phone's keyboard closed. Tapping the command line opens it; tapping a chip never does.
- **Why:** the chips open, read and travel without typing, and the text gets the whole screen. It also behaves the same on every phone: iPhones often don't let a page open the keyboard by itself after loading something.
- **Rejected:** the keyboard open from the start, as the study drew it. The layout stays P2 (D-101).

**D-108 · Tab completion is in the first version of the terminal** · 2026-12-25 · From `/speckit-clarify` on feature 005
- **Decided (Diego):** Tab completes commands, folders and names; with several matches it completes the common part, and a second Tab lists them. On an empty command line Tab moves the focus, as everywhere else.
- **Why:** developers press Tab within seconds, and it is little work.
- **Rejected:** completing only a single match; leaving it for later.

**D-109 · The terminal's screen may use amber, a glow and scan lines** · 2026-12-25 · From `/speckit-plan` on feature 005
- **Decided (Diego approved the plan):** an exception to "no colours outside P1" and to constitution II's "no glow or gloss", for the terminal's screen and its lamps only.
  - Glass `#170e03`; text `#ffb347`, bright `#ffe2a8`, dim `#e0a54e`; housing shade `#dccca6`; unlit lamp `#7d3a10`; a soft glow, scan lines and a darker edge.
  - The values live in `tokens/terminal.json`, and only the terminal loads them.
  - Text keeps 4.5:1 also where a scan line crosses a letter. The dim amber is slightly lighter than in the study (`#d79a45`), which fell to 4.3:1 there.
- **Why:** it is the console Diego picked twice from renders (D-014, D-101), and a glowing screen is what makes it a 1970s monitor. The constitution's text doesn't change: it allows exceptions recorded with a plan.
- **Rejected:** P1's `sun` on `void` without a glow (readable, but not the picked look); adding the ambers to P1 (then the whole site could use them).

**D-110 · How the terminal sits on top of the site** · 2026-12-25 · From `/speckit-plan` on feature 005
- **Decided (Diego approved the plan):** all rules are in `specs/005-terminal/contracts/overlay.md`.
  - Opening adds **one history step at the same address**, so Back closes the terminal and nothing else. Closing any other way removes the step first. Tried in a browser on a plain page, in flight and on a card: feature 004's address rules hold.
  - The console is the browser's own modal dialog. While it is open the 3D stops drawing and the journey doesn't change; an open card turns invisible and keeps its place.
  - `open` removes the history step and then travels the ways that exist: Continue flight's crossfade from the hero, an autopilot pick in flight, Next mission's take-off from a card, a plain link on a page.
- **Accepted:** after closing, Forward does nothing; and opening the terminal forgets any page Forward could have reached, as following a link does.
- **Rejected:** an address of its own (D-104 says it doesn't change); parking the flight as the stand-in did (it hides the scene, and the address rules act on it).
- **Ends** the Terminal stand-ins of D-056 and D-081. **Replaces** rule 14 of feature 004's routes.md.

**D-111 · How the terminal is built** · 2026-12-25 · From `/speckit-plan` on feature 005
- **Decided (Diego approved the plan):**
  - One script, one stylesheet and one font, downloaded on the first press: at most 60 KB (about 36 KB expected), and nothing before it. `pnpm check:size` enforces both.
  - `cat` is built from the same content and labels as the cards. A small Markdown reader of our own replaces `react-markdown` there (30 KB); tests compare it with the library, and every place with its plain page.
  - The browser wraps the text. Our code decides columns, drawings, "MORE" and the reading place, and only that part has unit tests.
  - **VT323** (Google Fonts version 18, Latin, 17.9 KB) is in the repo with its SIL OFL 1.1 licence, and credited in the colophon.
- **Why:** whole sentences for screen readers, and text that wraps again by itself on a resize. No new library and no page policy change.
- **Rejected:** `next/font` (its rules would load on every page); the `@fontsource/vt323` package (a dependency for one file that never changes); shipping `react-markdown`.

**D-112 · Fixes from the analysis of feature 005** · 2026-12-25 · From `/speckit-analyze` on feature 005
- **Decided (Diego):**
  - The page behind the terminal neither scrolls nor shifts while it is open.
  - When `open` closes the console, everything behind it stays paused until the trip starts. Otherwise an autopilot flight about to arrive could land first, and `open` would be ignored.
  - On a phone with very little height left (on its side with the keyboard open), Off sits at the end of the command line's row instead of at the top, so three lines of text fit.
  - The shortcut ignores AltGr, which some browsers report as Ctrl + Alt, so typing a backtick never closes the terminal. Where the backtick is a dead key, the shortcut is the key left of 1.
  - Reopening while it closes waits until the first history step is gone.
- **Accepted:** in the universe view, below the hero, there is no `>_` button on screen. The hero's button is a scroll away, and the shortcut works.
- **Amends** D-101 (Off on a short phone screen), D-106 (AltGr and dead keys) and D-110 (the pause).

**D-113 · "Enter" on phones** · 2026-12-25 · From the first browser run of feature 005
- **Problem:** with the `>_` button (D-105), the plain header no longer fits on one row at 360 to 390 px. "Enter the universe" arrives a moment after the page, so it started a second row and pushed the page down by 52 px.
- **Decided (Diego):** under 760 px the button shows only "Enter", as the flight's button shows "Start" (D-097). Laptops show "Enter the universe", and screen readers hear it everywhere.
- **Follows from it:** while it loads behind a page, a phone shows only the count ("45%"). Screen readers still hear "Entering… press to stop".

**D-114 · Lines of text on small phones** · 2026-12-26 · From `/speckit-converge` on feature 005
- **Problem:** the spec promised at least 18 lines on any phone in portrait, or 10 with its keyboard open. That holds at a Pixel 7's size (29 and 16), but not on smaller phones: about 16 on an iPhone SE, and about 5 or 6 with the keyboard on an iPhone.
- **Decided (Diego):** at least 15 lines on a phone in portrait, or 5 with its keyboard open. The layout stays P2 (D-101).
- **Why:** the chips need no keyboard, and long text scrolls with "MORE".
- **Measured at** an iPhone SE's width, 375 px, with 553 px of height and 300 px above the keyboard. Real keyboards differ in height, and tests can't open one.
- **Rejected:** hiding the name plate and the lamp strip above the keyboard. It gains about 3 lines, so an iPhone would still miss 10.

**D-115 · "Enter" on tablets too** · 2026-12-26 · From the CI runs of feature 005
- **Problem:** with a wide system font, as on Linux, the plain header needs about 780 px for its links and both buttons. Between 760 and about 830 px, "Enter the universe" dropped to a second row.
- **Decided (Diego):** the button shows only "Enter" under 900 px, not only under 760 px. Phones and laptops look the same as before, and screen readers still hear "Enter the universe" everywhere.
- **Follows from it:** while it loads behind a page, a tablet shows only the count, as a phone does.
- **Amends** D-113.

## /dev/null

**D-116 · The trip, the stream and feeding the void (W1, V2, E2, K1, P2)** · 2026-12-26 · Picked by Diego in [space-dev-null-study.html](explorations/space-dev-null-study.html)
- **Decided (Diego):**
  - **W1 trip:** the launch warp's streaks again, in 2 seconds instead of 3, between the solar system and the black hole.
  - **V2 stream:** old commits and abandoned projects drift in level and readable, and break up letter by letter at the disk's edge.
  - **E2 feeding:** a fed text stays one line and is slurped in like a noodle, from its front end. It is no longer eaten letter by letter.
  - **K1 phone:** the keyboard closes after each text and the sheet comes back, so the effect can be seen.
  - **P2 plain page:** a small hole opens at the end of the text field and swallows the letters. No drawing on the page.
- **Rejected:** W2 (into the hole), W3 (tunnel); V1 (curved lines), V3 (rings); E1 (letter by letter), E3 (paper slip); K2 (the sheet shrinks to the field and the keyboard stays); P1 (a small poster), P3 (message only).

**D-117 · The gravity trap has no ring and no escape by hand (G2)** · 2026-12-26 · From the study and `/speckit-clarify` on feature 006
- **Decided (Diego):**
  - **No danger ring.** The pull begins before the disk, in empty space, and only the warning tells.
  - **No escape by hand:** once pulled, neither steering nor boost helps. Picking a destination in the autopilot still frees the ship.
  - **G2:** the ship stretches like the hero's letters on its way in, then S2 closes as picked (D-020).
  - **It comes back beside Earth**, where every flight starts (D-097), not at the sun.
- **Follows from it:** the ship slows down as it enters, so a fall takes 3 to 5 seconds at any speed and there is time to reach the autopilot; the warning names it. On the study page, a ship with boost fell in after 1.3 seconds. The land prompt shows farther out than the pull, and a ship nobody flies never drifts in.
- **Rejected:** R1 (dashed ring), R2 (hazard tape), R3 (ring with arrows); the pull starting at the disk's edge; escaping with boost, always or from the outer half; G1 (S2 without the stretch).
- **Amends** D-005 (respawn at the sun) and the ring in `design/world-3d.md`.

**D-118 · `echo "…" > /dev/null` is drawn in characters (C2)** · 2026-12-26 · Picked by Diego in [space-dev-null-study.html](explorations/space-dev-null-study.html)
- **Decided (Diego):** a small black hole made of characters appears on the amber screen, like `plot` (D-102); the letters circle it and fall in; the drawing goes away and `[ok] 0 bytes kept` prints.
- **Why on the screen itself:** the scene behind the terminal is dimmed and paused (D-110), so an effect there would not be seen. It also works over the plain pages.
- **Rejected:** C1 (a hole in the glass), C3 (the letters fade to dots).

**D-119 · The black hole is a second area of the same scene** · 2026-12-26 · From `/speckit-plan` on feature 006; Diego asked to finish the feature on the recommended choices
- **Decided:**
  - The System scene has two areas, the solar system and the black hole's surroundings. The trip's warp changes the area; the scene, the ship, the cameras, the HUD and the card stay.
  - The ship always flies near the origin of its area: beside the hole, the whole sky moves instead, so the solar system hangs 300 units away in its true direction, and the ship comes out of the warp on that side.
  - The trip changes no address: the address follows when the card opens, as for every place (D-095). Reloading `/system` always starts beside Earth.
- **Why:** a second scene would load again at every trip and copy the flight. Flying 300 units through the real coordinates would leave the ship's plane (D-079).
- **Ends** the stand-in of D-090.

**D-120 · What a visitor feeds the void lives only in memory** · 2026-12-26 · From `/speckit-plan` on feature 006; as D-119
- **Decided:** one field for the card and the plain page, without a name or an address to send to, with completion, correction and spell checking off (some browsers' spell checkers send text away). It exists only once the page's code runs. At most three texts are held, and each is forgotten when it is eaten.
- **The words are drawn** on the canvas over the 3D that the hero uses for its letters, along the same path into the disk.

**D-121 · The trap in numbers** · 2026-12-26 · From `/speckit-plan` on feature 006; as D-119
- **Decided:** the pull begins 24 units from the hole (the disk ends at 16.8), the land prompt shows within 36, the autopilot rests at 29. A fall takes 3 to 5 seconds from any speed. Only thrust carries a ship in: one that coasts stops short.
- **S2:** 2.05 seconds in all, not skippable. It writes nothing: the address, the history and the last destination stay.
- **The warp by hand:** the prompt offers it near the edge of the solar system on the hole's side, and near the edge of the hole's surroundings.

**D-122 · The full browser run happens on GitHub** · 2026-12-26 · Diego, at the end of feature 006
- **Decided:** the whole Playwright suite runs only in GitHub Actions, on the pull request. On Diego's machine only the specs a change touches run, with one worker.
- **Why:** ten machines need about 8 minutes; Diego's PC needs 40 to 60, and is in use. It replaces the full local run that features 03 to 05 did before their pull requests.
- **How:** [quality.md](engineering/quality.md) › The full browser run.

**D-123 · The comet's look and view (T3, H0, M2, F2, I0, N0)** · 2026-12-26 · Picked by Diego in [space-comet-study.html](explorations/space-comet-study.html)
- **Decided (Diego):**
  - **T3 tails:** fine printed lines that fan out, get thinner and break up toward the tip. They replace the flat bands of the first study.
  - **H0 head:** as built: the icy rock and two flat discs (`teal` outside, `paper` inside).
  - **M2 movement:** the breaks in the lines drift away from the head, and about every ten seconds a denser puff travels down the tails.
  - **F2 view when landed:** from ahead and a little above, with the head in front and the tails running away behind it. The camera keeps the distance at which the whole comet fits beside the card or above the sheet, also at its nearest to the sun.
  - **I0:** the comet flies alone; the now items are only on the card.
  - **N0:** its name stays above the head, as for every destination, also when a tail is behind it.
- **Follows from it:** yellow letters over yellow lines are hard to read, so the labels get a stronger ink edge. Their place doesn't change.
- **Rejected:** T0 (flat bands), T1 (fading dots), T2 (cut paper with dots); H1 (dotted glow), H2 (two lobes); M0 (still), M1 (drift only); F0 (one fixed distance), F1 (from the side); I1 (jets), I2 (fragments); N1 (on the sun's side), N2 (on a plate).
- **Amends** the halftone tails in `design/art-direction.md` and the tails' look of D-086.

**D-124 · A shipped item leaves a stamp and a message (L3, Q1)** · 2026-12-26 · Picked by Diego in [space-comet-study.html](explorations/space-comet-study.html)
- **Decided (Diego):**
  - **L3:** the mission's card carries an ink stamp, "From /now [month]", with the month the item started there.
  - **Q1:** a returning visitor who saw the item on `/now` gets one message in flight: "New mission: [title] was on /now last time you were here."
- **Follows from it:**
  - The stamp's frame is `red` and its letters `orangeInk`: red letters of that size on cream reach only 3.4 : 1.
  - The site remembers which now items this device has seen (`sp:now`): only their slugs, never sent, and forgotten once the message was shown or the item is gone.
  - "Saw" means that the card, the plain page or the terminal's `/now` text was open. The message is for flight only; in plain view the stamp tells it.
- **Rejected:** L1 (in the date line), L2 (a line of its own), Q0 (no message).
- **Brings in** the graduation moment that the feature file marked as the first thing to cut.

**D-125 · The comet is the hero's asteroid (A1)** · 2026-12-26 · Diego, after D-123; seen in [space-comet-study.html](explorations/space-comet-study.html)
- **Decided (Diego):** the comet looks like the asteroid that brings the name back in the hero (D-055): the same rough `cream` rock with a thick ink outline, and the same trail of three tapered bands (`orange` with an ink edge, `sun`, `cream`). No coma, no gas tail, no fine lines.
- **Movement:** M2 stays, in the way solid bands allow: the bands' tips slowly stretch and shrink, and about every ten seconds a soft bulge travels down the trail. The rock tumbles slowly.
- **Different from the hero:** the trail points away from the sun, not simply behind the rock, and grows near the sun, as a real comet's dust tail does. After the sun it flies out trail first.
- **Why:** the visitor meets the same rock twice, in the hero and on `/now`. Many real comets show only a golden dust tail.
- **Also decided:** the content gets a fourth placeholder now item, `[Shipped 1]`, that has already become a placeholder project, so the stamp and the message (D-124) can be seen on the preview and tested in the browser. Feature 12 replaces it with real content.
- **Rejected:** A0 (as picked in D-123), A2 (with a teal gas tail), A3 (the hero's rock with fine lines).
- **Replaces** T3 and H0 of D-123, and the comet's look in D-086. F2, I0 and N0 stay.

**D-126 · One asteroid, and a trail of nested cones** · 2026-12-27 · From `/speckit-plan` on feature 007; approved by Diego with the plan
- **Decided:** the rock's shape and the trail's proportions live in one module that the hero and the system share.
- **The trail in 3D** is four nested cones in one mesh (ink, `orange`, `sun`, `cream`) instead of the study's flat strip. It looks the same from the side, from above and when landed. **From behind it shows rings** where the strip showed a sliver, and it never swings when the camera passes its axis.

**D-127 · Landed on the comet, the whole comet is always in view** · 2026-12-27 · From `/speckit-plan` on feature 007; as D-126
- **Decided:** the camera's distance and aim are calculated from the trail's length and the free part of the screen. The view sways less than at other places (0.15 instead of 0.35 rad), at a steady distance.
- **Who steps aside:** a planet in front of the trail does too, not only one in front of the rock. At the comet this includes Earth with its station and satellites, which never hide anywhere else (amends feature 04's FR-019 for this place only).

**D-128 · How a returning visitor is told** · 2026-12-27 · From `/speckit-plan` on feature 007; as D-126
- **Decided:** `sp:now` holds only slugs. Reading `/now` adds them; reading the project, or seeing the message, removes them.
- **The message** names the project's title, waits for two quiet seconds of free flight, and stays for eight. It sits at the top, under the bar.
- **The stamp** stands in the title's row, beside or under the title, and never over text.

**D-129 · Small things step aside for the landed comet too** · 2026-12-27 · From `/speckit-analyze` on feature 007; approved by Diego
- **Why:** the comet crosses the asteroid belt. In a rough measurement, a rock of the belt stood in front of the landed comet in 12 % of the moments on a laptop and 26 % on a phone, sometimes filling much of the screen.
- **Decided:** while the ship is landed on the comet, everything between the camera and the comet shrinks away and comes back afterwards: the belts' rocks, the experiments' asteroids, mission craft and satellites, as well as the planets of D-127. Nowhere else.

**D-130 · On a phone the flight bar takes at most two rows** · 2026-12-27 · Found while building feature 007; Diego sees it on the preview (T017)
- **Problem:** under 390 px the bar took three rows, and "plain view" covered the end of the comet's trail. After a shared link, "Start" (D-097) broke letter by letter.
- **Decided:** on a phone all the bar's buttons wrap together, so "plain view" stands beside Terminal when it doesn't fit above. "Start" stays in one piece. The buttons, their order and their sizes don't change.

**D-131 · The ship cursor's ring, and a mark in the sky while flying** · 2026-12-27 · Diego's picks from `explorations/space-cursor-study.html` (D1, F2, A1) for feature 008
- **Docking ring (D1):** the dashed `sun` ring of the motion study, printed on a solid `ink` one, so it shows on navy, cream and orange. The stamp of a click is drawn the same way. Rejected: the ring alone (D0, almost invisible on cream), a ring that changes colour (D2).
- **While the ship is on the screen (F2):** over the sky the pointer is a small aiming mark; over anything in front of the sky (the flight bar, the autopilot, Settings, the land prompt, the terminal) it is the rocket, which docks as usual. Over a destination only the reticle shows. While the ship is out of sight, as when a card is open, the pointer is the rocket everywhere. Rejected: the system arrow (F0), the mark everywhere (F1), always the rocket (F3).
- **The mark (A1):** the reticle made small: a ring with four ticks and a dot, `sun` on `ink`. Rejected: a cross (A2), a paper arrow (A3).
- **So the pointer doesn't flicker,** the gaps between the bar's buttons count as the bar, unless a destination is behind them.

**D-132 · On Launch the visitor's rocket leads the way** · 2026-12-27 · Diego's pick (L2) from the same study; details D-029
- **Decided:** a click on Launch lights the rocket's flame. It leaves the pointer along its nose, curves to the middle of the screen and flies ahead of the visitor through the stretching stars. When the flash clears, the ship is in the same place, at the same size and facing the same way, in whichever camera view is remembered. The launch takes as long as before.
- **The stars** run from a point above the middle of the screen in this launch, so that the rocket flies into them.
- **Everywhere else the warp stays as built** (D-082): by keyboard or touch, with the ship cursor off, for the way back, and for the trip to the black hole.
- **Rejected:** the rocket simply fades (L0); it becomes the rocket that climbs away (L1), which leaves without the visitor.

**D-133 · A Settings menu in the flight bar** · 2026-12-27 · Diego's pick (S1) from the same study
- **Decided:** the `···` button of the design docs is built in feature 008: a cream panel headed "Settings" with the ship-cursor and reduced-motion switches. The mute switch joins it with feature 10.
- **Only where there is a mouse.** On a phone the bar is full (D-130) and there is no ship cursor; reduced motion stays in the footer there.
- **Rejected:** a switch only in the footer (S0), a button of its own in the bar (S2).

**D-134 · The ship cursor is a small layer of its own, fetched late** · 2026-12-27 · From `/speckit-plan` on feature 008; approved by Diego with the plan
- **Decided:** the pointer is drawn above everything, the terminal's dialog included, by its own code outside React and the 3D. It is fetched after the page has painted and only where the main pointer is fine. It does no work while nothing changes.
- **New budget:** at most 8 KB Brotli, and in no page's first load. `pnpm check:size` checks it.
- **The system pointer stays** until the rocket is drawn and nothing is loading any more, and it comes back if anything fails. It also shows over text fields and the browser's own parts, such as scrollbars and a video's controls.

**D-135 · How the drawn rocket becomes the ship** · 2026-12-27 · From `/speckit-plan` on feature 008, tried on the built site in all three camera views; as D-134; details D-132
- **Decided:** the ship's place, angle, length and width on the screen are calculated from the remembered camera view. The drawing is fitted to the ship's hull and side fins; the lower fin, which hangs far down in the chase view, doesn't count.
- **The change happens under the flash:** the drawing lies beneath it and is gone when a third of it has passed. In the study it lay on top, and both outlines showed for a moment.
- **From above** the ship can point any way, because it starts facing the sun. The rocket flies ahead facing up and turns to the ship's heading in the last quarter of the launch.

**D-136 · Fixes from the analysis of feature 008** · 2026-12-27 · From `/speckit-analyze` on feature 008; approved by Diego
- **The limit on a phone:** the rocket's own files are never fetched there, and what every page loads up front grows by less than 1 KB. The launch and Settings are part of the universe's files, which a phone loads too, so those may grow by at most 3 KB. Rejected: a download of their own for the launch and Settings, which adds code and one more thing that can fail during the launch.
- **On the way back to the hero** the ship counts as in sight until the visitor has arrived, so the pointer is the aiming mark and there is one rocket, the warp's.
- **Settings with a card open** lies above the card. The keyboard stays in the card, and Esc closes Settings before it takes off. As with the autopilot, a press on the sky doesn't close it.
- **A hovering pen** points at destinations like a mouse (amends feature 04, which only followed a mouse).
- **The stretch** in the hero starts where the pull does, in every window size; beside `/dev/null` it starts at 0.3 of the window's width.
- **When the 3D stops,** nothing of the flight's pointer stays on the plain page.
- **What counts as what:** a destination's name, label and line are the destination. The wide space between the Observatory and Autopilot buttons is sky; the gaps between the other buttons are the bar (D-131).

**D-137 · Who asks for more contrast keeps their own pointer** · 2026-12-28 · From the accessibility review of feature 008; approved by Diego
- **Decided:** where the device asks for more contrast (`prefers-contrast: more`), the system pointer stays, whatever the switch says, as with forced colours. It follows a change during the visit.
- **Why:** people who see poorly often enlarge or recolour their pointer, and the rocket would hide it. A site can't see that, but asking for more contrast is a hint. For everybody else there is the switch.

**D-138 · The real sky gets its own screen at `/sky`** · 2026-12-28 · Diego's idea, from the first study for feature 009 (`explorations/space-sky-study.html`)
- **Decided (Diego):** the visitor's real sky is a screen of its own, reached from the observatory on the hill. The landing page keeps the black hole, the name and its made-up sky.
- **Why:** the black hole and a real sky compete; two such features on one screen take from each other. In the study the Moon also went behind the name, and a phone had no room for the controls.
- **What follows:** the sky fills the screen and can be looked at in every direction, also up. The star data loads only for the sky, so the landing page stays as fast as it is. `/sky` has a plain version that says what is up tonight, and it can be opened from the terminal and the autopilot.
- **Changes D-071:** the hero's two constellations and three planets are no longer placeholders. They stay.
- **Rejected:** the real sky behind the black hole, as feature 09 was first written.

**D-139 · How the real sky looks and turns** · 2026-12-28 · Diego's picks from `explorations/space-sky-study.html` for feature 009
- **V2 · A wide view:** whole constellations fit, also on a phone. On the sky's own screen that is about 120° across on a laptop and 50° on a phone. Rejected: the hill's scale (V1), very wide (V3).
- **N2 · Stars to magnitude 6,** about 5,000 in the whole sky. Changes "about magnitude 5". Rejected: today's made-up stars (N0), magnitude 5 (N1, about 1,600, looks empty).
- **P2 · The Moon and planets in poster size** at their true places. Rejected: true size (P1, nobody would see the phase), bigger still (P3).
- **L3 · Names while you look:** faint constellation lines, and names that show while the view moves. Rejected: lines only (L1), names always (L2).
- **K2 · Skills around you:** the groups are spread round the whole horizon. Rejected: all in front (K1), on top of the real constellations (K3). The switches Constellations and Skills turn each other off.
- **R1 · All the way round.** Changes "within limits". Rejected: a part (R2).
- **U1 · Controls on the hill,** always in sight. Rejected: folded into one button (U2).

**D-140 · The way to the sky: a sign, a breathing telescope and a turn** · 2026-12-28 · Diego's picks from `explorations/space-sky-screen-study.html` for feature 009
- **D2 · A printed sign** on a line to the telescope: "Tonight's sky / over [city] →". Rejected: a link under the observatory (D1), a button on the hill (D3).
- **H1 · Pointed at, the telescope's tube breathes a little:** it grows and shrinks from where it leaves the dome, 7 % at most, 1.6 s for one breath. The observatory lights up. Rejected: the tube swinging up to the sky (it moved weirdly), the whole observatory growing, a breath of 24 % (too much), a red and a teal print slipping out (H2), a spark on the lens (H3, the suggestion), light only (H4).
- **T2 · You turn round:** the black hole and the name slide out on the left and the real sky comes in from the right. 1.3 s, a little quicker on the way back.
- **The observatory comes along** (Diego): the hill with the observatory, the mast and the dish is the same on both screens and stays in place while the sky turns behind it. It sinks out of the picture when the visitor looks up, and pressing it in the sky leads back. Rejected: the black hole sets (T1), through the telescope (T3, the suggestion).
- **F1 · A compass in the bar,** between the arrows, says which way you look. Rejected: letters on the horizon (F2, Diego's first pick, changed the same day).

**D-141 · The star file comes from Wikidata** · 2026-12-28 · From `/speckit-plan` on feature 009; approved by Diego with the plan
- **Decided:** star positions, brightness and colours are compiled from Wikidata, which is public domain (CC0), down to magnitude 6: 4,936 stars, 29 KB compressed. The places of the time zones come from the public-domain time zone database. The lines between the stars stay ours (D-030).
- **How:** a script run by hand writes the files into the repo. The build and the site never contact either source. The colophon credits both.
- **Rejected:** the Yale Bright Star Catalogue, named in feature 09 before: its terms of use are unclear.

**D-142 · Our own formulas for the Moon and the planets** · 2026-12-28 · From `/speckit-plan` on feature 009; approved by Diego with the plan
- **Decided:** the sky uses the solar system's own planet formulas (D-094), with the tilt of the orbits and a short formula for the Moon added. The library astronomy-engine isn't downloaded by visitors: it only checks our results in the tests.
- **Why:** over 1,500 random places and dates from 2026 to 2040 the two never differ by more than 0.17°, where 1° is allowed. Ours is about 1.7 KB, the library 37.8 KB, and the plain page and the terminal need the same calculation.
- **Changes D-019,** which named the library.

**D-143 · The sky is a second area of the Observatory, drawn on a flat canvas** · 2026-12-28 · From `/speckit-plan` on feature 009; approved by Diego with the plan
- **Decided:** the hill, the dome, the mast and the dish stay mounted, and only what is behind them changes. So there is still one scene at a time.
- **The stars, lines, Moon, planets, names and skills** are drawn on a 2D canvas behind the 3D hill, as in the picked study. Lines in 3D are one device pixel wide and would nearly vanish on a phone.
- **To check on a real phone** before the rest is built on it. If it is too slow there, the stars move to 3D points and the rest stays.

**D-144 · How `/sky` behaves as an address** · 2026-12-28 · From `/speckit-plan` on feature 009; approved by Diego with the plan
- **Decided:** as every other address (D-091, D-092, D-096). Going in, the turn plays first and the address follows; going back, the address comes first.
- **It isn't a destination:** nobody lands there, and it isn't in Continue flight, the missions or the land prompt. The autopilot lists it last, and the trip back to the hill then ends in the sky.
- **If the sky's files fail,** its plain page shows with a message, and the rest of the universe keeps running.
- **Known limit:** the browser's Back during the 1.3 s of the turn acts as on the landing page, as during a launch. Esc and "Diegox" turn back.

**D-145 · The hill stands still in the sky, and Back to the sky flies there** · 2026-12-28 · From `/speckit-analyze` on feature 009; approved by Diego
- **Depth effect:** on the landing page the hill follows the mouse by up to 28 px, and so does the line of the sign, with the telescope. In the sky the effect is off: it fades out during the turn in and comes back during the turn out.
- **Why:** the sky turns behind a hill that stays in place (D-140), and that only reads if the hill really stands still.
- **Back or Forward to `/sky` while the flight shows:** the ship makes its usual trip back to the hill, which ends in the sky. A card closes first. This is what Back already does for the other places (D-095), and it adds to D-144.
- **"Diegox" during the turn:** the top bar is there from the start of the turn in, so a phone, which has no Esc, can turn back too.

**D-146 · How the site sounds: slow chords, paper and stamps** · 2026-12-29 · Picked by Diego in [space-sound-study.html](explorations/space-sound-study.html)
- **Background (A2):** four soft chords that melt into each other, very quiet, for as long as the sound is on. It steps back during a launch and in the gravity trap.
- **Effects (E1):** paper, stamps, wood and relays. Buttons stamp, cards slide, the launch is air that rises up to the flash, a landing is a thump with a small chime.
- **Pointing (H0):** silent. Only a press makes a sound. This drops the "paper tick" on hover from the feature file.
- **Values:** the study's, as measured there. All of it is made in code, which confirms the sound half of D-030.
- **Not picked:** A0 nothing, A1 ship's hull, A3 far radio, E2 synth, H1 a tick on pointing.

**D-147 · The mute button, and where there is sound** · 2026-12-29 · The button picked by Diego in the same study; the last three points suggested by Claude and approved by Diego with the plan of feature 010
- **Button (B1):** a round button with a speaker, at the top right on the landing page, in flight and in the sky. In flight on a laptop, `···` stays at the very end.
- **Plain pages are silent,** also when the terminal opens there: they have no mute button, and mute must always be in sight.
- **The black hole's letters** and the asteroid sound for one round each time the visitor arrives at the landing page, not every 12 seconds.
- **`M`** works in flight and in the sky, while their area has the focus, like the other single keys (WCAG 2.1.4, D-106). On the landing page the button alone does it.

**D-148 · Sound is a file of its own, and the output starts in a click** · 2026-12-29 · From `/speckit-plan` on feature 010; approved by Diego with the plan
- **Web Audio without a library:** the picked sounds are 2.3 KB. The limit for the whole file is 10 KB, for the hero's files 2 KB more.
- **When:** the file is fetched once the universe shows and the browser is idle, never by a muted visitor. The audio output is created inside the first click on something pressable.
- **Why before the click:** that click must already be heard. Fetching code isn't sound: nothing for audio exists until the click.
- **The sounds' own numbers** (pitch, decay) live in `src/audio/`, like a model's measurements. Lengths that belong to a movement come from `tokens/motion.json`.

**D-149 · Sound is heard where its button is** · 2026-12-29 · From `/speckit-plan` on feature 010; approved by Diego with the plan
- **Below the hero:** scrolling down to the landing page's text fades the sound, as on a plain page. Scrolling back brings it back.
- **`M` on an open card** works too: with a card open, the keyboard can't reach the bar.
- **`mute` in the terminal:** the terminal covers the button, so it gets a command of its own.

**D-150 · A key may turn the sound on, and a card may cover the button** · 2026-12-29 · From `/speckit-analyze` on feature 010; agreed by Diego
- **`M` and `mute` may start the sound:** whoever presses them while the site is muted asks for it, so that key press may create the audio output, like a click. No other key starts sound. The constitution now says so (1.0.1).
- **Very small windows:** at 400 % zoom, or with a phone's keyboard open, a card can cover the bar and its mute button. The sound stays on there: closing the card brings the button back, and `M` works meanwhile.

**D-151 · Planet 404: a lamp in the dark, an ice world and a new patch** · 2026-12-31 · Picked by Diego in [space-planet-404-study.html](explorations/space-planet-404-study.html)
- **What marks the way through (L3):** a small orange lamp on the planet's flag. It goes out 4 times, stays dark for a long moment, and goes out 4 times again: 4 · 0 · 4, one round in about 11 seconds. A planet doesn't blink (D-084), but a lamp somebody left there can. This settles the "faint blinking light" of the feature file.
- **Passing the edge (G2):** the stars stretch into short lines, like a small launch, with "leaving the heliopause…". With reduced motion it is a fade, and the lamp stays lit inside a thin dotted ring.
- **The planet (P3):** a big, round, dark ball with ice fields and a cream pole, and the flag on it. Planet Nine is predicted at about six times Earth's mass, and a body that heavy is round. This replaces the "small, slightly wonky planet".
- **The patch (B3):** "4 0 4" with the planet as the zero, inside a ring that reads "PLANET 404 · LOST & FOUND · PLANET NINE".
- **In the bar (H2):** once the planet is found, this patch replaces the mission patch in the corner of the flight and of tonight's sky. Plain pages, the loading screen and About keep the mission patch.
- **The 404 page (N1):** a poster, with the words on one side and the planet large and cut off by the page.
- **Not picked:** L1 a jumping dot, L2 a star that goes out behind four rings; G1 a dotted curtain, G3 only the words; P1 small and wonky, P2 a ringed ice giant; B1 a portrait, B2 "not found"; H1 beside the mission patch; N2 a big 404, N3 lost.

**D-152 · The off-CV facts can be read without flying** · 2026-12-31 · From `/speckit-clarify` on feature 011
- **Decided (Diego):** `cat .planet-404` prints the card's text in the terminal on every page, plain pages included, and counts as finding the planet. `ls -a` is how people discover it.
- **Why:** no content may exist only in 3D (constitution, principle I). It is also the way for everyone who can't fly by sight.
- **`open .planet-404` flies there,** not `cd`: since D-103 `cd` only changes the folder. This corrects the feature file.
- **Rejected:** facts that stay locked until the visitor has landed; reading them without it counting.

**D-153 · Planet 404 is where Planet Nine is predicted** · 2026-12-31 · From `/speckit-plan` on feature 011; approved by Diego
- **The place:** ecliptic longitude 44°, 460 AU, so 119 units out on the site's scale. That is the predicted orbit's far end ([Brown & Batygin 2021](https://arxiv.org/abs/2108.09868)), where such a body spends most of its time. It is 137° away from the black hole's side.
- **The size:** 1.5 units, as in the picked study: about 2.8 Earths across, within what is predicted.
- **The edge is the heliopause:** 120 AU comes out at 100 units, where the edge already was.
- **Out there** the planet is dark until the ship is through. The station, the satellites and the mission craft aren't drawn meanwhile, as beside the black hole (D-119).

**D-154 · How the edge lets a ship through** · 2026-12-31 · From `/speckit-plan` on feature 011; approved by Diego
- **The rule:** the three seconds start only while the ship is still inside the edge, under power and pointing at the lamp. While they run the edge holds the ship back without turning it; then it lets go. The numbers are tokens.
- **Why not simply "flying at the lamp":** tried against the flight code, a ship at full thrust slid along the edge and got through by chance from many directions.
- **The lamp** has the same size on the screen from everywhere, and shows from 70 units out: past the Kuiper belt, not from Earth. Under the top-down camera it is drawn at the picture's border.

**D-155 · A place without an address** · 2026-12-31 · From `/speckit-plan` on feature 011; approved by Diego
- **Its id is `.planet-404`,** and it isn't in the list of destinations. The map, the sitemap, the autopilot and the terminal's folders are made from that list, so none of them can give it away.
- **Landed there counts as free flight** for the address, and it is never the remembered last place.
- **The hint** is a mark on one extra in the content (`signal`). The content check makes sure there is exactly one (rule V14), and its probe is the one nearest to the lamp.

**D-156 · The 404 page is an ordinary page** · 2026-12-31 · From `/speckit-plan` on feature 011; approved by Diego
- **How:** a normal route that the build saves as `404.html`; its own address doesn't exist. Tried in the browser: from Next.js's own 404 page the next link reloads the document, which would end the flight after "Autopilot home".
- **Arriving there** is free flight beside the planet, with "404 · lost in space" in a box. Flying up to the planet offers no landing until the ship has been back inside the edge; only asking for it by name (`open .planet-404`, or the autopilot once it is found) lands there. So a wrong address never counts as finding it.
- **Autopilot home** ends in free flight beside Earth, and `/system` replaces the wrong address.
- **From a page of this site** the wrong address stays plain (D-092), with "Enter the universe" on it.

**D-157 · A short pause doesn't lose the way through** · 2026-12-31 · From `/speckit-analyze` on feature 011; agreed by Diego
- **When the thrust stops** during the three seconds, the count stands still for one second before it is lost. Turning away from the lamp still loses it at once.
- **Why:** opening the terminal lets go of the held keys, and turning a phone can end the finger's hold. Without this second the count would always start again.
- **A ship nobody flies still never gets through:** the count doesn't grow in that second.

**D-158 · Two changes from building Planet 404** · 2026-12-31 · Found while building feature 011; approved by Diego on the preview (T028)
- **The lamp at the picture's border in every camera,** not only the top-down one (D-154). The usual camera looks down as well, so the lamp was above the picture there, and a first-time visitor would never have seen it.
- **The mission craft stay drawn beyond the edge** (D-153). They share one object with the probes, and the probe with the hint stands close to the edge: it would vanish beside the ship. The station and the satellites step aside as decided.

**D-159 · Planet 404 is a long flight past the edge** · 2026-12-31 · Diego on the preview (T028): finding it was easy, and the planet should be much farther from the solar system; changes D-153 and D-154
- **The place:** the same direction, 220 units out instead of 119. The map's log scale ends at the edge, the heliopause; past it the distance only says "far". From the edge it takes about 8 seconds, 6 with boost.
- **On the way** only the lamp shows, still 4 · 0 · 4 and at the picture's border when it lies outside. The planet comes out of the dark, with its name, between 80 and 60 units from it.
- **The lane:** out there the ship is held in a wide lane from the edge to the planet, 46 units to each side at the edge and 22 at the planet. Outside it the ship is turned back to it.
- **A tighter aim:** the count starts within 0.1 rad of the lamp instead of 0.15. The lamp's direction changes less from far away, so more ships would have got through by chance. The edge opens after three seconds, and not before the ship is at it.
- **The autopilot** takes up to 5 seconds for this way, more than the 3 of any other.

**D-160 · No black hole sweeps past in the launch** · 2027-01-02 · Diego, testing the whole site before launch; changes D-082
- **Decided:** the launch shows the night, the streaks and the rocket. The black hole's bent light no longer crosses the picture.
- **Why:** it read as a leftover of the landing page's black hole, not as something the ship flies past.

**D-161 · No landers** · 2027-01-02 · Diego, testing the whole site before launch; changes D-084
- **Decided:** nothing stands on the ground any more. Projects of scope L get the orbiter, like scope M; on a gas giant they keep the orbiter with the entry probe.
- **Why:** the lander on the Moon looked like a rover that somebody had left there.

**D-162 · Pluto is called a dwarf planet** · 2027-01-02 · Asked by Diego, testing the whole site before launch
- **Decided:** Pluto stays where it is, as scenery. Its label reads "Pluto · dwarf planet", and its note says so too.
- **Why:** it has been a dwarf planet since 2006. It never holds a project: the missions stop at Neptune.
- **Rejected:** leaving it out, because the Kuiper belt is a real place and Pluto its best-known body.

**D-163 · The constellations keep their names** · 2027-01-02 · Diego, testing the whole site before launch; changes L3 of D-139
- **Decided:** the names show for as long as the lines do, also while nothing moves. Where two would cover each other, the brighter constellation keeps its name. The Constellations switch takes lines and names away together.
- **Why:** names that fade have to be chased, by moving the view again and again.
- **With it goes** the name that came back under a resting mouse: it is always there now.

**D-164 · A phone draws at two pixels for each point** · 2027-01-02 · Diego, on an iPhone 15 Pro Max; changes the device tiers of D-059
- **Decided:** the detail and the sharpness are two settings now. A phone still draws the fewest stars and rocks, but starts at 2 pixels for each point of the screen, or 1.5 with data saver or a slow connection.
- **When it gets slow:** the frame-rate watch takes one step at a time, 2 to 1.5 to 1, and never goes back up in a visit. On a phone it steps in below 28 frames a second, so that an iPhone in low power mode, which draws 30 at most, keeps its sharp picture.
- **Why:** every phone drew at 1, and a screen with 3 pixels for each point shows that as steps.
- **Laptops** stay as they were: 2, 1.5 or 1 by tier.
- **Rejected:** 3 pixels for each point, more than twice the work of 2 for a difference that is hard to see.

**D-165 · Any first press starts the sound, and until then the button waits** · 2027-01-02 · Diego: the music sometimes doesn't play until the button is pressed twice; changes D-148 and D-150
- **The cause:** browsers keep every site silent until the visitor's first press. The site only took a click on a button or a link for one, while the speaker button already looked on.
- **What starts it now:** a click or a tap anywhere, a finger that held the picture, a mouse button that goes down to steer, and the keys that fly or look around. Not Tab, Escape or the browser's own shortcuts. The soft stamp still belongs to buttons and links.
- **The speaker button tells the truth:** until the browser lets the sound begin it shows three dots instead of waves and counts as muted. Pressing it then starts the sound; before, that press muted it.
- **The constitution's sound rule is reworded** to match (1.0.2). Nothing plays before the visitor has done something.
- **Rejected:** starting by itself on page load. Browsers refuse it, and principle VI forbids it.

**D-166 · The patch: name over, year under, DIEGOX on the banner** · 2027-01-02 · Picked by Diego in [space-polish-study.html](explorations/space-polish-study.html) (P2)
- **Decided:** the full name reads over the top of the ring and "EST. YEAR" the right way up below it, with a spark on each side. A few stars stand around the black hole, which is a little larger. The banner says DIEGOX, without the spark.
- **Why:** the words filled about 70 % of the ring and left the bottom empty, so the patch looked unfinished.
- **The same length in every font:** the words get a fixed room on the ring, so they stay balanced on every system.
- **Not picked:** P1 the old words spread all the way round, P3 a full badge with a ribbon and "Software developer".

**D-167 · Pointing at a button: the ✦ goes round it** · 2027-01-02 · Picked by Diego in [space-polish-study.html](explorations/space-polish-study.html) (S1, for every button)
- **Decided:** while the mouse is on a button, the ✦ circles it like a moon, once in 3 s. This holds for every pill button, the flight's and the sky's tools and the round speaker button. The lift and the red and teal outlines of B4 (D-020) are gone. The press keeps its stamp.
- **Only with a mouse:** a finger would leave the star behind, and the keyboard has its own line (D-168). Under reduced motion the star stands still.
- **Fixed on the way:** the star around Launch (B3) spun on the button's left corner instead of going round it.
- **Not picked:** H1 to H5 (a new colour, sliding ink, half pressed, a second line, an underline).

**D-168 · Focus: one thin line, and corner marks for the whole screen** · 2027-01-02 · Picked by Diego in [space-polish-study.html](explorations/space-polish-study.html) (F2, W2)
- **Decided:** a solid 2 px `sun` line, 3 px away, on a 7 px `ink` band, instead of 3 px dashes. Where the whole screen has the focus, in flight and in the sky, four corner marks with a thin ink edge replace the frame.
- **The terminal's own lines** are solid too, in its ambers.
- **Forced colours** drop the corner marks, so there a line inside the window takes their place.
- **Fixed on the way:** in a card that scrolls and on the sky's look buttons the line was drawn outside, where it is cut off. It is inside now.

**D-169 · The docking ring turns over the observatory too** · 2027-01-02 · Asked for by Diego
- **Decided:** the observatory on the landing page and in the sky counts as a control, so the rocket docks there as it does on a button (D-131).

**D-170 · The next ink slides in under the star** · 2027-01-02 · Asked for by Diego after seeing D-167 on the built site
- **Decided:** pointing at a button also slides a second ink in from the left, in 260 ms, like the next colour of a print (H2 in [space-polish-study.html](explorations/space-polish-study.html)): `sun` on orange and on paper, `cream` on navy. The words and icons on it turn to ink. The star keeps going round (D-167).
- **Why:** the star alone looked too simple.
- **Not on the sky's Constellations and Skills switches:** there the cream fill says which one is on.
- **Under reduced motion** the new colour is there at once.

## Phones and flight

**D-171 · One menu on all three screens** · 2027-01-02 · Picked by Diego in [space-phone-study.html](explorations/space-phone-study.html) (M1, H2, S1, L2); changes D-097, D-130, D-133, D-140 and D-147
- **Decided:** a round burger button beside the speaker on the landing page, in flight and in the sky, on a phone and on a laptop. It holds the terminal, plain view, the camera, the sky's arrows and switches, and the site's own switches. On a phone it opens a sheet from the bottom (M1), on a laptop a panel under the button.
- **In sight stay:** Launch and Continue flight, side by side on a phone (H2); Autopilot in flight; the location icon and the compass in the sky (S1); the speaker everywhere.
- **The laptop is the same as the phone** (L2), the sky's strip too (Diego's answer in clarify). The keys `C`, `` ` ``, `F`, `E`, `M` and the arrows work as before.
- **The `···` Settings menu goes,** with its sound switch: the speaker is always beside the menu.
- **With a card open** the menu lies above the card and can be reached by keyboard as well (changes D-136): the pause switch (D-178) is in it, and what moves behind a card has to be stoppable without a mouse.
- **Why:** on a phone the bar took two rows over the sun, and the landing page had four things to press.
- **Not picked:** M2 a full-screen poster, M3 a small panel on a phone too; H1 one button under the other; S2 the switches stay on the hill; L1 a laptop keeps its buttons.

**D-172 · The 3D landing page is only the picture** · 2027-01-02 · Diego, testing the whole site; changes D-057 and the second half of D-149
- **Decided:** in the 3D view the text sections below the hero and the footer are gone, for everybody. Plain view keeps them.
- **Why:** they were there because nothing could be read before the solar system existed. Now every section has its place in space, in the terminal and in plain view.
- **Addresses with a section** (`/#projects`, and the lists that lead there, D-093) open the plain home page at that section. The remembered view doesn't change.

**D-173 · A joystick on phones** · 2027-01-02 · Picked by Diego in the same study (J1, T1, B1, A1); changes D-074 and, on phones, the open list of the first flight
- **Decided:** a ring with a knob at the bottom left, always in the same place. The ship turns to where the knob points on the screen and flies there, the same in all three cameras. Boost is at the bottom right, Land above it near a place, Autopilot at the top beside the patch.
- **It replaces holding a finger on the sky.** Where the main pointer isn't a finger, holding the sky still steers, as before.
- **The autopilot's list stays closed on a phone's first flight** (Diego's answer in clarify): it would cover the joystick. A hint names both.
- **Why:** after flying the real site on a phone, Diego wanted a fixed control: a finger on the sky hides what it flies to.
- **Not picked:** J2 a little rocket as the knob, J3 a stick under the thumb; T2 steering like a car; B2 Boost and Land around the corner, B3 side by side; A2 Autopilot at the bottom.

**D-174 · The keys as one line of plain words** · 2027-01-02 · Picked by Diego in the same study (K2) and made simpler at Diego's request: no border, no background
- **Decided:** at the bottom left of the flight on a laptop, keys in `sun` and words in `cream`, with the ink edge of the planets' names (D-123) so they read over anything. It stays until it is closed, then stays closed on this device; the menu has a switch for it.
- **Replaces** the first flight's hint on a laptop, which went after 8 seconds.
- **Not picked:** K1 a card, K3 a little keyboard.

**D-175 · Boost breaks out of the black hole** · 2027-01-02 · Diego, testing the whole site; changes D-117
- **Decided:** a press of Boost during the fall turns the ship round and pulls it out, from anywhere, until the iris closes. Without it the ship falls as before. The autopilot still frees it too.
- **A new press counts** (Diego's answer in clarify): a Boost held since before the pull does nothing until it is pressed again. So those who rush in still see the fall, and the warning can say what to do.
- **Rejected:** a held Boost that always wins, which would keep everyone who boosts there from ever seeing the fall.

**D-176 · A wider way to Planet 404** · 2027-01-02 · Diego, testing the whole site; changes the aim of D-154 and D-159
- **Found:** a course 5° off the lamp got through, one 6° off never did.
- **Decided:** 20° counts, and the ship is turned gently toward the lamp while it does. Steering away always wins. The distance, the dark, the lamp and the three seconds stay, so it is still hard to find, but no longer hard to enter.

**D-177 · The ship's engine is heard** · 2027-01-02 · Picked by Diego in the same study (N1); adds to D-146
- **Decided:** a deep, soft rumble that follows the speed and is stronger with Boost, silent at rest. Made in code, with the study's values.
- **Not picked:** N2 the rumble with a stream of air, N3 two soft notes.

**D-178 · A switch that makes everything stand still** · 2027-01-02 · Offered to Diego on 2026-12-26, agreed 2027-01-02; the extent is Diego's answer in clarify
- **Decided:** "Pause moving details" in the menu stops all that moves by itself on the three screens: the name loop, the typed line, the disk, planets and craft, the comet, the drifting words, the twinkling. What the visitor causes still moves. It is remembered on the device and can be switched with a card open.
- **Why:** WCAG 2.2.2 asks for a way to stop what moves for more than five seconds beside other content. Until now only reduced motion did, and a phone had no switch for it in flight.
- **Rejected:** stopping only the words, the trail and the twinkling.

**D-179 · On a phone the rocket rises from the Launch button** · 2027-01-02 · Diego, testing the whole site; changes D-132
- **Decided:** a tap on Launch lets the rocket rise out of the button. It leads the way through the stars and becomes the ship, as on a laptop. By keyboard and with reduced motion the launch stays as it was.

**D-180 · A card is no longer the only thing on the page** · 2027-01-02 · Approved by Diego with the plan of feature 13; adds to D-171
- **Decided:** an open card is still a dialog, but without `aria-modal`. Tab goes from its last control to the menu button, through the open menu, and back to the card's first. Everything else behind the card stays unreachable.
- **Why:** `aria-modal` tells a screen reader that nothing outside the card exists, and the pause switch (D-178) is in the menu.
- **Rejected:** a second menu button inside every card.

**D-181 · A section address is plain for now** · 2027-01-02 · Approved by Diego with the plan of feature 13; details of D-172
- **Decided:** opening or following an address like `/#projects` shows the plain page and unloads the universe. Nothing is remembered, as with "continue in plain view" (D-058). A paused flight is over then; "Enter the universe" starts at the landing page.
- **Rejected:** keeping the universe loaded behind the plain page, which needs a third state between the two views.

**D-182 · The way to Planet 404 in numbers** · 2027-01-02 · Approved by Diego with the plan of feature 13; details of D-176
- **Decided:** the count starts within 20.5° of the lamp and goes on within 30°. While it runs, the ship leans toward the lamp by at most 0.5 rad a second, unless the visitor turns the other way. A ship that the edge has turned back needs the old aim of 5.7° (0.1 rad) until somebody steers.
- **Tried** against the real flight code: 30 of 30 courses 20° off got through, 0 of 30 at 25°. Flying outward in 36 directions with nobody steering for 40 seconds (without Boost), 7 got through without the last rule and 4 with it; three of those are the lamp's direction and its two neighbours.

**D-183 · The pause also holds the real sky** · 2027-01-02 · Approved by Diego with the plan of feature 13; details of D-178
- **Decided:** what moves by itself runs on a second clock that waits while the switch is on, so everything goes on where it stood. The stars' real turn, a quarter of a degree a minute, waits too, and catches up in the first frame in which the visitor turns the sky or ends the pause.
- **Rejected:** using reduced motion for it, which also stops what the visitor causes and lets the planets move on.

**D-184 · One size limit for the hero's files** · 2027-01-02 · Approved by Diego with the plan of feature 13; replaces the growth allowances for the hero's files in D-136, D-148 and the plan of feature 09
- **Decided:** at most 280 KB (Brotli), for features 13 and 14 together, checked by `pnpm check:size`. Measured 2027-01-02: 268.5 KB. Feature 13 uses at most 7 KB.
- **Why:** every feature had an allowance of its own, and 0.02 KB were left. The budget of 1 MB stays.
