// Building the System takes a few hundred milliseconds on a phone, while a shared link's page is
// being read behind it: done in slices, with a pause after each where taps and scrolling get
// through (quality.md: INP under 200 ms; research R9).
import type { SystemWorld } from './assemble.ts'

/** The build, one step per slice. Its own `finally` frees what it made when it is abandoned. */
export type SystemSteps = Generator<void, SystemWorld>

/** The next task: later than anything the visitor just did, sooner than a timer. */
const pause = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(null)
  })

/** Runs the steps to the end, or returns null once `cancelled`. */
export async function buildInSlices(
  steps: SystemSteps,
  cancelled: () => boolean,
): Promise<SystemWorld | null> {
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
    await pause()
    if (cancelled()) return null
  }
}

/** Stops a build where it is and frees what it made, at once: the next scene shares the caches. */
export function abandon(steps: SystemSteps): void {
  steps.return(undefined as unknown as SystemWorld)
}
