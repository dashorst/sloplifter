import { expect, test } from 'vitest'
import { initial } from './game'
import { exploration } from './routeMap'
import { terrainHeight, seaLevel } from './tide'

test('chart retains explored terrain on return and resets on restart', () => {
  const scan = exploration(),
    f = initial()
  expect(scan(f, 0, 20)).toEqual({ left: -10, right: 10 })
  expect(scan(f, 16, 20)).toEqual({ left: -10, right: 26 })
  expect(scan(f, 0, 12)).toEqual({ left: -10, right: 26 })
  expect(scan(initial(), 0, 12)).toEqual({ left: -6, right: 6 })
})
test('altitude reference follows the tide, pads and sloping cave floor', () => {
  const f = initial(),
    cave = initial(true)
  expect(terrainHeight(f, 0)).toBe(f.y)
  expect(terrainHeight(f, 24)).toBe(seaLevel(f.ticksLeft))
  expect(terrainHeight(f, f.pickup)).toBe(0)
  expect(terrainHeight(cave, 32.5)).toBeCloseTo(6.4)
  expect(terrainHeight(cave, cave.pickup)).toBe(0)
})
