// The star file as numbers (data-model.md › Star). `data/stars.ts` holds them column by column.

export interface StarList {
  count: number
  /** Unit vectors on the equator of J2000: x to the spring point, z to the pole; three per star. */
  directions: Float64Array
  /** Brighter is smaller; the list is sorted by it. */
  mag: Float32Array
  /** 0 is cream, 1 is sun-yellow. */
  tint: Float32Array
}

export function unpackStars(packed: string, count: number): StarList {
  // Without the word in front.
  const bytes = Uint8Array.from(atob(packed.slice(packed.indexOf('|') + 1)), (c) => c.charCodeAt(0))
  if (bytes.length !== count * 6) throw new Error('The star file is damaged')
  const view = new DataView(bytes.buffer)
  const directions = new Float64Array(count * 3)
  const mag = new Float32Array(count)
  const tint = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const ra = (view.getUint16(i * 2, true) / 65536) * 2 * Math.PI
    const dec = (view.getInt16((count + i) * 2, true) / 32767) * (Math.PI / 2)
    directions[i * 3] = Math.cos(dec) * Math.cos(ra)
    directions[i * 3 + 1] = Math.cos(dec) * Math.sin(ra)
    directions[i * 3 + 2] = Math.sin(dec)
    mag[i] = view.getUint8(count * 4 + i) / 32 - 1.5
    tint[i] = view.getUint8(count * 5 + i) / 255
  }
  return { count, directions, mag, tint }
}
