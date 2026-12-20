import { quayEdge, shoreline } from './coast'
import { floorAt } from './cave'
import { allPickedUp, loseCivilian } from './rescue'
import type { Flight } from './game'
import type { Mission } from './missions'

export const tideTicks = 120 * 60

export function advanceTide(f: Flight) {
  if (f.mission.clock?.kind !== 'tide' || f.end || allPickedUp(f)) return
  f.ticksLeft--
  if (!f.ticksLeft) {
    while (!allPickedUp(f)) loseCivilian(f, f.people.length - 1)
    if (!f.people.length) f.end = f.mission.clock.failure
    f.cues.push('alert')
  } else if (f.ticksLeft === 600 || f.ticksLeft === 300) {
    f.cues.push('alert')
  }
}

export const quayHeight = 3
export const baseHeight = (m: Mission) => (m.setting === 'cave' ? 0 : quayHeight)
export const seaLevel = (f: Flight) =>
  f.mission.setting === 'city' || f.mission.military || f.mission.offshore
    ? -2.5
    : 1.25 -
      (3.75 * f.ticksLeft) / (f.mission.clock?.kind === 'tide' ? f.mission.clock.ticks : tideTicks)
export function surface(f: Flight, x: number) {
  const m = f.mission
  if (m.setting === 'cave') {
    if (m.shaft && x > m.shaft.left && x < m.shaft.right) {
      if (Math.abs(x - m.pickup.x) <= 3.6) return m.pickup.y
      return floorAt(m.route, x)
    }
    return 0
  }
  if (x <= quayEdge) return quayHeight
  if (m.rig) return x >= m.rig.left && x <= m.rig.right ? m.pickup.y : seaLevel(f)
  if (m.military || m.fire) return 0
  if (x >= shoreline(m.pickup.x) || f.tanks.some(t => Math.abs(t.center - x) <= 5)) return 0
  return seaLevel(f)
}

export function terrainHeight(f: Flight, x: number) {
  const ground = surface(f, x)
  return f.mission.setting === 'cave' ? Math.max(ground, floorAt(f.mission.route, x)) : ground
}
