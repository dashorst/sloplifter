import type { Flight } from './game'
import { missionIds, missions, numberOf, type MissionId } from './missions'
import { equipment, slotOf, type Gear, type Upgrade } from './upgrades'

export const fleetSize = 3
const tableSize = 10

// One campaign attempt. It exists only while at least one helicopter is left.
export type Run = Gear & {
  started: string
  // Armor points lost on the flight in progress and not yet paid for.
  damage: number
  helicopters: number
  furthest: MissionId
  paid: Partial<Record<MissionId, number>>
  best: Partial<Record<MissionId, number>>
  rescued: number
}

export type Entry = {
  score: number
  missions: number
  rescued: number
  won: boolean
  date: string
}

export type Outcome = {
  mission: MissionId
  complete: boolean
  crashed: boolean
  delivered: number
  losses: number
  ticksLeft: number
}

export type Settlement = {
  reward: number
  earned: number
  points: number
  bonus: number
  best: number
  repairs: number
  lost: boolean
  helicopters: number
  status: 'running' | 'lost' | 'won'
}

export type Standing = { entry: Entry; table: Entry[]; place: number }

export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const newRun = (date: string): Run => ({
  started: date,
  damage: 0,
  helicopters: fleetSize,
  furthest: missionIds[0],
  credits: 0,
  owned: [],
  active: [],
  paid: {},
  best: {},
  rescued: 0,
})

export const selectable = (run: Run) => missionIds.slice(0, missionIds.indexOf(run.furthest) + 1)

export const runScore = (run: Run) =>
  Object.values(run.best).reduce((sum, points) => sum + points, 0)

export function reward(delivered: number, complete: boolean, losses = 0) {
  if (losses > 0) return 25 * delivered
  return 100 * delivered + (complete ? 100 : 0)
}

const pointCost = 100

export function repairCost(before: number, after: number) {
  return Math.max(0, before - after) * pointCost
}

// Stores the flight's missing armor with the run, so a reload cannot dodge the bill.
export function recordDamage(run: Run, f: Flight) {
  run.damage = f.specs.maxHealth - f.armor
}

// What the run can spend once its unpaid damage is repaired.
export const afterRepairs = (run: Run) => ({
  ...run,
  credits: run.credits - run.damage * pointCost,
})

// Charges the run for damage nobody repaired and returns the charge.
export function bill(run: Run) {
  const cost = run.damage * pointCost
  run.credits -= cost
  run.damage = 0
  return cost
}

export function outcome(f: Flight): Outcome {
  return {
    mission: f.mission.id,
    complete: f.end === 'Mission complete',
    crashed: f.armor === 0,
    delivered: f.saved,
    losses: f.mission.passengers - f.people.length,
    ticksLeft: f.ticksLeft,
  }
}

// Only a flawless rescue earns the completion points and the time bonus.
export function score(o: Outcome) {
  const flawless = o.complete && o.losses === 0
  const bonus = flawless && missions[o.mission].clock ? 10 * Math.floor(o.ticksLeft / 60) : 0
  return { points: 100 * o.delivered + (flawless ? 100 : 0) + bonus, bonus }
}

// Applies one finished flight to the run. Call it once, when the flight ends.
export function settle(run: Run, o: Outcome): Settlement {
  const repairs = bill(run)
  const result = reward(o.delivered, o.complete, o.losses)
  const earned = Math.max(0, result - (run.paid[o.mission] ?? 0))
  if (earned) {
    run.credits += earned
    run.paid[o.mission] = result
  }
  const { points, bonus } = score(o)
  if (points > (run.best[o.mission] ?? 0)) run.best[o.mission] = points
  run.rescued += o.delivered
  if (o.crashed) run.helicopters--
  const index = missionIds.indexOf(o.mission)
  const next = missionIds[index + 1]
  if (o.complete && next && index >= missionIds.indexOf(run.furthest)) run.furthest = next
  return {
    reward: result,
    earned,
    points,
    bonus,
    repairs,
    best: run.best[o.mission] ?? 0,
    lost: o.crashed,
    helicopters: run.helicopters,
    status: run.helicopters === 0 ? 'lost' : o.complete && !next ? 'won' : 'running',
  }
}

const named = (id: MissionId) => numberOf(id) + ' · ' + missions[id].name

export const others = (run: Run, id: MissionId) =>
  selectable(run)
    .filter(other => other !== id)
    .map(other => ({ id: other, label: named(other) }))

export function actions(run: Run, id: MissionId, end: string) {
  const next = missionIds[missionIds.indexOf(id) + 1]
  const primary =
    end === 'Mission complete' && next
      ? { id: next, label: 'Next mission →' }
      : { id, label: 'Retry →' }
  const alternatives = selectable(run)
    .filter(other => other !== primary.id)
    .map(other => ({
      id: other,
      label: other === id ? 'Replay mission' : named(other),
    }))
  return { primary, alternatives }
}

