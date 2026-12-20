import { expect, test } from 'vitest'
import { combat } from './combat'
import { initial, dt, step } from './game'
import { militaryLevels, militaryLevel } from './missions'
import { guide } from './hud'
import { loadout } from './upgrades'
import { surface } from './section'

test('the valley has continuous ground and the interceptor waits for a passenger', () => {
  const f = { ...initial('crossfire'), x: 40, y: 8 }
  expect(surface(f, 18)).toBe(0)
  combat(f, false, false, dt)
  expect(f.jets[0].active).toBe(false)
  f.aboard = 1
  combat(f, false, false, dt)
  expect(f.jets[0].active).toBe(true)
})

test('a saucer holds its warning angle and fires three rounds after a second', () => {
  const f = { ...initial('first-contact'), x: 78, y: 10 }
  combat(f, false, false, dt)
  expect(guide(f)).toBe('⚠ ALIEN LOCK')
  f.y = 5
  for (let i = 1; i < 59; i++) combat(f, false, false, dt)
  expect(f.shots.filter(s => s.plasma)).toHaveLength(0)
  combat(f, false, false, dt)
  const shots = f.shots.filter(s => s.plasma)
  expect(shots).toHaveLength(3)
  expect(shots[1].vy).toBeCloseTo(0)
  expect(shots[0].vy).toBeCloseTo(-shots[2].vy)
})

test('a gun hit cancels a charging saucer and leaves the other on station', () => {
  const f = { ...initial('first-contact'), x: 78, y: 10 }
  for (let i = 0; i < 70; i++) combat(f, i === 0, false, dt)
  expect(f.saucers.map(u => u.alive)).toEqual([false, true])
  expect(f.shots.some(s => s.plasma)).toBe(false)
})

test('Military Service introduces jets on level four and aliens on level seven', () => {
  expect(
    militaryLevels.map(id => {
      const f = initial(id)
      return [militaryLevel(id), f.people.length, f.tanks.length, f.jets.length, f.saucers.length]
    }),
  ).toEqual([
    [1, 2, 1, 0, 0],
    [2, 4, 1, 0, 0],
    [3, 6, 2, 0, 0],
    [4, 4, 2, 1, 0],
    [5, 5, 3, 2, 0],
    [6, 6, 4, 3, 0],
    [7, 6, 4, 3, 2],
    [8, 12, 5, 4, 3],
  ])
})

test('interceptors launch independently as the loaded helicopter crosses each sector', () => {
  const f = { ...initial('steel-sky'), aboard: 1, y: 14 }
  for (const [x, active] of [
    [85, 1],
    [63, 2],
    [41, 3],
  ]) {
    f.x = x
    combat(f, false, false, dt)
    expect(f.jets.filter(j => j.active)).toHaveLength(active)
  }
  expect(f.end).toBe('')
  expect(new Set(f.jets.map(j => j.x)).size).toBe(3)
  const target = f.jets[1]
  f.shots.push({ x: target.x, y: target.y, vx: 0, vy: 0, enemy: false })
  combat(f, false, false, dt)
  expect(f.jets.map(j => j.destroyed)).toEqual([false, true, false])
})

test('troopers patrol, gather outside the skids and scatter on liftoff', () => {
  const f = initial('breakwater', loadout(['seats']))
  const start = f.people[0].x
  for (let i = 0; i < 60; i++) step(f, 0, 0)
  expect(f.people[0].x).not.toBe(start)
  f.x = 111
  f.y = 2
  for (let i = 0; i < 75; i++) step(f, 0, 0)
  expect(f.people.every(p => p.gathering && f.x - p.x >= 2)).toBe(true)
  f.y = 0
  for (let i = 0; i < 12; i++) step(f, 0, 0)
  step(f, 0, 1)
  expect(f.people.every(p => p.scatter > 0)).toBe(true)
  for (let i = 0; i < 45; i++) step(f, 0, 1)
  expect(Math.abs(f.people[1].x - f.people[0].x)).toBeGreaterThan(5)
})

