# Contract: Commands and Build Checks (changes in feature 002)

Builds on [feature 001's commands contract](../../001-plain-view/contracts/commands.md). Only the changes are listed.

## `pnpm build`

```text
check content  →  copy GPU benchmarks  →  next build  →  finalize export
                  node_modules/detect-gpu   static HTML     + write out/universe/files.json
                  → public/gpu-benchmarks/  in out/           (the universe's chunks and sizes)
                    <version>/ (git-ignored)
```

- **The benchmark copy** also runs before `pnpm dev`.
- **Finalize step:** it fails the build with one line if it can't find the universe's chunks (the marker string or the chunk list is missing):

```text
Finalize: universe chunks not found (marker "sp:universe-entry"). The loading ring would have no real progress.
```

`out/universe/files.json`:

```json
{ "files": [{ "path": "/_next/static/chunks/…js", "bytes": 912345 }], "bytes": 1001234 }
```

`bytes` are raw (uncompressed) sizes, because streaming reads count decoded bytes.

## `pnpm check:size`

Two new lines after the per-page lines, and two new ways to fail:

```text
Hero: 281.4 KB (Brotli) of 1 MB · universe chunks 270.7 KB + largest GPU benchmark 10.7 KB
First load: no 3D code on any page
```

| Fails when | Message |
|---|---|
| Any page's first-load scripts contain `WebGLRenderer` | `First load: 3D code found in <page> (<script>)` |
| Universe chunks + largest benchmark file > 1 MB Brotli | `Hero: <size> is over 1 MB` |
| A page is over 150 KB (as before) | as before |

## `pnpm tokens`

Also generates the new `heroLoop`, `parallax`, `plainOffer` and `pull` groups ([data-model.md](../data-model.md)).

## CI

There are no new steps. The size check, the build and Playwright already run. Playwright's end-to-end setup adds the GPU-name init script for the universe tests ([research.md, R8](../research.md)).
