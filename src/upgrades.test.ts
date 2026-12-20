import { expect, test } from 'vitest'
import { equip, loadout, type Gear } from './upgrades'
import { reward, repairCost } from './campaign'
import { initial, step } from './game'

const fresh = (): Gear => ({ credits: 0, owned: [], active: [] })

test('credits buy gear once, with free refits and no overdraft', () => {
  const p = fresh()
  equip(p, 'armor')
  expect(p.owned).toEqual([])
  p.credits = reward(3, true)
  expect(p.credits).toBe(400)
  equip(p, 'armor')
  expect(loadout(p.active)).toMatchObject({ capacity: 1, maxHealth: 4 })
  equip(p, 'armor')
  expect(loadout(p.active)).toMatchObject({ capacity: 1, maxHealth: 3 })
  equip(p, 'armor')
  expect(p.credits).toBe(200)
  expect(p.owned).toEqual(['armor'])
})
test('speed and handling have independent effects', () => {
  const standard = initial(),
    nimble = initial('rising-tide', loadout(['handling'])),
    fast = initial('rising-tide', loadout(['speed']))
  for (const f of [standard, nimble, fast]) {
    f.y = 8
    step(f, -1, 0)
  }
  expect(nimble.facing).toBeLessThan(standard.facing)
  expect(nimble.vx).toBeLessThan(standard.vx)
  for (const f of [standard, nimble, fast]) {
    f.x = 0
    for (let i = 0; i < 500; i++) {
      f.x = 15
      step(f, 1, 0)
    }
  }
  expect(nimble.vx).toBeCloseTo(standard.vx)
  expect(fast.vx).toBeCloseTo(9.375)
  for (let i = 0; i < 20; i++) {
    step(standard, 0, 0)
    step(nimble, 0, 0)
  }
  expect(nimble.vx).toBeLessThan(standard.vx)
})
test('weapon feeds shorten both cooldowns', () => {
  const f = initial('breakwater', loadout(['weapons', 'light']))
  f.y = 8
  step(f, 0, 0, true, true)
  expect(f.cooldown).toBeCloseTo(0.105)
  expect(f.bombDelay).toBeCloseTo(0.6)
  expect(f.specs.light).toBe(true)
})
test.each([
  loadout(),
  loadout(['seats']),
  loadout(['seats', 'seat3']),
  loadout(['seats', 'seat3', 'seat4']),
])('coastal rescue works with $capacity seats', specs => {
  const f = initial('rising-tide', specs)
  function fly(n: number, x = 0, y = 0) {
    for (let i = 0; i < n && !f.end; i++) step(f, x, y)
  }
  for (let trip = 0; trip < Math.ceil(3 / specs.capacity); trip++) {
    for (const dir of [1, -1]) {
      fly(dir === 1 ? 85 : 115, 0, 1)
      fly(609, dir)
      // Brake horizontally, then arrest the descent with a short lift input.
      fly(47, -dir)
      fly(dir === 1 ? 141 : 111, 0, -1)
      fly(26, 0, 1)
      fly(110)
      expect(f.aboard, f.end).toBe(
        dir === 1 ? Math.min(specs.capacity, 3 - trip * specs.capacity) : 0,
      )
    }
  }
  fly(200)
  expect(f.ticksLeft).toBeGreaterThan(30 * 60)
  expect(f.armor).toBe(specs.maxHealth)
  expect(f.saved).toBe(3)
  expect(f.end).toBe('Mission complete')
})

test('repair charges add up to the missing health, including armored crashes', () => {
  expect(repairCost(3, 3)).toBe(0)
  expect(repairCost(3, 2)).toBe(100)
  expect(repairCost(4, 3) + repairCost(3, 0)).toBe(400)
  expect(repairCost(4, 1)).toBe(300)
})
test('steel skid braces cost 300 credits and can be removed and reinstalled', () => {
  const p = fresh()
  p.credits = 300
  equip(p, 'integrity')
  expect(p.credits).toBe(0)
  expect(loadout(p.active).landing).toEqual({
    drift: { safe: 0.45, orange: 0.9 },
    descent: { safe: 0.75, orange: 1.5 },
  })
  equip(p, 'integrity')
  expect(loadout(p.active)).toEqual(loadout())
  equip(p, 'integrity')
  expect(p.active).toEqual(['integrity'])
})

