# Contract: Security Headers (changes in feature 002)

The policy from [feature 001](../../001-plain-view/contracts/headers.md) stays as it is. This file lists what feature 002 adds around it.

## Page policy (meta tag written by the build)

**Unchanged.** The universe fits inside it ([research.md, R7](../research.md)):

```text
default-src 'self'; script-src 'self' <hashes>; style-src 'self'; img-src 'self';
font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'
```

The head script grows (it now also sets `data-view`). Its hash is recomputed by the build as before.

## Host headers (`vercel.json`)

| Path | New header | Why |
|---|---|---|
| `/gpu-benchmarks/*` | `Cache-Control: public, max-age=31536000, immutable` | The detect-gpu version is in the path ([research.md, R4](../research.md)) |

`Permissions-Policy` already allows `gyroscope=(self)` and `accelerometer=(self)` for tilt; nothing changes.

## Must hold

- No page logs a policy violation: on first load, with the universe loading and running, after every switch and after a forced failure. The feature 01 test grows to cover these.
- No request leaves our domain, including detect-gpu's (its default `benchmarksURL` is unpkg.com).
- Any future need for a worker, WASM, a `blob:` or `data:` URL, or another origin MUST get a decision entry before the policy changes.
