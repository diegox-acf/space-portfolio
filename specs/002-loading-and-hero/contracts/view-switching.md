# Contract: Switching Views

Every control that changes the view, and what it does to the remembered choice. The start decision itself is in [data-model.md](../data-model.md).

## Controls

| Control | Where | Does | `sp:view` | Transition |
|---|---|---|---|---|
| **Enter the universe** | Plain header, every page, when the device can run it | Runs the device check if it hasn't run, then opens the hero on `/` and starts the universe. If the tier is `none`, stays plain and hides itself | → `universe` | S3 |
| **plain view** | Hero; loading screen | Stops the universe, shows the plain page for the same address | → `plain` | S3 |
| **continue in plain view** | Loading screen, after 8 s | Same as plain view, for this visit only (D-058) | unchanged | S3 |
| **▶ Launch** | Hero, until feature 03 | Scrolls down to the Projects section below the hero (D-057) | unchanged | Smooth scroll; jump under reduced motion |
| **>_ Terminal** | Hero, until feature 05 | Opens the map page `/system` (D-056) | unchanged | S3 |
| **try again** | Failure notice | Clears `failedThisVisit`, starts the universe | unchanged | Loading screen |

## Transitions

| Transition | Normal | Reduced motion |
|---|---|---|
| S3 poster swap | The current poster slides off as the other slides in: `scene` (1.2 s), `leave` out and `slide` in | 250 ms fade (`reduced`) |
| Loading → hero | Patch stamps (`arrive`, `open`), hero fades in | Ring fills, 250 ms fade, no stamp |

S3 between pages (Terminal, Enter the universe from another page): the current page slides off, the client-side navigation happens, then the next poster slides in. The root layout and the universe layer persist through the navigation.

## Rules

- **Only "Enter the universe" and "plain view" write `sp:view`.**
- **With `sp:view=plain`,** no universe file is requested on any page until "Enter the universe" is picked. Universe files are the scene's chunks (`universe/files.json` and the manifest itself), the device-check chunk and `/gpu-benchmarks/*`. "Enter the universe" shows from the head script's quick WebGL2 check. Checked by a test that records every request.
- **A failure never writes `sp:view`.** The next reload decides from the table again.
- **Every switch is announced** and moves focus to the new view's `h1` ([hero-dom.md](./hero-dom.md)).
- **Switching to plain view during loading** aborts the downloads that haven't finished and mounts nothing.
- **Blocked storage:** the choice works for the visit and isn't remembered. No error is shown.
