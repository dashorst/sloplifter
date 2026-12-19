import { expect, test } from 'vitest'
import { missionActions } from './missions'

test.each([true, false])('success advances and replay stays on the same mission, cave=%s', cave => {
  const actions = missionActions(cave, 'Mission complete')
  expect(actions.primary.cave).toBe(!cave)
  expect(actions.secondary.cave).toBe(cave)
  expect(actions.secondary.label).toBe('Replay mission')
})
test.each([true, false])('failure defaults to retry, cave=%s', cave => {
  const actions = missionActions(cave, 'Shot down')
  expect(actions.primary).toEqual({ label: 'Retry →', cave })
  expect(actions.secondary.cave).toBe(!cave)
})
