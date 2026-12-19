import { expect, test } from 'vitest'
import { combat } from './combat'
import { initial, dt } from './game'
import { militaryLevels, militaryLevel } from './missions'
import { guide } from './hud'
import { seaLevel } from './tide'

test('the military coast stays dry and the interceptor waits for a passenger', () => {
  const f = { ...initial('crossfire'), x: 40, y: 8 }
  expect(seaLevel(f)).toBeLessThan(f.mission.pickup.y)
  combat(f, false, false, dt)
  expect(f.jets[0].active).toBe(false)
  f.aboard = 1
  combat(f, false, false, dt)
  expect(f.jets[0].active).toBe(true)
})

test('a saucer holds its warning angle and fires three rounds after a second', () => {
  const f = { ...initial('first-contact'), x: 30, y: 10 }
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
  const f = { ...initial('first-contact'), x: 30, y: 10 }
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
