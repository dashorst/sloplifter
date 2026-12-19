import { expect, test } from 'vitest'
import { combat } from './combat'
import { initial, dt } from './game'
import { guide } from './hud'
import { seaLevel } from './tide'

test('the military coast stays dry and the interceptor waits for a passenger', () => {
  const f = { ...initial('crossfire'), x: 40, y: 8 }
  expect(seaLevel(f)).toBeLessThan(f.mission.pickup.y)
  combat(f, false, false, dt)
  expect(f.jet.active).toBe(false)
  f.aboard = 1
  combat(f, false, false, dt)
  expect(f.jet.active).toBe(true)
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
