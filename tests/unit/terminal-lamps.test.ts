import { expect, test } from 'vitest'
import { bits, dataBits } from '../../src/terminal/lamps.ts'

// data-model.md › Lamps.
const shown = (lamps: boolean[]) => lamps.map(Number).join('')

test('a number as lamps, highest bit first', () => {
  expect(shown(bits(5, 12))).toBe('000000000101')
  expect(shown(bits(0, 8))).toBe('00000000')
  expect(shown(bits(4096 + 1, 12))).toBe('000000000001')
})

test('DATA is the last character typed, its lowest 8 bits', () => {
  expect(shown(dataBits('ls'))).toBe('01110011')
  expect(shown(dataBits('€'))).toBe('10101100')
  expect(shown(dataBits(''))).toBe('00000000')
})
