import { expect, test } from 'vitest'
import { initial, step } from './game'
import { floodFailure, tideTicks } from './tide'

test('two alerts precede the flood, without damaging the helicopter', () => {
  const f = initial()
  const warnings: number[] = []
  for (let i = 0; i < tideTicks; i++) {
    step(f, 0, 0)
    if (f.cues.includes('alert')) warnings.push(f.ticksLeft)
  }
  expect(warnings).toEqual([600, 300, 0])
  expect(f.end).toBe(floodFailure)
  expect(f.cues).toEqual(['alert'])
  expect(f.armor).toBe(3)
  expect(initial().ticksLeft).toBe(tideTicks)
})
test('one islander left behind is still in danger', () => {
  const f = { ...initial(), aboard: 2, x: 48, y: 4, ticksLeft: 1 }
  step(f, 0, 0)
  expect(f.end).toBe(floodFailure)
})
test('boarding the last person on the final tick beats the tide', () => {
  const f = { ...initial(), aboard: 2, x: 48, timer: 17, ticksLeft: 1 }
  f.people[2].x = 47.54
  step(f, 0, 0)
  expect(f.aboard).toBe(3)
  for (let i = 0; i < 60; i++) step(f, 0, 1)
  expect(f.ticksLeft).toBe(1)
  expect(f.end).toBe('')
})
test('High Pass remains untimed', () => {
  const f = initial(true)
  for (let i = 0; i <= tideTicks; i++) step(f, 0, 0)
  expect(f.ticksLeft).toBe(tideTicks)
  expect(f.end).toBe('')
})
