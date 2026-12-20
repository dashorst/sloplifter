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
    detail: 'Extends the 100 m cabin light to 150 m and widens the landing light',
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
  {
    id: 'roof',
    category: 'Equipment',
    name: 'Roof light',
    price: 200,
    detail: 'Lights the cave ceiling and marks it on the chart',
    effects: {},
  },
  {
    id: 'boost',
    category: 'Flight',
    name: 'Emergency booster',
    price: 350,
    detail: 'B or Boost for a one-second burst in flight. Recharges in ten seconds.',
    effects: {},
  },
] as const satisfies readonly Part[]
export type Upgrade = (typeof equipment)[number]['id']
const byId = new Map<Upgrade, Part>(equipment.map(item => [item.id, item]))
if (byId.size !== equipment.length) throw Error('Duplicate upgrade ID')

// What the hangar can sell from: the run's wallet and its purchased and installed parts.
export type Gear = { credits: number; owned: Upgrade[]; active: Upgrade[] }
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
    boost: active.includes('boost'),
    roof: active.includes('roof'),
    armed: false,
    capacity: Math.max(1, capacity),
    maxHealth,
    speed,
    response,
    cooldownScale,
    lightRange: light ? 15 : 10,
    light,
    landing: { drift: thresholds(drift), descent: thresholds(descent) },
  }
}
export function aircraft(specs: ReturnType<typeof loadout>, military: boolean) {
  return military
    ? { ...specs, armed: true, capacity: 16, maxHealth: 4 }
    : { ...specs, armed: false }
}
export function compatible(id: Upgrade, military: boolean) {
  return military ? byId.get(id)?.category !== 'Airframe' : id !== 'weapons'
}
export function slotOf(id: Upgrade) {
  return byId.get(id)!.slot
}
export function canPurchase(p: Gear, id: Upgrade) {
  const required = id === 'seat4' ? 'seat3' : id === 'seat3' ? 'seats' : undefined
  return p.credits >= byId.get(id)!.price && (!required || p.owned.includes(required))
}
// The installed parts after fitting or removing one, with at most one part per slot.
export function toggle(active: Upgrade[], id: Upgrade): Upgrade[] {
  if (active.includes(id)) return active.filter(a => a !== id)
  const slot = slotOf(id)
  return [...active.filter(a => !slot || slotOf(a) !== slot), id]
}
export function equip(p: Gear, id: Upgrade) {
  if (!p.owned.includes(id)) {
    if (!canPurchase(p, id)) return
    p.credits -= byId.get(id)!.price
    p.owned.push(id)
  }
  p.active = toggle(p.active, id)
}
