// "use my location" (contracts/screen.md; research R13): one question per press, for a rough position.
import { skyMotion } from '../../tokens/generated/sky.ts'
import { exactStore, type NoLocation } from './exact.ts'

/** A position the browser found this long ago is fine, in ms. */
const RECENT = 600_000

export const canAskLocation = () => 'geolocation' in navigator

/** Whether an earlier no still counts. Asking for this shows no question; not every browser can tell. */
async function isBlocked(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: 'geolocation' })).state === 'denied'
  } catch {
    return false
  }
}

const locate = () =>
  new Promise<GeolocationPosition>((found, not) =>
    // The time limit starts when the visitor has said yes: the question itself may stay open.
    navigator.geolocation.getCurrentPosition(found, not, {
      enableHighAccuracy: false,
      timeout: skyMotion.locationWait,
      maximumAge: RECENT,
    }),
  )

/** Only the latest question's no counts; a yes counts whenever it comes. */
let question = 0
let askedAt = -Infinity

/**
 * A press while the browser is still asking does nothing at first. After the time limit it asks again:
 * a browser whose question was closed without a choice may never answer (FR-026).
 */
export async function askLocation(): Promise<void> {
  const now = performance.now()
  if (exactStore.getState().asking && now - askedAt < skyMotion.locationWait) return
  if (!canAskLocation()) return
  askedAt = now
  const mine = ++question
  const answer = (no: NoLocation) => {
    if (mine === question) exactStore.setState({ asking: false, no })
  }
  exactStore.setState({ asking: true, no: null })
  if (await isBlocked()) return answer('blocked')
  try {
    const { latitude: lat, longitude: lon } = (await locate()).coords
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return answer('failed')
    question++
    exactStore.setState({ spot: { lat, lon }, asking: false, no: null })
  } catch (error) {
    const { code } = error as Partial<GeolocationPositionError>
    answer(code === 1 ? 'refused' : code === 3 ? 'timeout' : 'failed')
  }
}
