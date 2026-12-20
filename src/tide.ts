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
