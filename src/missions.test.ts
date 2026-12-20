import { expect, test } from 'vitest'
import { chapters, missions, missionIds, shoppingClock } from './missions'
import { initial, step } from './game'
import { seaLevel } from './tide'
import { surface } from './section'
import { newRun, outcome, settle } from './campaign'

test('Miss Daisy boards, returns and walks to the shop in one trip', () => {
  const f = initial('daisy')
  expect(missionIds[0]).toBe(f.mission.id)
  expect(shoppingClock(f.ticksLeft)).toBe('17:28:30')
  expect(f.people).toHaveLength(1)
  const water = seaLevel(f)
  function fly(n: number, x = 0, y = 0) {
    for (let i = 0; i < n && !f.end; i++) step(f, x, y)
  }
  for (const dir of [1, -1]) {
    fly(dir === 1 ? 85 : 115, 0, 1)
    fly(417, dir)
    fly(47, -dir)
    fly(dir === 1 ? 141 : 111, 0, -1)
    fly(26, 0, 1)
    fly(110)
    expect(f.aboard, f.end).toBe(dir === 1 ? 1 : 0)
    expect(f.end).toBe('')
  }
  fly(200)
  expect(f.end).toBe('Mission complete')
  expect(f.saved).toBe(1)
  expect(seaLevel(f)).toBe(water)
  const run = newRun('2026-12-19')
  expect(settle(run, outcome(f)).earned).toBe(200)
  expect(settle(run, outcome(f)).earned).toBe(0)
})
test('the shops close at 17:30 even if Daisy is already aboard', () => {
  const f = { ...initial('daisy'), aboard: 1, ticksLeft: 1 }
  step(f, 0, 0)
  expect(shoppingClock(f.ticksLeft)).toBe('17:30:00')
  expect(f.end).toBe('Shops closed')
  expect(f.armor).toBe(3)
})

test.each([1, 2])('Daisy must reach the door strictly before closing, %i ticks left', ticksLeft => {
  const f = { ...initial('daisy'), exited: 1, ticksLeft }
  f.people[0].x = -7.49
  step(f, 0, 0)
  expect(f.end).toBe(ticksLeft === 1 ? 'Shops closed' : 'Mission complete')
  expect(f.saved).toBe(ticksLeft === 1 ? 0 : 1)
})

test('only Rising Tide has a lighthouse blocking low flights over the quay', () => {
  for (const [mission, open] of [
    ['daisy', true],
    ['rising-tide', false],
  ] as const) {
    const f = initial(mission)
    f.y += 1
    for (let i = 0; i < 180 && !f.end; i++) step(f, 1, 0)
    if (open) {
      expect(f.end).toBe('')
      expect(f.x).toBeGreaterThan(12)
    } else expect(f.end).toContain('Lighthouse')
  }
})

test('Last Light allows three one-seat trips without quakes', () => {
  const f = initial('last-light')
  expect(f.people).toHaveLength(3)
  expect(f.rocks).toHaveLength(0)
  function fly(n: number, x = 0, y = 0) {
    for (let i = 0; i < n && !f.end; i++) {
      step(f, x, y)
      if (f.shake || f.cues.includes('rumble')) throw Error('Unexpected quake')
    }
  }
  for (let trip = 0; trip < 3; trip++) {
    for (const dir of [1, -1]) {
      fly(40, 0, 1)
      fly(513, dir)
      fly(47, -dir)
      fly(90)
      fly(64, 0, -1)
      fly(26, 0, 1)
      fly(60)
      for (let i = 0; i < 7 && f.y > 0; i++) {
        fly(3, 0, -1)
        fly(30)
      }
      fly(180)
      expect(f.aboard, f.end + ' at ' + f.x + ', ' + f.y).toBe(dir === 1 ? 1 : 0)
    }
  }
  fly(200)
  expect(f.end).toBe('Mission complete')
  expect(f.saved).toBe(3)
  expect(f.ticksLeft).toBeGreaterThan(0)
})
test('nightfall ends Last Light even when the last tourist is aboard', () => {
  const f = { ...initial('last-light'), exited: 2, saved: 2, aboard: 1, ticksLeft: 1 }
  step(f, 0, 0)
  expect(f.end).toBe('Nightfall')
  expect(f.armor).toBe(3)
  expect(f.sealed).toBe(false)
})

test('Below the Rim is reachable with the starter light and a single seat', () => {
  const f = initial('below-the-rim')
  expect(f.specs.lightRange).toBe(10)
  expect(f.mission.pickup.y).toBe(-16)
  expect(f.rocks).toHaveLength(0)
  function fly(n: number, x = 0, y = 0, front = false) {
    for (let i = 0; i < n && !f.end; i++) step(f, x, y, false, false, front)
    if (f.end) expect(f.end, `at ${f.x}, ${f.y}`).toBe('Mission complete')
  }
  for (let trip = 0; trip < 2; trip++) {
    fly(40, 0, 1)
    fly(353, 1)
    fly(47, -1)
    fly(90, 0, 0, true)
    expect(f.facing).toBe(0)
    fly(224, 0, -1, true)
    fly(26, 0, 1, true)
    fly(60, 0, 0, true)
    for (let i = 0; i < 7 && f.y > f.mission.pickup.y; i++) {
      fly(3, 0, -1, true)
      fly(30, 0, 0, true)
    }
    fly(120)
    expect(f.y).toBe(f.mission.pickup.y)
    expect(f.aboard).toBe(1)
    fly(200, 0, 1, true)
    fly(90)
    fly(353, -1)
    fly(47, 1)
    fly(90)
    fly(64, 0, -1)
    fly(26, 0, 1)
    fly(60)
    for (let i = 0; i < 7 && f.y > 0; i++) {
      fly(3, 0, -1)
      fly(30)
    }
    fly(220)
  }
  expect(f.saved).toBe(2)
  expect(f.end).toBe('Mission complete')
  expect(f.armor).toBe(3)
})

test('the campaign has four eight-flight chapters with stable unique ids', () => {
  expect(chapters.map(c => c.levels.length)).toEqual([8, 8, 8, 8])
  expect(new Set(missionIds).size).toBe(32)
  for (const id of missionIds) expect(missions[id].id).toBe(id)
})

test.each(['crew-change', 'squall'] as const)(
  '%s has an elevated rig with open water on both sides',
  id => {
    const f = initial(id)
    const { pickup, rig } = f.mission
    expect(surface(f, pickup.x) - seaLevel(f)).toBe(8)
    expect(surface(f, rig!.left - 1)).toBe(seaLevel(f))
    expect(surface(f, rig!.right + 1)).toBe(seaLevel(f))
    expect(rig!.derrick < pickup.x).toBe(id === 'squall')
    const low = { ...f, x: rig!.side === 1 ? rig!.left - 1 : rig!.right + 1, y: pickup.y - 1 }
    step(low, 0, 0)
    expect(low.end).toMatch(/^Rig deck/)
    for (const heading of [-1, 1]) {
      const hit = { ...initial(id), x: rig!.derrick, y: pickup.y + 2, heading, facing: heading }
      step(hit, 0, 0)
      expect(hit.end).toMatch(/^Derrick/)
      const clear = { ...initial(id), x: rig!.derrick, y: pickup.y + 5, heading, facing: heading }
      step(clear, 0, 0)
      expect(clear.end).toBe('')
    }
  },
)
