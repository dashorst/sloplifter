import { loadout } from './upgrades'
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
  expect(f.end).toBe('')
  expect(f.people).toHaveLength(2)
  expect(f.aboard).toBe(2)
})
test('boarding the last person on the final tick beats the tide', () => {
  const f = {
    ...initial(false, loadout(['seats'])),
    aboard: 2,
    x: 48,
    y: 0,
    timer: 17,
    ticksLeft: 1,
  }
  f.people[2].x = 47.54
  step(f, 0, 0)
  expect(f.aboard).toBe(3)
  for (let i = 0; i < 60; i++) step(f, 0, 1)
  expect(f.ticksLeft).toBe(1)
  expect(f.end).toBe('')
})
test('High Pass runs on its own longer deadline', () => {
  const f = initial(true)
  for (let i = 0; i <= tideTicks; i++) step(f, 0, 0)
  expect(f.ticksLeft).toBeGreaterThan(tideTicks)
  expect(f.end).toBe('')
})
test('the raised pad stays dry and Rising Tide has no patrols', () => {
  const f = initial()
  expect(f.tanks).toHaveLength(0)
  expect(f.y).toBeGreaterThan(1.25)
  f.ticksLeft = 2
  step(f, 0, 0)
  expect(f.end).toBe('')
})
test('rising water catches low helicopters in open water', () => {
  const f = { ...initial(), x: 24, y: 0.5 }
  step(f, 0, 0)
  expect(f.end).toBe('')
  f.ticksLeft = 120
  step(f, 0, 0)
  expect(f.end).toBe('Lost at sea')
})
test('a low return approach strikes the cliff', () => {
  const f = { ...initial(), x: 6, y: 1, heading: -1, facing: -1 }
  step(f, 0, 0)
  expect(f.end).toContain('Cliff')
})
