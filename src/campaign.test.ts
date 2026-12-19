import { describe, expect, test } from 'vitest'
import {
  actions,
  bill,
  endRun,
  loadRun,
  loadScores,
  newRun,
  others,
  outcome,
  rank,
  recordDamage,
  runScore,
  saveRun,
  score,
  selectable,
  settle,
  type Entry,
  type Outcome,
  type Run,
  type Store,
} from './campaign'
import { initial, step, type Flight } from './game'
import type { MissionId } from './missions'
import { baseHeight } from './tide'
import { loadout } from './upgrades'

const today = '2026-12-19'

function memory(entries: Record<string, string> = {}) {
  const data = new Map(Object.entries(entries))
  const store: Store = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: key => void data.delete(key),
  }
  return { store, data }
}

const flight = (mission: MissionId, result: Partial<Outcome> = {}): Outcome => ({
  mission,
  complete: false,
  crashed: false,
  delivered: 0,
  losses: 0,
  ticksLeft: 0,
  ...result,
})
const reached = (furthest: MissionId, more: Partial<Run> = {}): Run => ({
  ...newRun(today),
  furthest,
  ...more,
})
const crash = (mission: MissionId) => flight(mission, { crashed: true })
const win = (mission: MissionId, delivered: number, ticksLeft = 0) =>
  flight(mission, { complete: true, delivered, ticksLeft })

describe('helicopters', () => {
  test('a run starts with three and each crash destroys one until the run is lost', () => {
    const run = newRun(today)
    expect(run.helicopters).toBe(3)
    expect(settle(run, crash('daisy'))).toMatchObject({
      lost: true,
      helicopters: 2,
      status: 'running',
    })
    expect(settle(run, crash('daisy')).status).toBe('running')
    expect(settle(run, crash('daisy'))).toMatchObject({ helicopters: 0, status: 'lost' })
  })

  test('missed deadlines, floods, sealed caves and lost civilians cost no helicopter', () => {
    const run = newRun(today)
    for (const failure of [
      flight('daisy'),
      flight('rising-tide', { losses: 3 }),
      flight('high-pass', { delivered: 1, losses: 2 }),
    ])
      expect(settle(run, failure)).toMatchObject({ lost: false, helicopters: 3, status: 'running' })
  })

  test('a flight that ends with no armor counts as a crash', () => {
    const f = { ...initial('rising-tide'), armor: 0, end: 'Lost at sea' }
    expect(outcome(f).crashed).toBe(true)
    expect(outcome({ ...f, armor: 1, end: 'Beach flooded' }).crashed).toBe(false)
  })
})

describe('campaign order', () => {
  test('only the first mission is open, and each completion opens the next one', () => {
    const run = newRun(today)
    expect(selectable(run)).toEqual(['daisy'])
    settle(run, flight('daisy', { delivered: 0 }))
    expect(selectable(run)).toEqual(['daisy'])
    settle(run, win('daisy', 1))
    expect(selectable(run)).toEqual(['daisy', 'rising-tide'])
    settle(run, win('rising-tide', 3))
    settle(run, win('daisy', 1))
    expect(selectable(run)).toEqual(['daisy', 'rising-tide', 'last-light'])
  })

  test('the mission picker offers only unlocked missions', () => {
    const run = reached('rising-tide')
    expect(actions(run, 'rising-tide', 'Shot down')).toEqual({
      primary: { id: 'rising-tide', label: 'Retry →' },
      alternatives: [{ id: 'daisy', label: '01 · Driving Miss Daisy' }],
    })
    run.furthest = 'last-light'
    expect(actions(run, 'rising-tide', 'Mission complete')).toEqual({
      primary: { id: 'last-light', label: 'Next mission →' },
      alternatives: [
        { id: 'daisy', label: '01 · Driving Miss Daisy' },
        { id: 'rising-tide', label: 'Replay mission' },
      ],
    })
  })

  test('the briefing offers every other unlocked mission', () => {
    expect(others(newRun(today), 'daisy')).toEqual([])
    expect(others(reached('last-light'), 'rising-tide')).toEqual([
      { id: 'daisy', label: '01 · Driving Miss Daisy' },
      { id: 'last-light', label: '03 · Last Light' },
    ])
  })

  test('completing the last mission wins the campaign', () => {
    const run = reached('high-pass')
    expect(settle(run, win('below-the-rim', 2)).status).toBe('running')
    expect(settle(run, flight('high-pass', { delivered: 2 })).status).toBe('running')
    for (const [id, count, next] of [
      ['high-pass', 3, 'breakwater'],
      ['breakwater', 2, 'ferry-road'],
      ['ferry-road', 4, 'long-column'],
      ['long-column', 6, 'crossfire'],
      ['crossfire', 4, 'double-pass'],
      ['double-pass', 5, 'steel-sky'],
      ['steel-sky', 6, 'first-contact'],
    ] as const) {
      expect(settle(run, win(id, count)).status).toBe('running')
      expect(run.furthest).toBe(next)
    }
    expect(settle(run, win('first-contact', 6))).toMatchObject({ status: 'won', helicopters: 3 })
  })
})

