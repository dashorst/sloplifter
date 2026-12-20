import { loadout } from './upgrades'
import { arsenal } from './combat'
import { rock } from './cave'
import { expect, test } from 'vitest'
import { initial, step } from './game'
// Exercise projectile physics against the established coast and cave fixtures.
function armedFixture(id?: Parameters<typeof initial>[0]) {
  const f = initial(id)
  f.specs.armed = true
  return f
}
test('round trip with expanded cabin', () => {
  const f = initial('rising-tide', loadout(['seats', 'seat3']))
  function fly(ticks: number, x = 0, y = 0) {
    for (let i = 0; i < ticks; i++) step(f, x, y)
  }
  for (const dir of [1, -1]) {
    fly(dir === 1 ? 85 : 115, 0, 1)
    fly(609, dir)
    fly(47, -dir)
    fly(100)
    fly(dir === 1 ? 141 : 111, 0, -1)
    fly(25, 0, 1)
    fly(60)
    for (let i = 0; i < 8 && f.y > (dir === 1 ? 0 : 3); i++) {
      fly(3, 0, -1)
      fly(30)
    }
    fly(300)
    expect(f.saved).toBe(dir === 1 ? 0 : 3)
    expect(f.aboard).toBe(dir === 1 ? 3 : 0)
  }
  expect(f.end).toBe('Mission complete')
})
test('water crash', () => {
  const f = { ...initial(), x: 24 }
  for (let i = 0; i < 115; i++) step(f, 0, -1)
  expect(f.end).toBeTruthy()
})
test('an orange landing on the last health point is fatal', () => {
  const f = { ...initial(), x: 72, y: 0.01, vy: -0.8, armor: 1 }
  step(f, 0, -1)
  expect(f.end).toBe('Hard landing')
  expect(f.cues).toEqual(['explosion'])
  step(f, 0, 0)
  expect(f.cues).toEqual([])
})
test('excess drift and descent together cost one point and allow takeoff', () => {
  const f = { ...initial(), y: 3.01, vy: -0.8, vx: 0.45 }
  step(f, 0, 0)
  expect(f.cues).toEqual(['hit'])
  for (let i = 0; i < 60; i++) step(f, 0, -1)
  expect(f.armor).toBe(2)
  step(f, 0, 1)
  expect(f.y).toBeGreaterThan(3)
})
test('partial deliveries cannot duplicate passengers', () => {
  const f = { ...initial(), saved: 2, exited: 2, x: 72, y: 0 }
  for (let i = 0; i < 180; i++) step(f, 0, 0)
  expect(f.aboard).toBe(1)
})
test('forward shots destroy a patrol and expire', () => {
  const f = { ...armedFixture(), ...arsenal([28]), x: 23, y: 0.4 }
  for (let i = 0; i < 60; i++) step(f, 0, 0, i === 0)
  expect(f.tanks[0].alive).toBe(false)
  expect(f.shots).toHaveLength(0)
})
test('hover bomb hits the patrol', () => {
  const f = { ...armedFixture(), ...arsenal([28]), x: 28, y: 7 }
  for (let i = 0; i < 48; i++) step(f, 0, 0, false, true)
  expect(f.tanks[0].alive).toBe(false)
  expect(f.bursts.length).toBe(1)
})
test('tank warns before shooting and destroys a stationary helicopter', () => {
  const f = { ...initial(), ...arsenal([28]), x: 28, y: 6 }
  for (let i = 0; i < 60; i++) step(f, 0, 0)
  expect(f.tanks[0].charge).toBeGreaterThan(0.7)
  expect(f.shots).toHaveLength(0)
  for (let i = 0; i < 300; i++) step(f, 0, 0)
  expect(f.end).toBe('Shot down')
})
test.each([
  [14, 4, 1, 'Lighthouse · tail rotor'],
  [13.2, 4, -1, 'Lighthouse · main rotor'],
  [9, 9.6, -1, 'Lighthouse · fuselage'],
  [82, 2.7, 1, 'House · fuselage'],
  [85, 1, -1, 'Tree'],
  [28, 0, 1, 'Bridge · skids'],
] as const)('scenery impact at %s, %s', (x, y, heading, expected) => {
  const f = { ...initial(), ...arsenal([28]), x, y, heading, facing: heading }
  for (const t of f.tanks) t.alive = false
  step(f, 0, 0)
  expect(f.end).toContain(expected)
})
test('overfly the lighthouse and land on either pad in either direction', () => {
  for (const heading of [-1, 1]) {
    for (const x of [9, -3.6, 0, 3.6, 68.4, 72, 75.6]) {
      const f = { ...initial(), x, y: x === 9 ? 11 : x < 5 ? 3 : 0, heading, facing: heading }
      step(f, 0, 0)
      expect(f.end).toBe('')
    }
  }
})
test('sound cues track shots, impacts and the final crash once', () => {
  const f = { ...initial(), ...arsenal([28]), x: 28, y: 7 }
  const cues: string[] = []
  for (let i = 0; i < 400; i++) {
    step(f, 0, 0)
    cues.push(...f.cues)
  }
  expect(cues).toEqual(['cannon', 'hit', 'cannon', 'hit', 'cannon', 'explosion'])
})
test('bomb release and detonation each play once', () => {
  const f = { ...armedFixture(), ...arsenal([28]), x: 28, y: 7 }
  const cues: string[] = []
  for (let i = 0; i < 55; i++) {
    step(f, 0, 0, false, i < 4)
    cues.push(...f.cues)
  }
  expect(cues).toEqual(['release', 'explosion'])
})
test('return flight gets a warning and can shoot down the jet', () => {
  const f = {
    ...armedFixture(),
    ...arsenal([], 1),
    x: 40,
    y: 8,
    aboard: 3,
    heading: -1,
    facing: -1,
  }
  step(f, 0, 0)
  expect(f.cues).toContain('alert')
  for (let i = 0; i < 80; i++) step(f, 0, 0, true)
  expect(f.jets[0].destroyed).toBe(true)
  expect(f.jets[0].fired).toBe(false)
})
test('an altitude change avoids a return attack', () => {
  for (const climb of [0, 1]) {
    const f = { ...initial(), ...arsenal([], 1), x: 40, y: 7, aboard: 3 }
    step(f, 0, 0)
    for (let i = 0; i < 250; i++) step(f, 0, climb)
    expect(f.jets[0].fired).toBe(true)
    expect(f.end).toBe(climb ? '' : 'Midair collision')
    expect(f.armor).toBe(climb ? 3 : 0)
  }
})
test('a forward shot can kill a waiting islander before boarding', () => {
  const f = { ...armedFixture(), x: 72, y: 0, timer: 23 }
  step(f, 0, 0, true)
  expect(f.people).toHaveLength(2)
  expect(f.end).toBe('')
  expect(f.aboard).toBe(0)
  expect(f.cues).toEqual(['gun', 'hit'])
})
test('bomb blast affects waiting islanders but spares passengers aboard', () => {
  for (const aboard of [0, 3]) {
    const f = { ...armedFixture(), x: 74, y: 5, aboard }
    for (let i = 0; i < 50; i++) step(f, 0, 0, false, i === 0)
    expect(f.people).toHaveLength(aboard ? 3 : 2)
    expect(f.end).toBe('')
  }
})
test('shots above the group do not interrupt rescue', () => {
  const f = { ...armedFixture(), x: 72, y: 2 }
  for (let i = 0; i < 20; i++) step(f, 0, 0, true)
  expect(f.end).toBe('')
})
test('boarding requires reaching the door and stops on early takeoff', () => {
  const f = { ...initial(), x: 70, y: 0 }
  for (let i = 0; i < 30; i++) step(f, 0, 0)
  expect(f.people[0].x).toBeLessThan(74)
  expect(f.aboard).toBe(0)
  for (let i = 0; i < 60; i++) step(f, 0, 0)
  expect(f.aboard).toBe(1)
  expect(f.people[0].x).toBeCloseTo(69.54, 1)
  for (let i = 0; i < 120; i++) step(f, 0, 1)
  expect(f.aboard).toBe(1)
  expect(f.people[1].x).toBeCloseTo(74.68)
})
test('passengers exit in order and walk to the city before victory', () => {
  const f = { ...initial(), aboard: 3 }
  for (let i = 0; i < 24; i++) step(f, 0, 0)
  expect(f.aboard).toBe(2)
  expect(f.people[0].walking).toBe(true)
  expect(f.people[0].x).toBeCloseTo(-0.51, 1)
  for (let i = 0; i < 48; i++) step(f, 0, 0)
  expect(f.aboard).toBe(0)
  expect(f.end).toBe('')
  expect(f.people[0].x).toBeLessThan(f.people[1].x)
  for (let i = 0; i < 160; i++) step(f, 0, 0)
  expect(f.people.every(p => p.x < -5 && !p.walking)).toBe(true)
  expect(f.end).toBe('Mission complete')
})
test.each([
  [27, 2],
  [42, -1],
])('friendly fire follows the queue after %i ticks', (ticks, victim) => {
  const f = { ...armedFixture(), x: 72, y: 0 }
  for (let i = 0; i < ticks; i++) step(f, 0, 0)
  step(f, 0, 0, true)
  expect(f.people.map(p => p.origin)).toEqual([74, 74.68, 75.36].filter((_, i) => i !== victim))
  expect(f.end).toBe('')
})
test('alpine cave rescue clears the low arch and high ridge in both directions', () => {
  const f = initial('high-pass', loadout(['seats', 'seat3']), () => 0.99)
  function fly(ticks: number, x = 0, y = 0) {
    for (let i = 0; i < ticks; i++) {
      step(f, x, y)
      if (f.end) break
    }
    if (f.saved !== 3) expect(f.end, `at ${f.x}, ${f.y}`).toBe('')
  }
  expect(f.tanks).toHaveLength(0)
  for (const dir of [1, -1]) {
    const rise = dir === 1 ? 40 : 85
    fly(rise, 0, 1)
    fly(dir === 1 ? 225 : 609, dir)
    fly(47, -dir)
    fly(100)
    fly(45, 0, dir)
    fly(dir === 1 ? 609 : 225, dir)
    fly(47, -dir)
    fly(100)
    fly(dir === 1 ? 111 : 64, 0, -1)
    fly(26, 0, 1)
    fly(60)
    for (let i = 0; i < 7 && f.y > 0; i++) {
      fly(3, 0, -1)
      fly(30)
    }
    fly(300)
    expect(f.jets).toHaveLength(0)
    expect(f.aboard).toBe(dir === 1 ? 3 : 0)
  }
  expect(f.saved).toBe(3)
  expect(f.end).toBe('Mission complete')
})
test.each([
  [15, 6, 'Cave roof'],
  [33, 6, 'Cave floor'],
] as const)('cave collision at %s', (x, y, hit) => {
  const f = { ...initial('high-pass'), x, y }
  step(f, 0, 0)
  expect(f.end).toContain(hit)
})
test('mountain approach has open sky above the sloping entrance', () => {
  expect(rock(16, 12)).toBeUndefined()
  expect(rock(16, 10)).toBe('Cave roof')
  expect(rock(12, 1)).toBe('Cave floor')
  expect(rock(16, 5)).toBeUndefined()
})
test.each([false, true])('each passenger triggers one cue per stage, cave=%s', cave => {
  const f = {
    ...initial(cave ? 'high-pass' : 'rising-tide', loadout(['seats', 'seat3'])),
    x: cave ? 96 : 72,
    y: 0,
  }
  const cues: string[] = []
  function wait(ticks: number) {
    for (let i = 0; i < ticks; i++) {
      const before = f.saved
      step(f, 0, 0)
      expect(f.saved - before).toBe(f.cues.filter(c => c === 'safe').length)
      cues.push(...f.cues.filter(c => c !== 'rumble'))
    }
  }
  wait(150)
  expect(cues).toEqual(['board', 'board', 'board'])
  f.x = 0
  f.y = cave ? 0 : 3
  wait(72)
  expect(f.aboard).toBe(0)
  expect(f.saved).toBe(0)
  expect(cues.slice(3)).toEqual(['exit', 'exit', 'exit'])
  wait(240)
  expect(cues.slice(6)).toEqual(['safe', 'safe', 'safe'])
  expect(f.end).toBe('Mission complete')
})
test.each([-1, 1])('cannon follows nose pitch in direction %i', heading => {
  const f = { ...armedFixture(), heading, facing: heading, vx: heading * 10, y: 6 }
  step(f, heading, 0, true)
  const shot = f.shots[0]
  expect(shot.vx * heading).toBeGreaterThan(0)
  expect(shot.vy).toBeLessThan(0)
  expect(shot.vy / shot.vx).toBeCloseTo(Math.tan(f.bank))
})
test.each([-1, 0, 1])(
  'bomb keeps release velocity in direction %i while helicopter turns',
  direction => {
    const f = {
      ...armedFixture(),
      y: 6,
      vx: direction * 7.5,
      cyclic: direction,
      collective: 1,
      vy: 6,
    }
    step(f, direction, 1, false, true)
    const bomb = f.shots[0]
    const start = f.x
    expect(bomb.vy).toBeGreaterThan(0)
    for (let i = 1; i < 30; i++) step(f, -direction, 0, false, true)
    expect(f.shots.filter(s => s.bomb)).toHaveLength(1)
    expect(bomb.x).toBeCloseTo(start + direction * 3.75)
    expect(bomb.vy).toBeCloseTo(-3)
  },
)
test('rock intercepts falling bombs above the cave floor', () => {
  const f = { ...armedFixture('high-pass'), x: 33, y: 9 }
  for (let i = 0; i < 40; i++) step(f, 0, 0, false, i === 0)
  expect(f.bursts[0].y).toBeGreaterThan(6)
  expect(f.shots).toHaveLength(0)
})
test.each([
  [72, true],
  [70, false],
] as const)('blast range near the rescue pad at %s', (x, hit) => {
  const f = { ...armedFixture(), x, y: 5 }
  for (let i = 0; i < 50; i++) step(f, 0, 0, false, i === 0)
  expect(f.people.length === 2).toBe(hit)
})
test.each([
  [0.6, 2, true],
  [1.5, 3, true],
  [3, 3, false],
] as const)('hover bomb at altitude %s scales knockback and damage', (y, armor, pushed) => {
  const f = { ...armedFixture(), y: y + 3 }
  for (let i = 0; i < 60 && !f.bursts.length; i++) step(f, 0, 0, false, i === 0)
  expect(f.bursts).toHaveLength(1)
  expect(f.armor).toBe(armor)
  expect(f.vy > 0).toBe(pushed)
  expect(f.vx).toBe(0)
})
test('an offset blast pushes away from the detonation without stacking damage', () => {
  const f = { ...initial(), y: 3.5, flash: 0.2 }
  f.shots.push({ x: 1, y: 3.01, vx: 0, vy: -2, enemy: false, bomb: true })
  step(f, 0, 0)
  expect(f.vx).toBeLessThan(0)
  expect(f.vy).toBeGreaterThan(0)
  expect(f.armor).toBe(3)
})
test('the last point of armor can be lost to a single self-inflicted blast', () => {
  const f = { ...armedFixture(), y: 3.5, armor: 1 }
  for (let i = 0; i < 60 && !f.end; i++) step(f, 0, 0, false, i === 0)
  expect(f.end).toBe('Bomb blast')
  expect(f.armor).toBe(0)
  expect(f.cues).toEqual(['explosion'])
})

