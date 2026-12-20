import { afterRepairs, recordDamage, repairCost, type Run } from './campaign'
import type { Flight } from './game'
import { baseHeight } from './tide'
import { aircraft, compatible, canPurchase, equip, loadout, toggle, type Upgrade } from './upgrades'

// Mid-flight, the hangar opens only while the helicopter stands on the home pad.
export const onHomePad = (f: Flight) =>
  !f.end && f.vy === 0 && Math.abs(f.x) <= 3.6 && f.y === baseHeight(f.mission)

// Pays 100 credits per missing point and restores full armor.
export function repair(run: Run, f: Flight) {
  run.credits -= repairCost(f.specs.maxHealth, f.armor)
  f.armor = f.specs.maxHealth
  recordDamage(run, f)
}

// Why fitting or removing the part is not allowed on this flight, if it is not.
export function blocker(f: Flight, active: Upgrade[], id: Upgrade) {
  if (!compatible(id, f.specs.armed)) return 'Incompatible aircraft'
  if (aircraft(loadout(toggle(active, id)), f.specs.armed).capacity < f.aboard)
    return 'Unload passengers first'
}

// Buys, fits or removes a part for the flight in progress. Armor plating moves the
// current and the maximum health together, so the unpaid damage stays the same.
export function refit(run: Run, f: Flight, id: Upgrade) {
  if (blocker(f, run.active, id)) return
  if (!run.owned.includes(id) && !canPurchase(afterRepairs(run), id)) return
  equip(run, id)
  const specs = aircraft(loadout(run.active), f.specs.armed)
  const armor = f.armor + specs.maxHealth - f.specs.maxHealth
  // Plating removed with its last point of armor pays for that point now.
  run.credits -= repairCost(1, armor)
  f.armor = Math.max(1, armor)
  f.specs = specs
  recordDamage(run, f)
}
