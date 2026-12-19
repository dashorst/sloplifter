import type { Flight } from './game'

export const rescueSeconds = 30
export const tideTicks = rescueSeconds * 60
export const floodFailure = 'Beach flooded'

export function advanceTide(f: Flight) {
  if (f.cave || f.end || f.exited + f.aboard === f.people.length) return
  f.ticksLeft--
  if (!f.ticksLeft) {
    f.end = floodFailure
    f.cues.push('alert')
  } else if (f.ticksLeft === 600 || f.ticksLeft === 300) {
    f.cues.push('alert')
  }
}
