// Device tilt on phones (FR-014; motion.md › Parallax X1). It listens at once: Android sends
// readings without asking. Where the browser can ask permission (iOS), it is asked on the first tap
// on the hero's sky, never from a control and never under reduced motion; iOS sends nothing until
// it is granted. Until a reading arrives, and in landscape (where the device axes turn), the scene
// drifts on its own. Readings stay in memory only.
import { tiltInput, type Input } from '../logic/parallax.ts'
import { onSky } from './sky.ts'

type PermissionCtor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

/** True when the screen is turned sideways. */
function landscape(): boolean {
  const angle = typeof screen !== 'undefined' ? (screen.orientation?.angle ?? 0) : 0
  return angle % 180 !== 0
}

export function createTilt(reduced: () => boolean) {
  let reading: Input | null = null
  const onOrientation = (event: DeviceOrientationEvent) => {
    if (event.gamma === null || event.beta === null) return
    reading = tiltInput(event.gamma, event.beta, reading ?? undefined)
  }
  // Only phones and tablets use tilt; elsewhere the sensor isn't asked for at all.
  const touch = window.matchMedia('(pointer: coarse)').matches
  const Ctor =
    typeof DeviceOrientationEvent === 'undefined' || !touch
      ? undefined
      : (DeviceOrientationEvent as PermissionCtor)
  if (Ctor) window.addEventListener('deviceorientation', onOrientation)

  // iOS only accepts the request from a finished tap, so `click`. The handler stays until the
  // visitor answers; a call that fails (no tap credit, say) is tried again on the next tap.
  let onTap: ((event: MouseEvent) => void) | null = null
  let asking = false
  const stopAsking = () => {
    if (onTap) document.removeEventListener('click', onTap)
    onTap = null
  }
  if (Ctor && typeof Ctor.requestPermission === 'function') {
    const ask = Ctor.requestPermission.bind(Ctor)
    onTap = (event: MouseEvent) => {
      if (asking || reduced() || !onSky(event.target, event.clientY)) return
      asking = true
      let answer: Promise<'granted' | 'denied'>
      try {
        answer = ask()
      } catch {
        asking = false
        return
      }
      // Granted: the listener above starts receiving. Denied: the drift goes on, and we stop asking.
      answer.then(stopAsking, () => {}).finally(() => (asking = false))
    }
    document.addEventListener('click', onTap)
  }

  return {
    /** The latest tilt, or null: no permission, no sensor, no reading yet, or landscape. */
    read(): Input | null {
      return reading && !landscape() ? reading : null
    },
    dispose() {
      window.removeEventListener('deviceorientation', onOrientation)
      stopAsking()
    },
  }
}