test('neither civilian rescue triggers an interceptor', () => {
  for (const cave of [false, true]) {
    const f = { ...initial(cave ? 'high-pass' : 'rising-tide'), x: 40, y: 6, aboard: 3 }
    for (let i = 0; i < 180; i++) step(f, 0, 0)
    expect(f.jets).toHaveLength(0)
  }
})
test('full speed coasting overshoots a pad while countersteering arrests drift', () => {
  const coast = { ...initial(), x: 20, y: 6, vx: 7.5 }
  const brake = { ...initial(), x: 20, y: 6, vx: 7.5 }
  for (let i = 0; i < 60; i++) {
    step(coast, 0, 0)
    step(brake, i < 43 ? -1 : 0, 0)
  }
  expect(coast.x - 20).toBeGreaterThan(5.5)
  expect(coast.vx).toBeGreaterThan(4)
  expect(brake.x - 20).toBeLessThan(3.3)
  expect(Math.abs(brake.vx)).toBeLessThan(0.3)
})
test.each([
  [0.29, -0.48, true],
  [0.32, -0.48, false],
  [-0.32, -0.48, false],
  [0, -0.55, false],
] as const)('coastal touchdown at lateral speed %s and descent %s', (vx, vy, safe) => {
  for (const x of [0, 72]) {
    const f = { ...initial(), x, y: (x === 0 ? 3 : 0) + 0.004, vx, vy }
    step(f, 0, 0)
    expect(f.end).toBe('')
    expect(f.armor).toBe(safe ? 3 : 2)
  }
})
test.each([false, true])('touchdown on a civilian is fatal in either direction, cave=%s', cave => {
  for (const heading of [-1, 1]) {
    const f = {
      ...initial(cave ? 'high-pass' : 'rising-tide'),
      x: cave ? 98 : 74,
      y: 0.004,
      vy: -0.4,
      heading,
      facing: heading,
    }
    step(f, 0, 0)
    expect(f.end).toBe('')
    expect(f.people).toHaveLength(2)
    expect(f.aboard).toBe(0)
    expect(f.cues).toEqual(['hit'])
  }
})
test('a centered touchdown lets civilians walk under stationary skids', () => {
  const f = { ...initial(), x: 72, y: 0.004, vy: -0.4 }
  for (let i = 0; i < 130; i++) step(f, 0, 0)
  expect(f.end).toBe('')
  expect(f.aboard).toBe(1)
})
test('touchdown checks walkers on the correct pad and excludes passengers', () => {
  const f = { ...initial(), x: 0, y: 3.004, vy: -0.4, exited: 1, aboard: 1 }
  f.people[0].x = -1
  step(f, 0, 0)
  expect(f.people).toHaveLength(2)
  const returning = { ...initial(), x: 74, y: 0.004, vy: -0.4, aboard: 3 }
  step(returning, 0, 0)
  expect(returning.people).toHaveLength(3)
})
test.each([false, true])(
  'stock helicopter builds speed gradually and keeps climbing after release, cave=%s',
  cave => {
    const f = initial(cave ? 'high-pass' : 'rising-tide')
    for (let tick = 0; tick < 30; tick++) step(f, 1, 1)
    expect(f.vx).toBeGreaterThan(1.7)
    expect(f.vx).toBeLessThan(2.4)
    expect(f.vy).toBeLessThan(4)
    const altitude = f.y
    for (let tick = 0; tick < 30; tick++) step(f, -1, 0)
    expect(f.y - altitude).toBeGreaterThan(1)
    expect(f.facing).toBeGreaterThan(-1)
    expect(f.end).toBe('')
  },
)
test('a short reversal still carries momentum from the previous command', () => {
  const f = { ...initial(), x: 15, y: 6 }
  for (let i = 0; i < 30; i++) step(f, 1, 1)
  const { vx, vy } = f
  step(f, -1, -1)
  expect(f.vx).toBeGreaterThan(vx)
  expect(f.vy).toBeGreaterThan(vy)
})
test('both missions penalize a 6 m/s descent even with level skids', () => {
  for (const cave of [false, true]) {
    const f = {
      ...initial(cave ? 'high-pass' : 'rising-tide'),
      x: cave ? 96 : 72,
      y: 0.005,
      vy: -0.6,
    }
    step(f, 0, 0)
    expect(f.armor).toBe(2)
  }
})

test.each([
  [0.7, -0.7],
  [-0.7, -0.4],
  [0.4, -1.2],
  [2, -3],
])('red touchdown costs three points once at vx %s and vy %s', (vx, vy) => {
  for (const armor of [1, 3, 4]) {
    const f = { ...initial(), y: 3.004, vx, vy, armor }
    step(f, 0, 0)
    expect(f.armor).toBe(Math.max(0, armor - 3))
    expect(f.end).toBe(armor > 3 ? '' : 'Hard landing')
  }
})
