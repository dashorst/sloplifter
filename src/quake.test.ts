import { test, expect } from 'vitest'
import { initial, step } from './game'
import { collapseFailure, collapseSeconds } from './quake'

test('High Pass is double the coastal distance and debris warns before falling', () => {
  const f = initial(true)
  expect(f.pickup).toBe(2 * initial().pickup)
  expect(f.ticksLeft).toBe(collapseSeconds * 60)
  f.x = 44
  f.y = 8
  step(f, 0, 0)
  expect(f.cues).toContain('rumble')
  expect(f.rocks[0].warning).toBe(100)
  for (let i = 0; i < 99; i++) step(f, 0, 0)
  expect(f.armor).toBe(3)
  for (let i = 0; i < 80; i++) step(f, 0, 0)
  expect(f.armor).toBe(2)
  expect(f.rocks[0].falling).toBe(false)
})
test('collapse blocks the entrance even with all survivors aboard', () => {
  const f = { ...initial(true), x: 20, y: 4, aboard: 3, ticksLeft: 1 }
  step(f, 0, 0)
  expect(f.sealed).toBe(true)
  expect(f.end).toBe(collapseFailure)
})
test('survivors already outside can still reach safety', () => {
  const f = { ...initial(true), aboard: 2, ticksLeft: 1 }
  for (let i = 0; i < 250; i++) step(f, 0, 0)
  expect(f.sealed).toBe(true)
  expect(f.saved).toBe(2)
  expect(f.end).toBe('Mission complete')
})
test('starter can complete both High Pass trips before collapse', () => {
  const f = initial(true)
  function fly(ticks: number, x = 0, y = 0) {
    for (let i = 0; i < ticks && !f.end; i++) step(f, x, y)
    if (f.end) expect(f.end, `at ${f.x},${f.y}`).toBe('Mission complete')
  }
  for (let trip = 0; trip < 2; trip++) {
    for (const dir of [1, -1]) {
      fly(dir === 1 ? 40 : 85, 0, 1)
      // Stop short of each marked drop zone until the debris has cleared.
      const traverse = () => {
        for (const [push, brake] of dir === 1
          ? [
              [127, 43],
              [226, 47],
              [321, 47],
            ]
          : [
              [193, 46],
              [226, 47],
              [258, 47],
            ]) {
          fly(push, dir)
          fly(brake, -dir)
          fly(120)
        }
      }
      if (dir === 1) {
        fly(225, dir)
        fly(47, -dir)
        fly(100)
      } else traverse()
      fly(45, 0, dir)
      if (dir === 1) traverse()
      else {
        fly(225, dir)
        fly(47, -dir)
        fly(100)
      }
      fly(dir === 1 ? 111 : 64, 0, -1)
      fly(26, 0, 1)
      fly(60)
      fly(300)
    }
  }
  expect(f.saved).toBe(3)
  expect(f.ticksLeft).toBeGreaterThan(0)
  expect(f.armor).toBe(3)
})
