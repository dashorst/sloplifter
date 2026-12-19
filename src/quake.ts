import type { Flight } from './game'
import { allPickedUp, loseCivilian } from './rescue'
import { passage } from './cave'

export const collapseSeconds = 180
export const entrance = 15
export const collapseFailure = 'Cave sealed'
export function hazards() {
  return passage
    .filter(([x]) => x === 44 || x === 68)
    .map(([x, floor, roof]) => ({
      x,
      floor,
      roof,
      y: roof,
      vy: 0,
      warning: 0,
      falling: false,
      armed: true,
    }))
}
export function quake(f: Flight, dt: number) {
  if (!f.cave || f.end || f.sealed) return
  if (--f.ticksLeft === 0) {
    f.sealed = true
    f.cues.push('rumble')
    // The tail must clear the entrance before the final slide.
    if (f.x + 4.6 >= entrance) {
      f.end = collapseFailure
      return
    }
    while (!allPickedUp(f)) loseCivilian(f, f.people.length - 1)
    if (!f.people.length) f.end = collapseFailure
    return
  }
  if (f.ticksLeft === 600 || f.ticksLeft === 300) f.cues.push('alert')
  for (const b of f.rocks) {
    const distance = Math.abs(f.x - b.x)
    if (b.falling) {
      b.vy -= 19 * dt
      b.y += b.vy * dt
      const dy = b.y - f.y
      const hit =
        (distance < 2.1 && dy > -0.4 && dy < 2.55) ||
        (distance < 4.1 && Math.abs(dy - 2.59 - f.bank * (b.x - f.x)) < 0.5)
      if (hit || b.y <= b.floor + 0.4) {
        b.falling = false
        f.bursts.push({ x: b.x, y: b.y, life: 0.25 })
        if (hit && !f.flash) {
          f.flash = 0.65
          if (--f.armor === 0) f.end = 'Rockfall'
          else f.cues.push('hit')
        }
      }
    } else if (b.warning) {
      if (--b.warning === 0) b.falling = true
    } else if (distance > 15) b.armed = true
    else if (b.armed && distance < 12) {
      b.armed = false
      b.warning = 100
      b.y = b.roof
      b.vy = 0
      f.cues.push('rumble')
    }
  }
}
