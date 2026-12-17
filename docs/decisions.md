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
- **Decided:** on Launch, the cursor rocket flies into the scene and becomes the ship you pilot. This confirms the D-022 proposal. If feature 08 isn't built when 03 lands, the ship simply appears.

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
