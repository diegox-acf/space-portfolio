/** A resting sky only twinkles, slowly: about 30 pictures a second are as good as all of them. */
const REST_EVERY = 32

/** Says whether the sky needs drawing: at once when something moved, else only now and then. */
export function createGate() {
  let last = ''
  let at = -Infinity
  return {
    /** `picture` names everything that places something. */
    due(picture: string, now: number): boolean {
      if (picture === last && now - at < REST_EVERY) return false
      last = picture
      at = now
      return true
    },
    /** The canvas has been emptied. */
    reset() {
      at = -Infinity
    },
  }
}