describe('score', () => {
  test('pays 100 per civilian and 100 for completion, plus 10 per whole second left', () => {
    expect(score(win('daisy', 1, 30 * 60 + 59))).toEqual({ points: 500, bonus: 300 })
    expect(score(flight('daisy', { delivered: 1, ticksLeft: 1800 }))).toEqual({
      points: 100,
      bonus: 0,
    })
  })

  test.each([
    ['rising-tide', 4321, 720],
    ['last-light', 600, 100],
    ['high-pass', 59, 0],
    ['below-the-rim', 4321, 0],
  ] as const)('%s with %i ticks left earns a %i point time bonus', (id, ticksLeft, bonus) => {
    const f = { ...initial(id), saved: 2, end: 'Mission complete', ticksLeft }
    expect(score(outcome(f))).toEqual({ points: 300 + bonus, bonus })
  })

  test('replays improve the best score and payout but never repeat them', () => {
    const run = newRun(today)
    expect(settle(run, flight('daisy', { delivered: 1 }))).toMatchObject({
      earned: 100,
      points: 100,
    })
    expect(settle(run, win('daisy', 1, 600))).toMatchObject({ earned: 100, points: 300, best: 300 })
    expect(settle(run, win('daisy', 1, 60))).toMatchObject({ earned: 0, points: 210, best: 300 })
    settle(run, win('rising-tide', 3, 3000))
    expect(run.credits).toBe(600)
    expect(runScore(run)).toBe(300 + 900)
    expect(run.rescued).toBe(6)
  })

  test('casualties cut the payout and forfeit the completion and time bonus', () => {
    const run = reached('rising-tide')
    const result = settle(
      run,
      flight('rising-tide', { complete: true, delivered: 2, losses: 1, ticksLeft: 5000 }),
    )
    expect(result).toMatchObject({ reward: 50, earned: 50, points: 200, bonus: 0 })
    expect(selectable(run)).toContain('last-light')
  })

  test.each([
    ['rising-tide', 'tide'],
    ['last-light', 'deadline'],
    ['high-pass', 'collapse'],
    ['below-the-rim', 'no'],
  ] as const)(
    'on %s (%s clock) a full rescue outscores any rescue with casualties',
    (id, _clock) => {
      const rescue = (lost: number, ticksLeft: number) => {
        const f = initial(id)
        const people = f.people.slice(lost)
        return score(
          outcome({ ...f, people, saved: people.length, end: 'Mission complete', ticksLeft }),
        ).points
      }
      const fullClock = initial(id).ticksLeft
      expect(rescue(0, 0)).toBeGreaterThan(rescue(1, fullClock))
    },
  )
})

