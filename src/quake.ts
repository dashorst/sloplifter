import type { Flight } from './game'
import { allPickedUp, loseCivilian } from './rescue'
import { passage } from './cave'

export const collapseSeconds = 120
export const entrance = 15
export const collapseFailure = 'Cave sealed'
export function hazards() {
  return passage
    .filter(([x]) => x >= 18 && x <= 89)
    .map(([x, floor, roof]) => ({
      x,
      floor,
      roof,
      y: roof,
      vy: 0,
      warning: 0,
      falling: false,
    }))
}
// Increase frequency and severity most sharply in the final 30 seconds.
export function intensity(ticksLeft: number) {
  const elapsed = 1 - ticksLeft / (collapseSeconds * 60)
  return 0.4 * elapsed + 0.6 * Math.max(0, 1 - ticksLeft / 1800)
}

function tremor(f: Flight) {
  const strength = intensity(f.ticksLeft)
  const random = f.random
  f.nextShake = Math.round((185 + random() * 140) * (1 - 0.66 * strength))
  f.shake = Math.round(32 + random() * 18 + strength * 29)
  f.cues.push('rumble')
  // Some tremors shake the aircraft without dislodging anything.
  if (random() > 0.48 + 0.39 * strength) return
  const near = f.rocks.filter(b => !b.warning && !b.falling && Math.abs(b.x - f.x) < 13)
  if (!near.length) return
  // Include the path ahead, so cruising blindly isn't a reliable dodge.
  const ahead = near.filter(b => (b.x - f.x) * f.vx > 0)
  const pool = ahead.length && random() < 0.75 ? ahead : near
  const first = pool[Math.floor(random() * pool.length)]
  function loosen(b: typeof first) {
    b.warning = Math.round(85 + random() * 42 - 25 * strength)
    b.y = b.roof
    b.vy = 0
  }
  loosen(first)
  if (strength > 0.5 && random() < strength * 0.65) {
    const others = near.filter(b => Math.abs(b.x - first.x) > 8)
    if (others.length) loosen(others[Math.floor(random() * others.length)])
  }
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
  if (f.shake > 0) f.shake--
  if (--f.nextShake <= 0) tremor(f)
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
    }
  }
}
