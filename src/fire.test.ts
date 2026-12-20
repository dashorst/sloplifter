import { expect, test } from 'vitest'
import { initial, step, type Flight } from './game'
import { blocked, lake } from './fire'

function wait(f: Flight, n: number) {
  for (let i = 0; i < n; i++) step(f, 0, 0)
}

test('a water load needs a sustained hover and a missed drop costs the whole load', () => {
  const f = initial('bucket-run')
  f.x = lake
  f.y = 3
  wait(f, 59)
  expect(f.fire.fill).toBe(59)
  f.y = 5
  wait(f, 1)
  expect(f.fire.fill).toBe(0)
  f.y = 3
  wait(f, 60)
  expect(f.cues).toContain('filled')
  f.x = 44
  step(f, 0, 0, false, true)
  wait(f, 60)
  expect(f.fire.fill).toBe(0)
  expect(blocked(f)).toBe(true)
  expect(f.shots).toEqual([])
})

test('the last fire must be out before anyone boards', () => {
  const f = initial('inferno')
  for (const front of f.fire.fronts) {
    f.x = f.mission.pickup.x
    f.y = 0
    wait(f, 140)
    expect(f.aboard).toBe(0)
    f.x = lake
    f.y = 2
    wait(f, 60)
    f.x = front.x
    f.y = 10
    step(f, 0, 0, false, true)
    wait(f, 75)
    expect(front.out).toBe(true)
  }
  f.x = f.mission.pickup.x
  f.y = 0
  wait(f, 160)
  expect(f.aboard).toBe(1)
})
test('flames damage low flights and a fresh attempt resets the fire', () => {
  const f = initial('twin-fronts')
  f.x = f.fire.fronts[1].x
  f.y = 3
  step(f, 0, 0)
  expect(f.armor).toBe(2)
  expect(initial('twin-fronts').fire.fronts[0].out).toBe(false)
})
