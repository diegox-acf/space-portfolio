import { describe, expect, test } from 'vitest'
import { hasPhoneNumber, isPhoneLink } from '../../content/phone.ts'

// data-model.md › Rules V8 and V9. The numbers are made up.
describe('hasPhoneNumber (V9)', () => {
  test.each([
    'Call +1 555 010 1234',
    'call 555.010.1234 now',
    '555-010-12345',
    '(555) 010-1234',
    '+44 20 7946 0958',
    '+5491155501234',
    'phone: 55501012',
    '+54 9 11 5550-1234',
    '612 - 345 - 678',
    '612   345   678',
    '612–345–678',
    '612/345/678',
    '612_345_678',
    '６１２３４５６７８９',
    '612\u200b345\u200b678',
  ])('finds %s', (text) => expect(hasPhoneNumber(text)).toBe(true))

  test.each([
    'Shipped on 2025-06-14',
    'Since 2023-05',
    '[2025-06]',
    '2021–2022',
    '2019-2021',
    'From 2019 to 2021',
    'Cut invoice time by 50% across 1200 accounts',
    'Version 1.2.3',
    '2025-06-14 2025-07-20',
    '2024-2025-2026',
    'in 2021, 2022 and 2023',
    '',
  ])('does not count %s', (text) => expect(hasPhoneNumber(text)).toBe(false))
})

describe('isPhoneLink (V8)', () => {
  test.each([
    'tel:+15550101',
    'TEL:5550101',
    'sms:5550101',
    'https://wa.me/15550101',
    'https://api.whatsapp.com/send?phone=1',
    'whatsapp://send?phone=1',
    ' tel:1',
    '<tel:1>',
    'callto:x',
    'facetime:x',
    'https://chat.whatsapp.com/x',
  ])('%s is a phone link', (href) => expect(isPhoneLink(href)).toBe(true))
  test.each(['https://github.com/x', 'mailto:hi@example.com', '/contact'])('%s is not', (href) =>
    expect(isPhoneLink(href)).toBe(false),
  )
})
