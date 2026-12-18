import { expect, test } from 'vitest'

// Deliberately failing (T073): proves that a red CI check blocks the merge. This branch is deleted.
test('the CI gate blocks a failing change', () => {
  expect(1 + 1).toBe(3)
})