describe('high scores', () => {
  const entry = (score: number, date = today): Entry => ({
    score,
    missions: 1,
    rescued: 1,
    won: false,
    date,
  })

  test('keep the ten best runs, highest first, ahead of later ties', () => {
    let table: Entry[] = []
    for (const points of [50, 900, 300, 700, 100, 300, 800, 200, 600, 400, 500])
      table = rank(table, entry(points)).table
    expect(table.map(e => e.score)).toEqual([900, 800, 700, 600, 500, 400, 300, 300, 200, 100])
    const tie = entry(300, '2027-01-01')
    expect(rank(table, tie).place).toBe(8)
    expect(rank(table, entry(20)).place).toBe(-1)
  })

  test('a finished run is recorded, survives reload and deletes the save', () => {
    const { store } = memory()
    const run = reached('last-light', { rescued: 4 })
    settle(run, win('daisy', 1, 120))
    saveRun(store, run)
    const standing = endRun(store, run, false, '2026-12-20')
    expect(standing.entry).toEqual({
      score: 220,
      missions: 2,
      rescued: 5,
      won: false,
      date: '2026-12-20',
    })
    expect(loadRun(store, today)).toBeUndefined()
    expect(loadScores(store)).toEqual([standing.entry])
    const winner = reached('first-contact', { best: { daisy: 900 } })
    expect(endRun(store, winner, true, today)).toMatchObject({
      place: 0,
      entry: { won: true, missions: 12 },
    })
    expect(loadScores(store).map(e => e.score)).toEqual([900, 220])
  })
})

describe('saves', () => {
  test('a run round-trips through storage, including repair debt', () => {
    const { store } = memory()
    const run: Run = {
      ...newRun(today),
      helicopters: 2,
      furthest: 'below-the-rim',
      credits: -300,
      owned: ['seats', 'springs'],
      active: ['springs'],
      paid: { daisy: 200, 'rising-tide': 400 },
      best: { daisy: 450 },
      rescued: 9,
    }
    expect(saveRun(store, run)).toBe(true)
    expect(loadRun(store, '2030-01-01')).toEqual(run)
  })

  test.each([
    ['not JSON', '{"credits'],
    ['no helicopters', JSON.stringify({ ...newRun(today), helicopters: 0 })],
    ['an unknown mission', JSON.stringify({ ...newRun(today), furthest: 'moon' })],
    ['a missing wallet', JSON.stringify({ ...newRun(today), credits: 'lots' })],
    ['negative helicopters', JSON.stringify({ ...newRun(today), helicopters: -1 })],
    ['four helicopters', JSON.stringify({ ...newRun(today), helicopters: 4 })],
    ['half a helicopter', JSON.stringify({ ...newRun(today), helicopters: 1.5 })],
  ])('a save with %s is treated as no save', (_, text) => {
    expect(loadRun(memory({ 'sloplifter.run.v1': text }).store, today)).toBeUndefined()
  })

  test('unknown parts, doubled slots and bad amounts are dropped from a save', () => {
    const text = JSON.stringify({
      ...newRun(today),
      owned: ['laser', 'springs', 'air'],
      active: ['springs', 'air', 'laser'],
      paid: { daisy: -5, 'rising-tide': 400, moon: 9 },
    })
    expect(loadRun(memory({ 'sloplifter.run.v1': text }).store, today)).toMatchObject({
      owned: ['springs', 'air'],
      active: ['springs'],
      paid: { 'rising-tide': 400 },
    })
  })

  test('installed parts the run does not own are dropped from a save', () => {
    const text = JSON.stringify({ ...newRun(today), owned: ['air'], active: ['springs', 'air'] })
    expect(loadRun(memory({ 'sloplifter.run.v1': text }).store, today)).toMatchObject({
      owned: ['air'],
      active: ['air'],
    })
  })

  test('broken high-score entries are dropped and the rest stay ranked', () => {
    const entry = (score: number): Entry => ({
      score,
      missions: 2,
      rescued: 3,
      won: false,
      date: today,
    })
    const text = JSON.stringify([
      entry(300),
      { ...entry(900), score: 'x' },
      null,
      entry(500),
      { ...entry(800), date: 'yesterday' },
      { ...entry(700), missions: 13 },
    ])
    expect(loadScores(memory({ 'sloplifter.scores.v1': text }).store)).toEqual([
      entry(500),
      entry(300),
    ])
  })

  test('a broken high-score table reads as empty', () => {
    expect(loadScores(memory({ 'sloplifter.scores.v1': '[{"score":"x"}' }).store)).toEqual([])
  })

  test('storage that throws reports a failed save instead of crashing', () => {
    const broken: Store = {
      getItem: () => {
        throw Error('denied')
      },
      setItem: () => {
        throw Error('denied')
      },
      removeItem: () => {},
    }
    expect(saveRun(broken, newRun(today))).toBe(false)
    expect(loadRun(broken, today)).toBeUndefined()
    expect(loadScores(broken)).toEqual([])
  })
})

