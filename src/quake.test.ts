import { loadout } from './upgrades'
import { test, expect } from 'vitest'
import { initial, step } from './game'
import { collapseFailure, collapseSeconds } from './quake'

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
test('zero delay starts the rock falling on the tremor tick', () => {
  const rolls = [0, 0, 0, 0, 0.5, 0]
  const f = initial('high-pass', undefined, () => rolls.shift() ?? 0)
  expect(f.pickup).toBe(96)
  expect(f.ticksLeft).toBe(collapseSeconds * 60)
  expect(f.rocks.length).toBeGreaterThan(10)
  for (let i = 1; i < f.rocks.length; i++) expect(f.rocks[i].x - f.rocks[i - 1].x).toBeLessThan(8)
  f.x = 43
  f.y = 8
  f.vx = 0.1
  f.nextShake = 1
  step(f, 0, 0)
  expect(f.cues).toContain('rumble')
  const b = f.rocks.find(r => r.x === 44)!
  expect(b.warning).toBe(0)
  expect(b.falling).toBe(true)
  expect(b.y).toBeLessThan(b.roof)
  expect(f.armor).toBe(3)
  for (let i = 0; i < 100; i++) step(f, 0, 0)
  expect(f.armor).toBe(2)
  expect(b.falling).toBe(false)
})
test('tremors can pass without a fall and repeat on different counters', () => {
  const f = initial('high-pass', undefined, seeded(10))
  f.x = 44
  f.y = 8
  const gaps = new Set<number>()
  expect(f.nextShake).toBeGreaterThanOrEqual(300)
  let quiet = 0
  for (let i = 0; i < 3000; i++) {
    step(f, 0, 0)
    if (f.cues.includes('rumble')) {
      gaps.add(f.nextShake)
      expect(f.nextShake).toBeGreaterThan(480)
      if (!f.rocks.some(b => b.warning || b.falling)) quiet++
    }
  }
  expect(gaps.size).toBeGreaterThan(2)
  expect(quiet).toBeGreaterThan(0)
})
test('final quakes last longer, repeat sooner and can drop multiple rocks', () => {
  const early = initial('high-pass', undefined, () => 0.1)
  const late = initial('high-pass', undefined, () => 0.1)
  late.ticksLeft = 180
  for (const f of [early, late]) {
    f.x = 50
    f.y = 8
    f.nextShake = 1
    step(f, 0, 0)
  }
  expect(late.shake).toBeGreaterThan(early.shake)
  expect(late.nextShake).toBeLessThan(early.nextShake)
  expect(late.rocks.filter(b => b.warning)).toHaveLength(2)
})
test('collapse blocks the entrance even with all survivors aboard', () => {
  const f = { ...initial('high-pass'), x: 20, y: 4, exited: 2, saved: 2, aboard: 1, ticksLeft: 1 }
  step(f, 0, 0)
  expect(f.sealed).toBe(true)
  expect(f.end).toBe(collapseFailure)
})
test('survivors already outside can still reach safety', () => {
  const f = { ...initial('high-pass', loadout(['seats'])), aboard: 2, ticksLeft: 1 }
  for (let i = 0; i < 250; i++) step(f, 0, 0)
  expect(f.sealed).toBe(true)
  expect(f.saved).toBe(2)
  expect(f.end).toBe('Mission complete')
})
test.each([loadout(), loadout(['seats'])])(
  'High Pass is completable with $capacity seats',
  specs => {
    const f = initial('high-pass', specs, seeded(42))
    function fly(ticks: number, x = 0, y = 0) {
      for (let i = 0; i < ticks && !f.end; i++) step(f, x, y)
      if (f.end) expect(f.end, `at ${f.x},${f.y}`).toBe('Mission complete')
    }
    for (let trip = 0; trip < Math.ceil(3 / specs.capacity); trip++) {
      for (const dir of [1, -1]) {
        fly(dir === 1 ? 40 : 85, 0, 1)
        while (f.rocks.some(b => b.warning || b.falling) && !f.end) fly(1)
        fly(dir === 1 ? 225 : 609, dir)
        fly(47, -dir)
        fly(80)
        fly(45, 0, dir)
        fly(dir === 1 ? 609 : 225, dir)
        fly(47, -dir)
        fly(80)
        fly(dir === 1 ? 111 : 64, 0, -1)
        fly(26, 0, 1)
        fly(60)
        fly(170)
      }
    }
    expect(f.saved).toBe(3)
    expect(f.ticksLeft).toBeGreaterThan(0)
    expect(f.armor).toBeGreaterThan(0)
    expect(f.end).toBe('Mission complete')
  },
)
test('a late tremor can still pass without debris', () => {
  const f = initial('high-pass', undefined, () => 0.99)
  f.x = 50
  f.y = 8
  f.ticksLeft = 125
  f.nextShake = 1
  step(f, 0, 0)
  expect(f.shake).toBeGreaterThan(60)
  expect(f.cues).toContain('rumble')
  expect(f.rocks.every(b => !b.warning && !b.falling)).toBe(true)
})
test('the same part of the tunnel can shed rocks again without leaving it', () => {
  const f = initial('high-pass', undefined, () => 0)
  f.x = 44
  f.y = 8
  const times: number[] = []
  for (let i = 0; i < 1200; i++) {
    step(f, 0, 0)
    if (f.rocks.some(b => b.falling && b.vy > -0.4)) times.push(i)
  }
  expect(times.length).toBeGreaterThan(1)
})
test.each([
  [collapseSeconds * 60, 127],
  [1800, 119],
  [2, 102],
])('maximum release delay at %i ticks remaining', (ticks, max) => {
  const f = initial('high-pass')
  f.x = 44
  f.y = 8
  f.ticksLeft = ticks
  f.nextShake = 1
  const rolls = [0, 0, 0, 0, 0.999999, 0.99]
  f.random = () => rolls.shift() ?? 0
  step(f, 0, 0)
  const b = f.rocks.find(r => r.warning > 0)!
  // The tremor tick consumes the first stationary tick.
  expect(b.warning).toBe(max - 1)
  expect(b.y).toBe(b.roof)
})
