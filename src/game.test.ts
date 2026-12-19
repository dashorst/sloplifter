import { expect, test } from 'vitest'
import { initial, step } from './game'
test('round trip', () => {
  const f = initial()
  function fly(ticks: number, x = 0, y = 0) {
    for (let i = 0; i < ticks; i++) step(f, x, y)
  }
  for (const dir of [1, -1]) {
    fly(60, 0, 1)
    fly(288, dir)
    fly(100)
    fly(45, 0, -1)
    fly(60)
    for (let i = 0; i < 8 && f.y > 0; i++) {
      fly(3, 0, -1)
      fly(30)
    }
    fly(100)
    expect(f.saved).toBe(dir === 1 ? 0 : 3)
    expect(f.aboard).toBe(dir === 1 ? 3 : 0)
  }
  expect(f.end).toBe('Mission complete')
})
test('water crash', () => {
  const f = initial()
  for (let i = 0; i < 90; i++) step(f, 1, 0)
  expect(f.end).toBeTruthy()
})
test('a hard descent ends the flight before boarding', () => {
  const f = { ...initial(), x: 48, y: 0.01, vy: -6 }
  step(f, 0, -1)
  expect(f.end).toBe('Hard landing')
  expect(f.aboard).toBe(0)
})
test('partial deliveries cannot duplicate passengers', () => {
  const f = { ...initial(), saved: 2, x: 48 }
  for (let i = 0; i < 180; i++) step(f, 0, 0)
  expect(f.aboard).toBe(1)
})
test('forward shots destroy a patrol and expire', () => {
  const f = { ...initial(), y: 0.4 }
  for (let i = 0; i < 60; i++) step(f, 0, 0, i === 0)
  expect(f.tanks[0].alive).toBe(false)
  expect(f.shots).toHaveLength(0)
})
test('downward fire hits while hovering', () => {
  const f = { ...initial(), x: 16, y: 7 }
  for (let i = 0; i < 20; i++) step(f, 0, 0, false, true)
  expect(f.tanks[0].alive).toBe(false)
  expect(f.bursts.length).toBe(1)
})
test('tank warns before shooting and destroys a stationary helicopter', () => {
  const f = { ...initial(), x: 16, y: 6 }
  for (let i = 0; i < 60; i++) step(f, 0, 0)
  expect(f.tanks[0].charge).toBeGreaterThan(0.7)
  expect(f.shots).toHaveLength(0)
  for (let i = 0; i < 300; i++) step(f, 0, 0)
  expect(f.end).toBe('Shot down')
})