export function rank(table: Entry[], entry: Entry) {
  const ranked = [...table, entry].sort((a, b) => b.score - a.score).slice(0, tableSize)
  return { table: ranked, place: ranked.indexOf(entry) }
}

const runKey = 'sloplifter.run.v1',
  scoresKey = 'sloplifter.scores.v1',
  legacyKey = 'sloplifter.hangar.v1'

export function loadRun(store: Store, date: string): Run | undefined {
  try {
    const saved = store.getItem(runKey)
    if (saved !== null) {
      const run = parseRun(saved)
      // Damage left in a save belongs to a flight that was abandoned by a reload.
      if (run?.damage) {
        bill(run)
        saveRun(store, run)
      }
      return run
    }
    store.removeItem('tideline.hangar.v1')
    const legacy = store.getItem(legacyKey)
    if (legacy === null) return undefined
    const run = migrate(legacy, date)
    // Keep the old profile until its replacement is stored.
    if (!run || saveRun(store, run)) store.removeItem(legacyKey)
    return run
  } catch {
    return undefined
  }
}

export function saveRun(store: Store, run: Run) {
  try {
    store.setItem(runKey, JSON.stringify(run))
    return true
  } catch {
    return false
  }
}

export function loadScores(store: Store): Entry[] {
  try {
    const list: unknown = JSON.parse(store.getItem(scoresKey) ?? '[]')
    if (!Array.isArray(list)) return []
    return list
      .filter(isEntry)
      .sort((a, b) => b.score - a.score)
      .slice(0, tableSize)
  } catch {
    return []
  }
}

// Records the finished run in the high-score table and deletes its save.
export function endRun(store: Store, run: Run, won: boolean, date: string): Standing {
  const entry: Entry = {
    score: runScore(run),
    missions: won ? missionIds.length : missionIds.indexOf(run.furthest),
    rescued: run.rescued,
    won,
    date,
  }
  const standing = { entry, ...rank(loadScores(store), entry) }
  try {
    store.removeItem(runKey)
    store.setItem(scoresKey, JSON.stringify(standing.table))
  } catch {}
  return standing
}

type Json = Record<string, unknown>
function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null
const count = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number =>
  Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= max
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isMission = (v: unknown): v is MissionId => missionIds.includes(v as MissionId)

function isEntry(v: unknown): v is Entry {
  return (
    isObject(v) &&
    count(v.score) &&
    count(v.missions, missionIds.length) &&
    count(v.rescued) &&
    typeof v.won === 'boolean' &&
    isDate(v.date)
  )
}

function amounts(v: unknown) {
  const result: Partial<Record<MissionId, number>> = {}
  if (!isObject(v)) return result
  for (const id of missionIds) {
    const amount = v[id]
    if (count(amount) && amount > 0) result[id] = amount
  }
  return result
}

// Drops unknown parts and keeps at most one installed part per slot.
function gear(credits: unknown, owned: unknown, active: unknown): Gear | undefined {
  if (!Number.isSafeInteger(credits) || !Array.isArray(owned) || !Array.isArray(active)) return
  const purchases = new Set(owned),
    installed = new Set(active)
  const ids: Upgrade[] = equipment.map(e => e.id).filter(id => purchases.has(id))
  const slots = new Set<string>()
  return {
    credits: credits as number,
    owned: ids,
    active: ids.filter(id => {
      const slot = slotOf(id)
      if (!installed.has(id) || (slot && slots.has(slot))) return false
      if (slot) slots.add(slot)
      return true
    }),
  }
}

function parseRun(text: string): Run | undefined {
  const v = parse(text)
  if (!isObject(v)) return
  const wallet = gear(v.credits, v.owned, v.active)
  if (
    !wallet ||
    !isDate(v.started) ||
    !count(v.helicopters, fleetSize) ||
    v.helicopters === 0 ||
    !isMission(v.furthest) ||
    !count(v.rescued)
  )
    return
  return {
    started: v.started,
    damage: count(v.damage) ? v.damage : 0,
    helicopters: v.helicopters,
    furthest: v.furthest,
    ...wallet,
    paid: amounts(v.paid),
    best: amounts(v.best),
    rescued: v.rescued,
  }
}

// A pre-campaign hangar profile becomes a fresh run that keeps its wallet and progress.
function migrate(text: string, date: string): Run | undefined {
  const v = parse(text)
  if (!isObject(v)) return
  const wallet = gear(v.credits, v.owned, v.active)
  if (!wallet) return
  const paid = amounts(v.paid)
  const last = missionIds.length - 1
  let furthest = 0
  missionIds.forEach((id, i) => {
    const amount = paid[id] ?? 0
    if (amount >= reward(missions[id].passengers, true))
      furthest = Math.max(furthest, Math.min(i + 1, last))
    else if (amount > 0) furthest = Math.max(furthest, i)
  })
  return { ...newRun(date), ...wallet, paid, furthest: missionIds[furthest] }
}
