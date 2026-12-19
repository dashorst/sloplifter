import { expect, test } from 'vitest'
import { initial } from './game'
import { nightLight, rayCount } from './nightLight'
import { loadout } from './upgrades'

const center = (rayCount - 1) / 2
test('a beam over the open shaft produces no reflected light', () => {
  const f = { ...initial('below-the-rim'), x: 40, y: 4, facing: 0 }
  const beam = nightLight()(f)
  expect(beam.distances.every(d => d === beam.range)).toBe(true)
  expect(beam.bounce.every(v => v === 0)).toBe(true)
})
test('the landing shelf clips the light and reflects it upward', () => {
  const f = { ...initial('below-the-rim'), x: 40, y: -13, facing: 0 }
  const trace = nightLight()
  const beam = trace(f)
  expect(beam.distances[center]).toBeCloseTo(beam.y - f.mission.pickup.y)
  for (let i = 0; i < beam.bounce.length; i += 4) {
    expect(beam.bounce[i + 1]).toBeCloseTo(f.mission.pickup.y)
    expect(beam.bounce[i + 3]).toBeGreaterThan(0)
  }
  f.armor = 0
  expect(trace(f).bounce.every(v => v === 0)).toBe(true)
})
test('only the floodlight reaches the shelf from 100 metres above it', () => {
  for (const specs of [loadout(), loadout(['light'])]) {
    const f = { ...initial('below-the-rim', specs), x: 40, y: -6, facing: 0 }
    const beam = nightLight()(f)
    expect(beam.distances[center] < beam.range).toBe(specs.light)
  }
})
test('turning the lamp toward the left shaft wall stops the beam there', () => {
  const f = { ...initial('below-the-rim', loadout(['light'])), x: 38, y: -5, facing: -1 }
  const trace = nightLight()
  const left = trace(f)
  expect(left.distances[center]).toBeLessThan(6)
  f.facing = 1
  expect(trace(f).distances[center]).toBeGreaterThan(8)
})
