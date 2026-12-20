import { expect, test } from 'vitest'
import { initial, type Flight } from './game'
import { exploration } from './routeMap'
import { seaLevel } from './tide'
import { terrainHeight } from './section'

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
    cave = initial('high-pass')
  expect(terrainHeight(f, 0)).toBe(f.y)
  expect(terrainHeight(f, 24)).toBe(seaLevel(f))
  expect(terrainHeight(f, f.mission.pickup.x)).toBe(0)
  expect(terrainHeight(cave, 32.5)).toBeCloseTo(6.4)
  expect(terrainHeight(cave, cave.mission.pickup.x)).toBe(0)
})

test('the chasm is open below the skids on the split gallery route', () => {
  const dusk = initial('last-light'),
    quake = initial('high-pass')
  expect(terrainHeight(dusk, 40)).toBeLessThan(-6)
  expect(terrainHeight(dusk, 30)).toBeGreaterThan(1)
  expect(terrainHeight(dusk, 51)).toBeGreaterThan(1)
  expect(terrainHeight(quake, 40)).toBeGreaterThan(3)
})

test('the nighttime landing shelf sits inside the shared shaft', () => {
  const night = initial('below-the-rim')
  const route = ({ mission }: Flight) => mission.setting === 'cave' && mission.route
  expect(route(night)).toBe(route(initial('last-light')))
  expect(route(night)).not.toBe(route(initial('high-pass')))
  expect(terrainHeight(night, night.mission.pickup.x)).toBe(night.mission.pickup.y)
  expect(terrainHeight(night, night.mission.pickup.x - 3.5)).toBe(night.mission.pickup.y)
  expect(terrainHeight(night, night.mission.pickup.x + 3.5)).toBe(night.mission.pickup.y)
})