test.each([
  [0.4, -0.7, 0],
  [-0.8, -0.4, 1],
  [0, -1.3, 1],
  [0.95, -0.4, 3],
  [0, -1.6, 3],
])('reinforced touchdown with drift %s and descent %s costs %s HP', (vx, vy, damage) => {
  for (const cave of [false, true]) {
    const f = initial(cave ? 'high-pass' : 'rising-tide', loadout(['integrity', 'armor']))
    f.y += 0.004
    f.vx = vx
    f.vy = vy
    step(f, 0, 0)
    expect(f.armor).toBe(4 - damage)
    expect(f.end).toBe('')
  }
})

test('braces stack with one suspension and swapping retains purchased parts', () => {
  const p = fresh()
  p.credits = 1200
  equip(p, 'integrity')
  equip(p, 'springs')
  expect(loadout(p.active).landing.descent.safe).toBe(0.85)
  equip(p, 'air')
  expect(loadout(p.active).landing.descent.safe).toBe(1.05)
  equip(p, 'hydraulics')
  expect(loadout(p.active).landing).toEqual({
    drift: { safe: 0.55, orange: 1.1 },
    descent: { safe: 0.95, orange: 1.9 },
  })
  expect(p.credits).toBe(0)
  equip(p, 'springs')
  expect(p.active).toEqual(['integrity', 'springs'])
  expect(p.owned).toHaveLength(4)
})

test('passenger seats cost 400, 800 and 800 in sequence, with free refits', () => {
  const p = fresh()
  p.credits = 2000
  expect(loadout().capacity).toBe(1)
  equip(p, 'seat3')
  equip(p, 'seat4')
  expect(p.owned).toEqual([])
  equip(p, 'seats')
  expect(p.credits).toBe(1600)
  expect(loadout(p.active).capacity).toBe(2)
  equip(p, 'seat4')
  expect(p.credits).toBe(1600)
  equip(p, 'seat3')
  expect(p.credits).toBe(800)
  expect(loadout(p.active).capacity).toBe(3)
  equip(p, 'seat4')
  expect(p.credits).toBe(0)
  expect(loadout(p.active).capacity).toBe(4)
  equip(p, 'seat4')
  expect(loadout(p.active).capacity).toBe(3)
  equip(p, 'seat4')
  expect(loadout(p.active).capacity).toBe(4)
  expect(loadout([...p.active, 'armor']).capacity).toBe(3)
})

test('the standard cabin light upgrades to a floodlight and can be restored', () => {
  const p = fresh()
  p.credits = 150
  expect(loadout().lightRange).toBe(10)
  equip(p, 'light')
  expect(p.credits).toBe(0)
  expect(loadout(p.active).lightRange).toBe(15)
  equip(p, 'light')
  expect(loadout(p.active).lightRange).toBe(10)
})

test('boost adds one second of speed, then needs ten seconds and a fresh press', () => {
  const f = initial('rising-tide', loadout(['boost']))
  const press = (down = true) => step(f, 0, 0, false, false, false, down)
  press()
  expect(f.boost.ticks).toBe(0)
  press(false)
  f.y = 12
  for (let i = 0; i < 60; i++) press()
  expect(f.x).toBeCloseTo(7)
  expect(f.boost.cooldown).toBe(600)
  for (let i = 0; i < 601; i++) press()
  expect(f.x).toBeCloseTo(7)
  expect(f.boost.cooldown).toBe(0)
  press(false)
  press()
  expect(f.cues).toContain('boost')
  expect(f.vx).toBe(7)
})
test('boost is optional and follows left input', () => {
  for (const fitted of [false, true]) {
    const f = initial('high-pass', loadout(fitted ? ['boost'] : []))
    f.y = 5
    step(f, -1, 0, false, false, false, true)
    expect(f.vx < -6).toBe(fitted)
  }
})
