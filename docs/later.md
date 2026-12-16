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

- **X2 flight depth cues:** dust specks next to the camera, nebula sheets at two depths. Could return if flying feels static.
- **X3 plain-view scroll parallax:** header layers scrolling at different speeds, cards printing in. Rejected to keep plain view calm.
- **Decided:** 2026-12-16 (only X1 hero depth in v1).

## Smaller ideas mentioned but not chosen

- **Photo mode:** a button to screenshot your ship.
- **Translations (Spanish):** English only for v1.
- **Look-alike web font for font A** (e.g. Selawik) for the identical look on every platform: default is the system stack; revisit after the first deploy.
