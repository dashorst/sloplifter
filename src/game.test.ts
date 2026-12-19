import { expect, test } from 'vitest'
import { initial, step } from './game'
test('round trip', () => {
  const f = initial()
  function fly(ticks: number, x = 0, y = 0) {
    for (let i = 0; i < ticks; i++) step(f, x, y)
  }
  for (const dir of [1, -1]) {
    fly(60, 0, 1)
    if (dir === 1) fly(288, dir)
    else {
      fly(70, dir)
      fly(30, dir, 1)
      fly(120, dir)
      fly(30, dir, -1)
      fly(38, dir)
    }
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
test.each([
  [-4, 1, 1, 'Lighthouse · tail rotor'],
  [-4.8, 1, -1, 'Lighthouse · main rotor'],
  [-9, 6.6, -1, 'Lighthouse · fuselage'],
  [58, 2.7, 1, 'House · fuselage'],
  [61, 1, -1, 'Tree'],
  [16, 0, 1, 'Bridge · skids'],
] as const)('scenery impact at %s, %s', (x, y, heading, expected) => {
  const f = { ...initial(), x, y, heading, facing: heading }
  for (const t of f.tanks) t.alive = false
  step(f, 0, 0)
  expect(f.end).toContain(expected)
})
test('overfly the lighthouse and land on either pad in either direction', () => {
  for (const heading of [-1, 1]) {
    for (const x of [-9, -3.6, 0, 3.6, 44.4, 48, 51.6]) {
      const f = { ...initial(), x, y: x === -9 ? 8 : 0, heading, facing: heading }
      step(f, 0, 0)
      expect(f.end).toBe('')
    }
  }
})
test('sound cues track shots, impacts and the final crash once', () => {
  const f = { ...initial(), x: 16, y: 7 }
  const cues: string[] = []
  for (let i = 0; i < 400; i++) {
    step(f, 0, 0)
    cues.push(...f.cues)
  }
  expect(cues).toEqual(['cannon', 'hit', 'cannon', 'hit', 'cannon', 'explosion'])
})
test('one burst for a destroyed tank and no repeated gun sound during cooldown', () => {
  const f = { ...initial(), x: 16, y: 7 }
  const cues: string[] = []
  for (let i = 0; i < 30; i++) {
    step(f, 0, 0, false, i < 4)
    cues.push(...f.cues)
  }
  expect(cues).toEqual(['gun', 'explosion'])
})
test('return flight gets a warning and can shoot down the jet', () => {
  const f = { ...initial(), x: 40, y: 8, aboard: 3, heading: -1, facing: -1 }
  step(f, 0, 0)
  expect(f.cues).toContain('alert')
  for (let i = 0; i < 80; i++) step(f, 0, 0, true)
  expect(f.jet.destroyed).toBe(true)
  expect(f.jet.fired).toBe(false)
})
test('an altitude change avoids a return attack', () => {
  for (const climb of [0, 1]) {
    const f = { ...initial(), x: 40, y: 7, aboard: 3 }
    for (const t of f.tanks) t.alive = false
    step(f, 0, 0)
    for (let i = 0; i < 250; i++) step(f, 0, climb)
    expect(f.jet.fired).toBe(true)
    expect(f.end).toBe(climb ? '' : 'Midair collision')
    expect(f.armor).toBe(climb ? 3 : 2)
  }
})
test('a forward shot can kill a waiting islander before boarding', () => {
  const f = { ...initial(), x: 48, timer: 23 }
  step(f, 0, 0, true)
  expect(f.casualty).toBe(0)
  expect(f.end).toBe('Friendly fire')
  expect(f.aboard).toBe(0)
  expect(f.cues).toEqual(['gun', 'hit'])
})
test('downward fire only hits islanders still on the pad', () => {
  for (const aboard of [0, 1]) {
    const f = { ...initial(), x: 50, y: 5, aboard }
    for (let i = 0; i < 15; i++) step(f, 0, 0, false, i === 0)
    expect(f.casualty).toBe(aboard ? -1 : 0)
    expect(f.end).toBe(aboard ? '' : 'Friendly fire')
  }
})
test('shots above the group do not interrupt rescue', () => {
  const f = { ...initial(), x: 48, y: 2 }
  for (let i = 0; i < 20; i++) step(f, 0, 0, true)
  expect(f.end).toBe('')
})