// Touches down on the home pad: a firm landing costs one armor point, a red one three.
function touchdown(run: Run, f: Flight, red = false) {
  Object.assign(f, {
    y: baseHeight(f.mission) + 0.004,
    vx: red ? 0.7 : 0.45,
    vy: red ? -0.7 : -0.8,
  })
  step(f, 0, 0)
  recordDamage(run, f)
}

describe('repairs', () => {
  test('damage nobody repaired is billed once, when the flight settles', () => {
    const run = newRun(today)
    const f = initial('rising-tide')
    touchdown(run, f)
    expect(f.armor).toBe(2)
    expect(run.credits).toBe(0)
    expect(settle(run, outcome(f))).toMatchObject({ repairs: 100, earned: 0 })
    expect(run.credits).toBe(-100)
    expect(settle(run, outcome(initial('rising-tide'))).repairs).toBe(0)
    expect(run.credits).toBe(-100)
  })

  test.each([
    [[], 300],
    [['armor'], 400],
  ] as const)('a crash with %j bills every armor point and a helicopter', (active, repairs) => {
    const run = reached('rising-tide', { owned: [...active], active: [...active] })
    const f = initial('rising-tide', loadout(run.active))
    touchdown(run, f)
    touchdown(run, f, true)
    expect(f.end).toBe('Hard landing')
    expect(settle(run, outcome(f))).toMatchObject({ repairs, lost: true, helicopters: 2 })
    expect(run.credits).toBe(-repairs)
  })

  test('a flight abandoned by a reload is billed once when the run loads', () => {
    const { store } = memory()
    const run = { ...newRun(today), credits: 50 }
    touchdown(run, initial('rising-tide'), true)
    saveRun(store, run)
    expect(loadRun(store, today)).toMatchObject({ credits: -250, damage: 0 })
    expect(loadRun(store, today)).toMatchObject({ credits: -250, damage: 0 })
  })

  test('billing charges 100 credits per point and clears the debt', () => {
    const run = { ...newRun(today), damage: 2 }
    expect(bill(run)).toBe(200)
    expect(bill(run)).toBe(0)
    expect(run).toMatchObject({ credits: -200, damage: 0 })
  })

  test('a save from before pending damage loads without any', () => {
    const { damage: _, ...old } = newRun(today)
    const { store } = memory({ 'sloplifter.run.v1': JSON.stringify(old) })
    expect(loadRun(store, today)).toEqual(newRun(today))
  })
})

describe('migration', () => {
  test('a hangar profile becomes the current run and the old key is removed', () => {
    const { store, data } = memory({
      'sloplifter.hangar.v1': JSON.stringify({
        credits: 35,
        owned: ['armor', 'seats'],
        active: ['armor'],
        paid: { daisy: 200, 'rising-tide': 100 },
      }),
    })
    const run = loadRun(store, today)
    expect(run).toEqual({
      ...newRun(today),
      credits: 35,
      owned: ['seats', 'armor'],
      active: ['armor'],
      paid: { daisy: 200, 'rising-tide': 100 },
      furthest: 'rising-tide',
    })
    expect(data.has('sloplifter.hangar.v1')).toBe(false)
    expect(loadRun(store, '2030-01-01')).toEqual(run)
  })

  test.each([
    [{}, 'daisy'],
    [{ daisy: 100 }, 'daisy'],
    [{ 'last-light': 400 }, 'below-the-rim'],
    [{ 'below-the-rim': 250 }, 'below-the-rim'],
    [{ daisy: 200, 'high-pass': 400 }, 'breakwater'],
  ])('paid %j unlocks up to %s', (paid, furthest) => {
    const legacy = JSON.stringify({ credits: 0, owned: [], active: [], paid })
    const run = loadRun(memory({ 'sloplifter.hangar.v1': legacy }).store, today)
    expect(run?.furthest).toBe(furthest)
    expect(run?.helicopters).toBe(3)
  })

  test.each([
    ['a bad shape', '{"credits": "x"}'],
    ['not JSON', '{"credits'],
  ])('a hangar profile with %s is discarded', (_, text) => {
    const { store, data } = memory({ 'sloplifter.hangar.v1': text })
    expect(loadRun(store, today)).toBeUndefined()
    expect(data.size).toBe(0)
  })
})