test('a landing away from any pad picks up the far squad first', () => {
  const f = initial('ferry-road', loadout(['seats']))
  f.x = 126
  f.y = 0.01
  f.vy = -0.2
  for (let i = 0; i < 180; i++) step(f, 0, 0)
  expect(f.end).toBe('')
  expect(f.aboard).toBe(2)
  expect(f.people.map(p => p.origin)).toEqual([120, 120, 91, 91])
})

test('the forest is solid but a cleared tank position is landable', () => {
  const f = { ...initial('breakwater'), x: 81, y: 1 }
  step(f, 0, 0)
  expect(f.end).toMatch(/^Tree/)
  const clear = { ...initial('breakwater'), x: 91, y: 0 }
  clear.tanks[0].alive = false
  step(clear, 0, 0)
  expect(clear.end).toBe('')
})

test.each(['daisy', 'rising-tide', 'last-light', 'below-the-rim', 'high-pass'] as const)(
  '%s never fires even with weapon feeds from a saved run',
  id => {
    const f = initial(id, loadout(['weapons']))
    f.y = 6
    step(f, 0, 0, true, true)
    expect(f.shots).toEqual([])
    expect(f.cues).not.toContain('gun')
    expect(f.cues).not.toContain('release')
  },
)

test('the military transport can collect two squads before returning', () => {
  const f = initial('long-column')
  expect(f.armor).toBe(4)
  expect(f.specs.capacity).toBe(16)
  for (const x of [99, 132]) {
    f.x = x
    f.y = 2
    for (let i = 0; i < 80; i++) step(f, 0, 0)
    f.y = 0.001
    f.vy = -0.2
    for (let i = 0; i < 110; i++) step(f, 0, 0)
  }
  expect(f.aboard).toBe(6)
  expect(f.people).toHaveLength(6)
})

test.each(militaryLevels)('%s keeps the first 750 metres free of enemies and pickups', id => {
  const f = initial(id)
  expect(f.people.every(p => p.origin >= 90)).toBe(true)
  expect(f.tanks.every(t => t.center - 2.6 > 75)).toBe(true)
  expect(f.saucers.every(u => u.x > 75)).toBe(true)
  for (let i = 0; i < 750; i++) {
    f.x = i / 10
    f.y = 10
    combat(f, false, false, dt)
    expect(f.shots.length).toBe(0)
    expect(f.jets.some(j => j.active)).toBe(false)
  }
})

test('a fresh tank closes from the flank, warns and hits a slow pickup', () => {
  const f = initial('breakwater')
  f.tanks[0].alive = false
  f.x = f.people[0].origin
  f.y = 0
  step(f, 0, 0)
  expect(f.cues).toContain('alert')
  expect(guide(f)).toBe('TANK →')
  expect(f.tanks[1].x - f.x).toBeGreaterThan(30)
  for (let i = 0; i < 240; i++) step(f, 0, 0)
  expect(f.aboard).toBe(2)
  expect(f.armor).toBe(4)
  expect(guide(f)).toBe('⚠ TANK LOCK')
  for (let i = 0; i < 70; i++) step(f, 0, 0)
  expect(f.armor).toBe(3)
  expect(f.tanks).toHaveLength(2)
})

test('reinforcements alternate sides, with only one response per squad', () => {
  const f = initial('long-column')
  f.y = 0
  f.x = f.people[0].origin
  step(f, 0, 0)
  expect(f.tanks[2].x).toBeGreaterThan(f.x)
  f.tanks[2].alive = false
  step(f, 0, 0)
  expect(f.tanks).toHaveLength(3)
  f.x = f.people[3].origin
  step(f, 0, 0)
  expect(f.tanks[3].x).toBeLessThan(f.x)
  expect(guide(f)).toBe('← TANK')
})
