# 10 · Sound

**Tier:** could · **Depends on:** 02–05 · **Milestone:** M6 Polish + launch

> **Built and merged (PR #14).**

## Goal

Quiet, characterful sound that makes the poster world feel physical: soft chords in the background and a few small effects of paper and stamps ([D-146](../decisions.md)), all made in code. Never before the visitor's first press; mute always visible.

How it sounds: options **A2, E1, H0 and B1** of [space-sound-study.html](../explorations/space-sound-study.html), with its values.

## User stories

- As a visitor, sound starts only after I press something (a click or a tap anywhere, or a key that flies or looks around), never on page load.
- As a visitor, I can mute at any time and the site remembers it.

## Behaviour

**Unlock:** the first press creates the audio context, and is already heard: the sounds' code is there by then ([D-148](../decisions.md)). A press is a click or a tap anywhere, a finger that held the picture, or a key that flies or looks around; not Tab or Escape ([D-165](../decisions.md)). Until then the mute button shows three dots instead of waves and counts as muted, and pressing it starts the sound. For a visitor who had muted the site, **M** or `mute` may start it too ([D-150](../decisions.md)). On iPhone this is the same tap that asks for tilt permission.

**Background (A2):** four slow chords that melt into each other, generated in code with Web Audio ([D-030](../decisions.md), [D-146](../decisions.md)), started after the unlock, ducked during the warp and in the gravity trap. No audio file.

**Where:** the landing page, the flight and the sky, with the terminal and cards open over them. Plain pages are silent ([D-147](../decisions.md)), and so is the text below the hero, where the mute button is out of sight ([D-149](../decisions.md)).

**Effects (Web Audio, generated in code, no files)**

| Moment | Sound |
|---|---|
| Button press | Soft stamp (pointing at it is silent) |
| Launch warp | Rising whoosh, up to the flash |
| Trips to `/dev/null` and home | The same, as short as the trip |
| Turn to tonight's sky and back | Soft sweep of air |
| Landing | Low thump + chime |
| Card open / close | Paper slide |
| Terminal keys and switches | Relay clacks; CRT hum while open |
| Black hole eats letters | Short descending "zip" per letter, for one round per arrival ([D-147](../decisions.md)) |
| Text fed to the void | The same zip |
| Asteroid return (D-055) | Short whoosh, then a crack as it hits |
| Gravity trap | Low rumble + "garbage-collected" blip |

**Mute (B1):** a round speaker button at the top right of the hero, the flight and the sky, and a switch in Settings; keyboard shortcut **M** in flight, on an open card and in the sky ([D-147](../decisions.md), [D-149](../decisions.md)); `mute` in the terminal; remembered locally. Muted by default? No: on after the first press, unless the visitor muted before.

## Acceptance criteria

- [x] No audio context is created and no audio file is requested before the first user interaction.
- [x] Mute works everywhere there is sound, persists across visits, and has an accessible label and state.
- [x] The chords and all effects are generated in code (no audio files) and never clip or stack loudly.
- [x] The site is fully usable with sound off; no information is carried by sound alone.

## Mobile

Same, with lower default volume.

## Reduced motion

Unchanged (sound is not motion), but the whoosh and rumble are softened.

## Out of scope

Music player, spatial audio, voice-over.

## Open questions

| Question | Default |
|---|---|
| What if the code-made background sounds thin? | Keep it in code and tune it; a file needs a new decision ([D-030](../decisions.md)) |
| A tiny audio helper library or raw Web Audio? | Raw Web Audio with a small helper |
