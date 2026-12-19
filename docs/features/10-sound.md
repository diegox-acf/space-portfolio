# 10 · Sound

**Tier:** could · **Depends on:** 02–05 · **Milestone:** M6 Polish + launch

## Goal

Quiet, characterful sound that makes the poster world feel physical: an ambient drone and a few small effects, all made in code. Never before the first click; mute always visible.

## User stories

- As a visitor, sound starts only after I click something (Launch or any button), never on page load.
- As a visitor, I can mute at any time and the site remembers it.

## Behaviour

**Unlock:** the first click on an interactive element (usually **Launch**) creates the audio context. On iPhone this is the same tap that asks for tilt permission.

**Ambient drone:** generated in code with Web Audio ([D-030](../decisions.md)), soft and spacey, started after the unlock, ducked during the warp. No audio file.

**Effects (Web Audio, generated in code, no files)**

| Moment | Sound |
|---|---|
| Button hover / press | Paper tick / soft stamp |
| Launch warp | Rising whoosh |
| Landing | Low thump + chime |
| Card open / close | Paper slide |
| Terminal keys and switches | Relay clacks; CRT hum while open |
| Black hole eats letters | Short descending "zip" per letter |
| Asteroid return (D-055) | Short whoosh, then a crack |
| Gravity trap | Low rumble + "garbage-collected" blip |

**Mute:** in the hero and the HUD, keyboard shortcut **M**, remembered locally. Muted by default? No: on after the first click, unless the visitor muted before.

## Acceptance criteria

- [ ] No audio context is created and no audio file is requested before the first user interaction.
- [ ] Mute works everywhere, persists across visits, and has an accessible label and state.
- [ ] The ambient drone and all effects are generated in code (no audio files) and never clip or stack loudly.
- [ ] The site is fully usable with sound off; no information is carried by sound alone.

## Mobile

Same, with lower default volume.

## Reduced motion

Unchanged (sound is not motion), but the whoosh and rumble are softened.

## Out of scope

Music player, spatial audio, voice-over.

## Open questions

| Question | Default |
|---|---|
| What if the code-made drone sounds thin? | Keep it in code and tune it; a file needs a new decision ([D-030](../decisions.md)) |
| A tiny audio helper library or raw Web Audio? | Raw Web Audio with a small helper |
