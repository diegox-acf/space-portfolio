// Tonight's sky for the visitor, now: for the plain page and the terminal, which load the calculation
// when they need it.
import type { Tonight } from './tonight.ts'

export const workOut = async (): Promise<Tonight> => {
  // The whole module: taken apart here, the build would drop the marker the size check looks for.
  const sky = await import('./index.ts')
  return sky.tonightAt(sky.placeNow(), Date.now())
}
