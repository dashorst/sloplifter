import { expect, test } from 'vitest'
import { equip, fresh, loadout, reward } from './upgrades'
import { initial, step } from './game'

test('credits buy gear once, with free refits and no overdraft', () => {
  const p = fresh()
  equip(p, 'armor')
  expect(p.owned).toEqual([])
  p.credits = reward(3, true)
  expect(p.credits).toBe(400)
  equip(p, 'armor')
  expect(loadout(p.active)).toMatchObject({ capacity: 1, maxHealth: 4 })
  equip(p, 'armor')
  expect(loadout(p.active)).toMatchObject({ capacity: 2, maxHealth: 3 })
  equip(p, 'armor')
  expect(p.credits).toBe(200)
  expect(p.owned).toEqual(['armor'])
})
test('speed and handling have independent effects', () => {
  const standard = initial(),
    nimble = initial(false, loadout(['handling'])),
    fast = initial(false, loadout(['speed']))
  for (const f of [standard, nimble, fast]) {
    f.y = 8
    step(f, -1, 0)
  }
  expect(nimble.facing).toBeLessThan(standard.facing)
  expect(nimble.vx).toBeLessThan(standard.vx)
  for (const f of [standard, nimble, fast]) {
    f.x = 0
    for (let i = 0; i < 420; i++) {
      f.x = 15
      step(f, 1, 0)
    }
  }
  expect(nimble.vx).toBeCloseTo(standard.vx)
  expect(fast.vx).toBeCloseTo(9.375)
  step(standard, 0, 0)
  step(nimble, 0, 0)
  expect(nimble.vx).toBeLessThan(standard.vx)
})
test('weapon feeds shorten both cooldowns', () => {
  const f = initial(false, loadout(['weapons', 'light']))
  f.y = 8
  step(f, 0, 0, true, true)
  expect(f.cooldown).toBeCloseTo(0.105)
  expect(f.bombDelay).toBeCloseTo(0.6)
  expect(f.specs.light).toBe(true)
})
test.each([loadout(), loadout(['armor']), loadout(['seats', 'armor'])])(
  'coastal rescue works with $capacity seats',
  specs => {
    const f = initial(false, specs)
    function fly(n: number, x = 0, y = 0) {
      for (let i = 0; i < n && !f.end; i++) step(f, x, y)
    }
    for (let trip = 0; trip < Math.ceil(3 / specs.capacity); trip++) {
      for (const dir of [1, -1]) {
        fly(dir === 1 ? 30 : 60, 0, 1)
        fly(414, dir)
        // Descend while countersteering, then let residual lift settle the skids.
        const descent = dir === 1 ? 66 : 36
        fly(Math.min(43, descent), -dir, -1)
        if (descent > 43) fly(descent - 43, 0, -1)
        else fly(43 - descent, -dir)
        fly(140)
        expect(f.aboard, f.end).toBe(
          dir === 1 ? Math.min(specs.capacity, 3 - trip * specs.capacity) : 0,
        )
      }
    }
    fly(200)
    expect(f.saved).toBe(3)
    expect(f.end).toBe('Mission complete')
  },
)
