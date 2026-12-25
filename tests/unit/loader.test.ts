import { describe, expect, test, vi } from 'vitest'
import { MANIFEST_URL, loadUniverse } from '../../src/universe/loader.ts'
import type { LoadProgress, UniverseModule } from '../../src/state/universe-types.ts'

// research.md R5; data-model.md › Loading progress. The loader streams the listed files, counting
// bytes, then imports the entry, which the browser serves from its cache.
const scene: UniverseModule = { Universe: () => null }
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const bytes = (...pieces: number[]) =>
  new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const size of pieces) controller.enqueue(new Uint8Array(size))
        controller.close()
      },
    }),
  )

/** A fetch that answers from a table; `hold` paths never answer until aborted. */
function server(routes: Record<string, () => Response>, hold: string[] = []) {
  const seen: { path: string; signal: AbortSignal | undefined }[] = []
  const fetchImpl = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input)
    seen.push({ path, signal: init?.signal ?? undefined })
    if (hold.includes(path)) {
      return new Promise<Response>((_, reject) =>
        init?.signal?.addEventListener('abort', () => reject(new DOMException('', 'AbortError'))),
      )
    }
    const route = routes[path]
    return Promise.resolve(route ? route() : new Response('', { status: 404 }))
  }) as unknown as typeof fetch
  return { fetchImpl, seen }
}

const manifest = {
  files: [
    { path: '/_next/static/chunks/a.js', bytes: 30 },
    { path: '/_next/static/chunks/b.js', bytes: 70 },
  ],
  bytes: 100,
}

describe('loadUniverse', () => {
  test('an arrival reads the System\u2019s files too, and counts both (feature 004)', async () => {
    const { fetchImpl, seen } = server({
      [MANIFEST_URL]: () =>
        json({
          ...manifest,
          system: { files: [{ path: '/_next/static/chunks/s.js', bytes: 50 }], bytes: 50 },
        }),
      '/_next/static/chunks/a.js': () => bytes(30),
      '/_next/static/chunks/b.js': () => bytes(70),
      '/_next/static/chunks/s.js': () => bytes(50),
    })
    const reports: LoadProgress[] = []
    const options = {
      signal: new AbortController().signal,
      onProgress: (progress: LoadProgress) => reports.push(progress),
      fetchImpl,
      importScene: async () => scene,
    }
    await loadUniverse({ ...options, arriving: true })
    expect(reports.at(-1)).toMatchObject({ bytesRead: 150, bytesTotal: 150, codeLoaded: true })
    seen.length = 0
    await loadUniverse(options)
    expect(seen.map((request) => request.path)).not.toContain('/_next/static/chunks/s.js')
    expect(reports.at(-1)).toMatchObject({ bytesRead: 100, bytesTotal: 100 })
  })

  test('streams every listed file, counting bytes, then imports the entry', async () => {
    const { fetchImpl } = server({
      [MANIFEST_URL]: () => json(manifest),
      '/_next/static/chunks/a.js': () => bytes(10, 20),
      '/_next/static/chunks/b.js': () => bytes(70),
    })
    const reports: LoadProgress[] = []
    const importScene = vi.fn(async () => scene)
    const result = await loadUniverse({
      signal: new AbortController().signal,
      onProgress: (p) => reports.push(p),
      fetchImpl,
      importScene,
    })
    expect(result).toBe(scene)
    expect(reports[0]).toEqual({
      manifest: 'listed',
      bytesRead: 0,
      bytesTotal: 100,
      codeLoaded: false,
    })
    expect(reports.map((p) => p.bytesRead)).toEqual(
      [...reports.map((p) => p.bytesRead)].sort((a, b) => a - b),
    )
    expect(reports.at(-2)?.bytesRead).toBe(100)
    expect(reports.at(-1)).toMatchObject({ codeLoaded: true, bytesRead: 100 })
    expect(importScene).toHaveBeenCalledOnce()
  })

  test('without a manifest (404), steps through milestones and imports at once', async () => {
    const { fetchImpl, seen } = server({})
    const reports: LoadProgress[] = []
    await loadUniverse({
      signal: new AbortController().signal,
      onProgress: (p) => reports.push(p),
      fetchImpl,
      importScene: async () => scene,
    })
    expect(seen.map((s) => s.path)).toEqual([MANIFEST_URL])
    expect(reports).toEqual([
      { manifest: 'missing', bytesRead: 0, bytesTotal: 0, codeLoaded: false },
      { manifest: 'missing', bytesRead: 0, bytesTotal: 0, codeLoaded: true },
    ])
  })

  test('a manifest that answers with an error, or is not a file list, fails the load', async () => {
    const broken = server({ [MANIFEST_URL]: () => new Response('', { status: 500 }) })
    await expect(
      loadUniverse({
        signal: new AbortController().signal,
        onProgress: () => {},
        fetchImpl: broken.fetchImpl,
      }),
    ).rejects.toThrow(/answered 500/)
    const wrong = server({ [MANIFEST_URL]: () => json({ files: 'nope' }) })
    await expect(
      loadUniverse({
        signal: new AbortController().signal,
        onProgress: () => {},
        fetchImpl: wrong.fetchImpl,
      }),
    ).rejects.toThrow(/not a file list/)
  })

  test('one missing file fails the load and stops the other downloads', async () => {
    const { fetchImpl, seen } = server({ [MANIFEST_URL]: () => json(manifest) }, [
      '/_next/static/chunks/b.js',
    ])
    const importScene = vi.fn(async () => scene)
    await expect(
      loadUniverse({
        signal: new AbortController().signal,
        onProgress: () => {},
        fetchImpl,
        importScene,
      }),
    ).rejects.toThrow(/a\.js answered 404/)
    expect(seen.find((s) => s.path.endsWith('b.js'))?.signal?.aborted).toBe(true)
    expect(importScene).not.toHaveBeenCalled()
  })

  test('an abort mid-download rejects and imports nothing', async () => {
    const { fetchImpl } = server(
      { [MANIFEST_URL]: () => json(manifest), '/_next/static/chunks/a.js': () => bytes(30) },
      ['/_next/static/chunks/b.js'],
    )
    const controller = new AbortController()
    const importScene = vi.fn(async () => scene)
    const loading = loadUniverse({
      signal: controller.signal,
      onProgress: () => {},
      fetchImpl,
      importScene,
    })
    await vi.waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(3))
    controller.abort()
    await expect(loading).rejects.toThrow()
    expect(importScene).not.toHaveBeenCalled()
  })

  test('an abort while the import runs drops its result', async () => {
    const { fetchImpl } = server({})
    const controller = new AbortController()
    const loading = loadUniverse({
      signal: controller.signal,
      onProgress: () => {},
      fetchImpl,
      importScene: async () => {
        controller.abort()
        return scene
      },
    })
    await expect(loading).rejects.toThrow()
  })

  test('a response without a stream still counts its bytes', async () => {
    const noStream = {
      ok: true,
      status: 200,
      body: null,
      arrayBuffer: async () => new ArrayBuffer(30),
    }
    const { fetchImpl } = server({
      [MANIFEST_URL]: () => json({ files: [manifest.files[0]], bytes: 30 }),
      '/_next/static/chunks/a.js': () => noStream as unknown as Response,
    })
    const reports: LoadProgress[] = []
    await loadUniverse({
      signal: new AbortController().signal,
      onProgress: (p) => reports.push(p),
      fetchImpl,
      importScene: async () => scene,
    })
    expect(reports.at(-2)?.bytesRead).toBe(30)
  })
})
