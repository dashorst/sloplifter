import { expect, test } from 'vitest'
import { initial } from './game'
import { missions } from './missions'
import { darkness, nightLight, rayCount } from './nightLight'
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
test('the standard lamp reaches the shelf from 80 metres without narrowing', () => {
  const f = { ...initial('below-the-rim'), x: 40, y: -8, facing: 0 }
  const beam = nightLight()(f)
  expect(beam.distances[center]).toBeCloseTo(beam.y - f.mission.pickup.y)
  expect(beam.spread).toBe(0.39)
})
test('only the floodlight reaches the shelf from 110 metres above it', () => {
  for (const specs of [loadout(), loadout(['light'])]) {
    const f = { ...initial('below-the-rim', specs), x: 40, y: -5, facing: 0 }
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
test('Last Light is daylit up to the chasm and lamp-lit beyond it', () => {
  const m = missions['last-light']
  const shade = [15, 26, 28, 30, 32, 34, 40, 60].map(x => darkness(m, x))
  expect(shade.slice(0, 2)).toEqual([0, 0])
  expect(shade).toEqual([...shade].sort((a, b) => a - b))
  // Daylight from the entrance still reaches the far side, dimmer the deeper you go.
  expect(darkness(m, 34)).toBeLessThan(0.7)
  expect(darkness(m, 60)).toBeGreaterThan(0.8)
  expect(Math.max(...shade)).toBeLessThan(1)
})
test('Below the Rim is dark everywhere and daylight missions nowhere', () => {
  for (const x of [-5, 0, 15, 40, 60]) {
    expect(darkness(missions['below-the-rim'], x)).toBe(1)
    if (x <= 25) expect(darkness(missions['high-pass'], x)).toBe(0)
    expect(darkness(missions.daisy, x)).toBe(0)
  }
})

test('High Pass fades into darkness and the beam follows its own ridges', () => {
  const f = initial('high-pass')
  expect(darkness(f.mission, 90)).toBeGreaterThan(0.8)
  f.x = 34
  f.y = 9
  f.facing = 0
  expect(nightLight()(f).distances[center]).toBeCloseTo(9.7 - 6.5)
})

test('the optional roof lamp finds the ceiling without changing the forward lamp', () => {
  const f = initial('high-pass', loadout(['roof']))
  f.x = 34
  f.y = 8
  f.facing = 0
  const upper = nightLight(true)(f)
  expect(f.specs.roof).toBe(true)
  expect(upper.distances[center] + upper.y).toBeCloseTo(14)
  expect(nightLight()(f).range).toBe(10)
  expect(loadout().roof).toBe(false)
})

test('the roof lamp leans forward and up along the nose', () => {
  const f = initial('high-pass', loadout(['roof']))
  f.x = 34
  f.y = 8
  for (const facing of [1, -1]) {
    f.facing = facing
    const { angle } = nightLight(true)(f)
    expect(Math.sign(Math.cos(angle))).toBe(facing)
    expect(Math.sin(angle)).toBeGreaterThan(0.6)
    expect(Math.sin(angle)).toBeLessThan(0.9)
  }
})
