import { missionIds, type MissionId } from './missions'
type Effects = {
  seats?: number
  health?: number
  speed?: number
  response?: number
  cooldown?: number
  light?: boolean
  // Landing bonuses in tenths of a displayed m/s, before doubling for the red zone.
  drift?: number
  descent?: number
}
type Part = {
  id: string
  name: string
  category: string
  price: number
  detail: string
  effects: Effects
  slot?: string
}
export const equipment = [
  {
    id: 'handling',
    category: 'Flight',
    name: 'Flight controls',
    price: 200,
    detail: '40% quicker acceleration, braking and turns',
    effects: { response: 1.4 },
  },
  {
    id: 'speed',
    category: 'Flight',
    name: 'Engine',
    price: 250,
    detail: '25% higher top speed',
    effects: { speed: 1.25 },
  },
  {
    id: 'seats',
    category: 'Airframe',
    name: 'Passenger seat 2',
    price: 400,
    detail: 'Adds a second passenger seat',
    effects: { seats: 1 },
  },
  {
    id: 'seat3',
    category: 'Airframe',
    name: 'Passenger seat 3',
    price: 800,
    detail: 'Requires purchase of seat 2',
    effects: { seats: 1 },
  },
  {
    id: 'seat4',
    category: 'Airframe',
    name: 'Passenger seat 4',
    price: 800,
    detail: 'Requires purchase of seat 3',
    effects: { seats: 1 },
  },
  {
    id: 'armor',
    category: 'Airframe',
    name: 'Armor plating',
    price: 200,
    detail: 'One extra health point, costs one seat above the minimum of one',
    effects: { health: 1, seats: -1 },
  },
  // Keep the original save ID for pilots who already bought the braces.
  {
    id: 'integrity',
    category: 'Landing gear',
    name: 'Steel skid braces',
    price: 300,
    detail: 'Adds 1.5 m/s to safe drift and 2.5 m/s to safe descent',
    effects: { drift: 15, descent: 25 },
  },
  {
    id: 'springs',
    category: 'Landing gear',
    slot: 'Suspension',
    name: 'Coil springs',
    price: 150,
    detail: 'Adds 1 m/s to safe descent',
    effects: { descent: 10 },
  },
  {
    id: 'air',
    category: 'Landing gear',
    slot: 'Suspension',
    name: 'Air suspension',
    price: 350,
    detail: 'Adds 3 m/s to safe descent',
    effects: { descent: 30 },
  },
  {
    id: 'hydraulics',
    category: 'Landing gear',
    slot: 'Suspension',
    name: 'Hydraulic dampers',
    price: 400,
    detail: 'Adds 1 m/s to safe drift and 2 m/s to safe descent',
    effects: { drift: 10, descent: 20 },
  },
  {
    id: 'light',
    category: 'Equipment',
    name: 'Floodlight',
    price: 150,
    detail: 'Extends the 60 m cabin light to 150 m and widens the landing light',
    effects: { light: true },
  },
  {
    id: 'weapons',
    category: 'Equipment',
    name: 'Weapon feeds',
    price: 300,
    detail: '25% shorter cannon and bomb cooldowns',
    effects: { cooldown: 0.75 },
  },
] as const satisfies readonly Part[]
export type Upgrade = (typeof equipment)[number]['id']
const byId = new Map<Upgrade, Part>(equipment.map(item => [item.id, item]))
if (byId.size !== equipment.length) throw Error('Duplicate upgrade ID')

// What the hangar can sell from: the run's wallet and its purchased and installed parts.
export type Gear = { credits: number; owned: Upgrade[]; active: Upgrade[] }
export type Profile = Gear & { paid: Partial<Record<MissionId, number>> }
export const fresh = (): Profile => ({ paid: {}, credits: 0, owned: [], active: [] })
function thresholds(tenths: number) {
  return { safe: tenths / 100, orange: tenths / 50 }
}
export function loadout(active: Upgrade[] = []) {
  let capacity = 1,
    maxHealth = 3,
    speed = 7.5,
    response = 1,
    cooldownScale = 1,
    light = false
  let drift = 30,
    descent = 50
  for (const id of active) {
    const e = byId.get(id)!.effects
    capacity += e.seats ?? 0
    maxHealth += e.health ?? 0
    speed *= e.speed ?? 1
    response *= e.response ?? 1
    cooldownScale *= e.cooldown ?? 1
    light ||= !!e.light
    drift += e.drift ?? 0
    descent += e.descent ?? 0
  }
  return {
    capacity: Math.max(1, capacity),
    maxHealth,
    speed,
    response,
    cooldownScale,
    lightRange: light ? 15 : 6,
    light,
    landing: { drift: thresholds(drift), descent: thresholds(descent) },
  }
}
export function slotOf(id: Upgrade) {
  return byId.get(id)!.slot
}
export function canPurchase(p: Profile, id: Upgrade) {
  const required = id === 'seat4' ? 'seat3' : id === 'seat3' ? 'seats' : undefined
  return p.credits >= byId.get(id)!.price && (!required || p.owned.includes(required))
}
export function equip(p: Profile, id: Upgrade) {
  const item = byId.get(id)!
  if (!p.owned.includes(id)) {
    if (!canPurchase(p, id)) return
    p.credits -= item.price
    p.owned.push(id)
  }
  if (p.active.includes(id)) p.active = p.active.filter(a => a !== id)
  else {
    if (item.slot) p.active = p.active.filter(a => slotOf(a) !== item.slot)
    p.active.push(id)
  }
}
export function reward(delivered: number, complete: boolean, losses = 0) {
  if (losses > 0) return 25 * delivered
  return 100 * delivered + (complete ? 100 : 0)
}
export function settleReward(profile: Profile, mission: MissionId, result: number) {
  const previous = profile.paid[mission] ?? 0
  const earned = Math.max(0, result - previous)
  if (earned) {
    profile.credits += earned
    profile.paid[mission] = result
  }
  return earned
}
export function repairCost(before: number, after: number) {
  return Math.max(0, before - after) * 100
}
const key = 'sloplifter.hangar.v1'
export function restore(): Profile {
  try {
    localStorage.removeItem('tideline.hangar.v1')
    const p = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      !p ||
      !Number.isSafeInteger(p.credits) ||
      !Array.isArray(p.owned) ||
      !Array.isArray(p.active)
    )
      return fresh()
    const purchases = new Set(p.owned),
      installed = new Set(p.active)
    const owned = equipment.map(e => e.id).filter(id => purchases.has(id))
    const slots = new Set<string>()
    const active = owned.filter(id => {
      const slot = slotOf(id)
      if (!installed.has(id) || (slot && slots.has(slot))) return false
      if (slot) slots.add(slot)
      return true
    })
    const paid: Profile['paid'] = {}
    for (const id of missionIds) {
      const amount = p.paid?.[id]
      if (Number.isSafeInteger(amount) && amount > 0) paid[id] = amount
    }
    return { credits: p.credits, owned, active, paid }
  } catch {
    return fresh()
  }
}
export function persist(p: Profile) {
  try {
    localStorage.setItem(key, JSON.stringify(p))
    return true
  } catch {
    return false
  }
}
