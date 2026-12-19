export const equipment = [
  {
    id: 'handling',
    name: 'Flight controls',
    price: 200,
    detail: '40% quicker acceleration, braking and turns',
  },
  { id: 'speed', name: 'Engine', price: 250, detail: '25% higher top speed' },
  { id: 'seats', name: 'Cabin extension', price: 300, detail: 'One extra passenger seat' },
  {
    id: 'integrity',
    name: 'Structural integrity',
    price: 300,
    detail: '50% higher landing limits for horizontal speed and descent',
  },
  {
    id: 'armor',
    name: 'Armor plating',
    price: 200,
    detail: 'One extra health point, one fewer seat',
  },
  {
    id: 'light',
    name: 'Searchlight',
    price: 150,
    detail: 'Illuminate terrain ahead of the cockpit',
  },
  {
    id: 'weapons',
    name: 'Weapon feeds',
    price: 300,
    detail: '25% shorter cannon and bomb cooldowns',
  },
] as const
type Upgrade = (typeof equipment)[number]['id']
export type Profile = { credits: number; owned: Upgrade[]; active: Upgrade[] }
export const fresh = (): Profile => ({ credits: 0, owned: [], active: [] })
export function loadout(active: Upgrade[] = []) {
  const armor = Number(active.includes('armor'))
  return {
    capacity: 2 + Number(active.includes('seats')) - armor,
    maxHealth: 3 + armor,
    landing: active.includes('integrity')
      ? { drift: { safe: 0.45, orange: 0.9 }, descent: { safe: 0.75, orange: 1.5 } }
      : { drift: { safe: 0.3, orange: 0.6 }, descent: { safe: 0.5, orange: 1 } },
    speed: active.includes('speed') ? 9.375 : 7.5,
    response: active.includes('handling') ? 1.4 : 1,
    cooldownScale: active.includes('weapons') ? 0.75 : 1,
    light: active.includes('light'),
  }
}
export function equip(p: Profile, id: Upgrade) {
  const item = equipment.find(e => e.id === id)!
  if (!p.owned.includes(id)) {
    if (p.credits < item.price) return
    p.credits -= item.price
    p.owned.push(id)
  }
  if (p.active.includes(id)) p.active = p.active.filter(a => a !== id)
  else p.active.push(id)
}
export function reward(delivered: number, complete: boolean, losses = 0) {
  if (losses > 0) return 25 * delivered
  return 100 * delivered + (complete ? 100 : 0)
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
    const owned = equipment.map(e => e.id).filter(id => p.owned.includes(id))
    return { credits: p.credits, owned, active: owned.filter(id => p.active.includes(id)) }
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
