import { quayEdge, shoreline } from './coast'
import { floorAt, shaft } from './cave'
import { allPickedUp, loseCivilian } from './rescue'
import type { Flight } from './game'

export const tideTicks = 120 * 60
export const floodFailure = 'Beach flooded'

export function advanceTide(f: Flight) {
  if (f.cave || f.end || allPickedUp(f)) return
  f.ticksLeft--
  if (!f.ticksLeft) {
    while (!allPickedUp(f)) loseCivilian(f, f.people.length - 1)
    if (!f.people.length) f.end = floodFailure
    f.cues.push('alert')
  } else if (f.ticksLeft === 600 || f.ticksLeft === 300) {
    f.cues.push('alert')
  }
}

export const baseHeight = (cave: boolean) => (cave ? 0 : 3)
export const seaLevel = (f: Flight) => (f.daisy ? -2.5 : 1.25 - (3.75 * f.ticksLeft) / tideTicks)
export function surface(f: Flight, x: number) {
  if (f.cave) {
    if ((f.dusk || f.night) && x > shaft.left && x < shaft.right) {
      if (f.night && Math.abs(x - shaft.pad) <= 3.6) return shaft.level
      return floorAt(f.route, x)
    }
    return 0
  }
  if (x <= quayEdge) return baseHeight(false)
  if (x >= shoreline(f.pickup) || f.tanks.some(t => Math.abs(t.center - x) <= 5)) return 0
  return seaLevel(f)
}

export function terrainHeight(f: Flight, x: number) {
  const ground = surface(f, x)
  return f.cave ? Math.max(ground, floorAt(f.route, x)) : ground
}
