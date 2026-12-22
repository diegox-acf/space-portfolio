# Contract: Commands and Build Checks (changes in feature 003)

Builds on [feature 002's commands contract](../../002-loading-and-hero/contracts/commands.md). Only the changes are listed.

## `pnpm build`

The finalize step also finds the System's chunks (marker `sp:system-entry`) and lists them as a second group ([research R1](../research.md)):

```json
{
  "files": [{ "path": "/_next/static/chunks/…js", "bytes": 912345 }],
  "bytes": 1001234,
  "system": { "files": [{ "path": "/_next/static/chunks/…js", "bytes": 123456 }], "bytes": 123456 }
}
```

- `files` stays the hero's list, so the loading ring still counts only the hero. Chunks the hero already lists, and first-paint chunks, are left out of `system`.
- It fails the build with one line if the System's chunks can't be found:

```text
Finalize: system chunks not found (marker "sp:system-entry"). The size check couldn't measure the whole world.
```

## `pnpm check:size`

One new line after the hero line, and two new ways to fail:

```text
Hero: 247.6 KB (Brotli) of 1 MB · universe chunks 236.9 KB + largest GPU benchmark 10.7 KB
Whole world: 288.1 KB (Brotli) of 4 MB · hero 247.6 KB + system 40.5 KB
First load: no 3D code on any page
```

| Fails when | Message |
|---|---|
| Hero + System > 4 MB Brotli | `Whole world: <size> is over 4 MB` |
| A System chunk is in the hero's list (the split broke) | `Hero: the system chunk <path> is in the hero's files` |
| A System chunk is in any page's first-load scripts | `First load: system chunk <path> in <page>` |
| As feature 002 | as before |

## `pnpm tokens`

Also generates `warp`, `flight`, `autopilot`, `cameras`, `orbits`, `touch`, `ambient`, `duration.warpReturn` and `duration.warpFlash` ([data-model.md](../data-model.md) › Tokens).

## CI

No new steps. Playwright's universe setup (the GPU-name init script) also installs three's devtools hook for the flight specs ([research R10](../research.md)).
