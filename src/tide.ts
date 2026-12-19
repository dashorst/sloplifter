import { quayEdge, shoreline } from './coast'
import { passage } from './cave'
import { allPickedUp, loseCivilian } from './rescue'
import type { Flight } from './game'

export const tideTicks = (capacity: number) => (capacity === 1 ? 120 : 90) * 60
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
export const seaLevel = (f: Flight) => 1.25 - (3.75 * f.ticksLeft) / tideTicks(f.specs.capacity)
export function surface(f: Flight, x: number) {
  if (f.cave) return 0
  if (x <= quayEdge) return baseHeight(false)
  if (x >= shoreline || f.tanks.some(t => Math.abs(t.center - x) <= 5)) return 0
  return seaLevel(f)
}

export function terrainHeight(f: Flight, x: number) {
  if (!f.cave) return surface(f, x)
  for (let i = 1; i < passage.length; i++) {
    const [a, y] = passage[i - 1],
      [b, h] = passage[i]
    if (x >= a && x <= b) return Math.max(0, y + ((h - y) * (x - a)) / (b - a))
  }
  return 0
}
