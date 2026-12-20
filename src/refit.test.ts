import { describe, expect, test } from 'vitest'
import { newRun, outcome, recordDamage, settle, type Run } from './campaign'
import { initial, step, type Flight } from './game'
import type { MissionId } from './missions'
import { blocker, onHomePad, refit, repair } from './refit'
import { baseHeight } from './tide'
import { loadout, type Upgrade } from './upgrades'

function setup(active: Upgrade[] = [], credits = 0, id: MissionId = 'rising-tide') {
  const run: Run = { ...newRun('2026-12-19'), credits, owned: [...active], active: [...active] }
  return { run, f: initial(id, loadout(run.active)) }
}

// A firm touchdown on the home pad costs one armor point.
function touchdown(run: Run, f: Flight) {
  Object.assign(f, { y: baseHeight(f.mission) + 0.004, vx: 0.45, vy: -0.8 })
  step(f, 0, 0)
  recordDamage(run, f)
}

describe('access', () => {
  test('the hangar opens only while standing on the home pad of a running flight', () => {
    const { run, f } = setup()
    expect(onHomePad(f)).toBe(true)
    for (let i = 0; i < 40; i++) step(f, 0, 1)
    expect(f.y).toBeGreaterThan(baseHeight(f.mission))
    expect(onHomePad(f)).toBe(false)
    touchdown(run, f)
    for (let i = 0; i < 30; i++) step(f, 0, 0)
    expect(onHomePad(f)).toBe(true)
    f.end = 'Mission complete'
    expect(onHomePad(f)).toBe(false)
  })

  test('the pad edge counts, the quay beside it and the pickup pad do not', () => {
    const { f } = setup()
    expect(onHomePad({ ...f, x: -3.6 })).toBe(true)
    expect(onHomePad({ ...f, x: 3.7 })).toBe(false)
    const { x, y } = f.mission.pickup
    expect(onHomePad({ ...f, x, y })).toBe(false)
  })

  test('a descent that has not touched down yet does not count', () => {
    const { f } = setup()
    expect(onHomePad({ ...f, vy: -0.5 })).toBe(false)
    expect(onHomePad({ ...f, y: baseHeight(f.mission) + 0.5 })).toBe(false)
  })

  test('cave missions open the hangar at the lookout', () => {
    expect(onHomePad(setup([], 0, 'last-light').f)).toBe(true)
  })
})

describe('repair', () => {
  test('restores full armor for 100 credits per missing point, leaving nothing to bill', () => {
    const { run, f } = setup([], 50)
    touchdown(run, f)
    touchdown(run, f)
    expect(f.armor).toBe(1)
    repair(run, f)
    expect(f.armor).toBe(3)
    expect(run.credits).toBe(-150)
    expect(settle(run, outcome(f)).repairs).toBe(0)
    expect(run.credits).toBe(-150)
  })

  test('damage taken after a repair is billed at settlement', () => {
    const { run, f } = setup()
    touchdown(run, f)
    repair(run, f)
    touchdown(run, f)
    expect(settle(run, outcome(f)).repairs).toBe(100)
    expect(run.credits).toBe(-200)
  })
})

describe('refit', () => {
  test('a new part applies to the flight in progress', () => {
    const { run, f } = setup([], 250)
    refit(run, f, 'speed')
    expect(run).toMatchObject({ credits: 0, active: ['speed'] })
    expect(f.specs.speed).toBe(loadout(['speed']).speed)
    refit(run, f, 'speed')
    expect(f.specs).toEqual(loadout())
  })

  test('seats taken by passengers cannot be removed or given up for plating', () => {
    const { run, f } = setup(['seats'], 200)
    f.aboard = 2
    expect(blocker(f, run.active, 'seats')).toBe('Unload passengers first')
    expect(blocker(f, run.active, 'armor')).toBe('Unload passengers first')
    refit(run, f, 'seats')
    refit(run, f, 'armor')
    expect(run).toMatchObject({ credits: 200, owned: ['seats'], active: ['seats'] })
    expect(f.specs.capacity).toBe(2)
    f.aboard = 1
    expect(blocker(f, run.active, 'seats')).toBeUndefined()
    refit(run, f, 'seats')
    expect(f.specs.capacity).toBe(1)
  })

  test('plating moves armor with maximum health and keeps the unpaid damage', () => {
    const { run, f } = setup([], 300)
    touchdown(run, f)
    refit(run, f, 'armor')
    expect([f.armor, f.specs.maxHealth, run.damage, run.credits]).toEqual([3, 4, 1, 100])
    refit(run, f, 'armor')
    expect([f.armor, f.specs.maxHealth, run.damage, run.credits]).toEqual([2, 3, 1, 100])
    expect(settle(run, outcome(f)).repairs).toBe(100)
  })

  test('plating removed with its last point of armor pays for that point at once', () => {
    const { run, f } = setup(['armor'])
    touchdown(run, f)
    touchdown(run, f)
    touchdown(run, f)
    expect(f.armor).toBe(1)
    refit(run, f, 'armor')
    expect([f.armor, f.specs.maxHealth, run.damage, run.credits]).toEqual([1, 3, 2, -100])
    expect(settle(run, outcome(f)).repairs).toBe(200)
    expect(run.credits).toBe(-300)
  })
})

test('unpaid damage counts against the credits for new parts', () => {
  const broke = setup([], 200)
  touchdown(broke.run, broke.f)
  touchdown(broke.run, broke.f)
  expect(broke.run.damage).toBe(2)
  refit(broke.run, broke.f, 'handling')
  expect(broke.run.owned).not.toContain('handling')
  expect(broke.run.credits).toBe(200)

  const flush = setup([], 400)
  touchdown(flush.run, flush.f)
  touchdown(flush.run, flush.f)
  refit(flush.run, flush.f, 'handling')
  expect(flush.run.owned).toContain('handling')
  repair(flush.run, flush.f)
  expect(flush.run.credits).toBe(0)
})

test('the issued airframe survives repairs and equipment changes without altering civilian seats', () => {
  const { run, f } = setup(['seats', 'seat3', 'armor'], 600, 'breakwater')
  expect(f.specs).toMatchObject({ capacity: 16, maxHealth: 4, armed: true })
  touchdown(run, f)
  refit(run, f, 'armor')
  refit(run, f, 'weapons')
  expect(f.specs).toMatchObject({ capacity: 16, maxHealth: 4, armed: true, cooldownScale: 0.75 })
  expect(f.armor).toBe(3)
  repair(run, f)
  expect(f.armor).toBe(4)
  expect(run.credits).toBe(200)
  const civilian = initial('daisy', loadout(run.active))
  expect(civilian.specs).toMatchObject({ capacity: 2, maxHealth: 4, armed: false })
})
