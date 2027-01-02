# Later (after v1)

Ideas and tools we postponed, with the reason, so they are not lost. Moving an item into v1 needs a new entry in [decisions.md](decisions.md).

## P2: driveable rover on a planet

- **What:** land on a planet and drive a small rover around its surface (the "playable level" idea from the start).
- **Needs:** a physics engine, **Rapier** (`@react-three/rapier`), for wheels, suspension, collisions and gravity on a small sphere.
- **Why not in v1:** the v1 ship is arcade steering plus simple gravity-well math. Rapier adds a large WebAssembly download and tuning time that v1 does not need.
- **Decided:** 2026-12-16.

## Hand-made 3D models (Blender)

- **What:** model the ship, space station, observatory and probes by hand in Blender, export glTF, compress with gltf-transform, and generate React components with gltfjsx.
- **Would add:** richer silhouettes, pre-baked light and shadow that stays cheap on phones, easier animation of complex parts (docking arms, hatches).
- **Why not in v1:** everything is built in code, like the mood study, which Diego liked. Blender stays an optional upgrade for key pieces only.
- **Decided:** 2026-12-16.

## Hosting on AWS

- **What:** S3 + CloudFront (+ Route 53, ACM) provisioned with Terraform/Terragrunt, with a CI pipeline to deploy the static export.
- **Why it is interesting:** the site's own infrastructure becomes a portfolio piece for Diego's cloud work (and could appear in the `colophon` command or as a satellite).
- **Why not now:** Vercel is faster to start with; the static export moves to AWS without code changes.
- **Decided:** 2026-12-16 (Vercel first; discuss AWS later).

## Parallax options not picked

- **X2 flight depth cues:** dust specks next to the camera. Could return if flying feels static. (Its nebula sheets are out: there is no nebula inside the real solar system, D-084.)
- **X3 plain-view scroll parallax:** header layers scrolling at different speeds, cards printing in. Rejected to keep plain view calm.
- **Decided:** 2026-12-16 (only X1 hero depth in v1).

## "My sky": the sky over La Paz

- **What:** a switch on the sky's screen between the visitor's sky and Diego's sky over La Paz, Bolivia, at the same moment. If it is daytime there, it follows the same rule as [feature 09](features/09-real-time-sky.md) and shows tonight at 22:00.
- **Would add:** something personal (Diego loves astronomy), and a southern sky most northern visitors have never seen: the Southern Cross, Alpha Centauri, the Magellanic Clouds.
- **Needs:** feature 09 first. The sky is already computed for any location, so this adds a fixed location, a switch and a caption. The star file must cover the whole southern sky.
- **Why not in v1:** it keeps feature 09 small.
- **Saved:** 2026-12-17.

## The sky follows the phone

- **What:** hold the phone up and the sky's screen shows the part of the sky behind it, as the Stellarium app does, with the phone's compass, gyroscope and location.
- **Would add:** the page becomes a tool for finding real stars outside.
- **Needs:** the motion sensors, which an iPhone only gives after asking the visitor; a correction from magnetic to true north; and the buttons as they are now for everyone without sensors. Location stays on the device, as today.
- **Why not in v1:** nice to have, and a compass next to metal or a magnetic case can be far off, so it needs a way to adjust it by hand.
- **Saved:** 2027-01-02.

## Plain view design round

- **What:** a dedicated mock of every plain page from drafts screen 10, at phone and laptop size, to polish the plain view look: the page colour, the item pages, and the About, Stack, Experience, Contact, Map, Colophon and 404 layouts.
- **Options already seen:** the cream paper page ([D-047](decisions.md)) and the navy page with cream cards that v1 ships with.
- **Why not now:** feature 01 is built from the approved pieces (drafts screen 10, the UI kit, the site mock's night look) and reviewed on the preview. A separate mock round would only delay the first deploy.
- **Decided:** 2026-12-17 ([D-052](decisions.md)).

## Smaller ideas mentioned but not chosen

- **Photo mode:** a button to screenshot your ship.
- **Translations (Spanish):** English only for v1.
- **Look-alike web font for font A** (e.g. Selawik) for the identical look on every platform: default is the system stack; revisit after the first deploy.
- **Done in feature 13** ([D-178](decisions.md)): **pause button for the words beside the black hole and the comet's trail:** they move for as long as the card is open, and only reduced motion stops them (WCAG 2.2.2, from feature 06's accessibility review; the trail since [D-125](decisions.md)). Offered to Diego 2026-12-26, not decided yet. The Settings menu of feature 08 has the reduced-motion switch and opens over a card, but it only helps with a mouse: a phone has no Settings, and with a card open the keyboard can't reach it. The twinkling stars of `/sky` (feature 09) belong to the same question: they are slight, and there too only reduced motion stops them.
