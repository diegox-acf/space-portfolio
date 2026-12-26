// What the lamps show (data-model.md › Lamps).
export const ADDRESS_LAMPS = 12
export const DATA_LAMPS = 8

/** `value` as lamps, highest bit first. */
export const bits = (value: number, width: number): boolean[] =>
  Array.from({ length: width }, (_, i) => ((value >> (width - 1 - i)) & 1) === 1)

/** The code of the last character typed. */
export const dataBits = (typed: string): boolean[] =>
  bits(typed ? typed.charCodeAt(typed.length - 1) : 0, DATA_LAMPS)
