import { arsenal, combat } from './combat'
import { pads, collision } from './obstacles'
export const initial = () => ({
  ...arsenal(),
  heading: 1,
  facing: 1,
  bank: 0,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  aboard: 0,
  saved: 0,
  timer: 0,
  end: '',
})
export type Flight = ReturnType<typeof initial>
export const dt = 1 / 60
export function step(f: Flight, x: number, y: number, forward = false, down = false) {
  f.cues.length = 0
  if (f.end) return
  advance(f, x, y, forward, down)
  if (f.end && f.saved < 3 && f.casualty < 0) f.cues.push('explosion')
}
function advance(f: Flight, x: number, y: number, forward: boolean, down: boolean) {
  if (x) f.heading = x
  f.facing = Math.min(1, Math.max(-1, f.facing + f.heading * 0.1))
  const reversing = x * f.vx < 0
  f.vx += (x * 10 - f.vx) * (reversing ? 0.085 : 0.055)
  f.bank += ((f.y > 0 ? -0.014 * f.vx - 0.012 * (10 * x - f.vx) : 0) - f.bank) * 0.12
  f.vy += (y * 6 - f.vy) * 0.08
  f.x = Math.max(-11, Math.min(61, f.x + f.vx * dt))
  f.y = Math.min(14, f.y + f.vy * dt)
  if (f.y === 14) f.vy = 0
  combat(f, forward, down, dt)
  if (f.end) return
  if (f.y < 1.5 && f.tanks.some(t => t.alive && Math.abs(t.x - f.x) < 2.45)) {
    f.end = 'Collision'
    return
  }
  const impact = collision(f)
  if (impact) {
    f.end = impact
    return
  }
  const pad = pads.findIndex(p => f.x >= p - 3.6 && f.x <= p + 3.6)
  if (f.y <= 0 && pad >= 0) {
    if (f.vy < -5.95 || Math.abs(f.vx) > 6) f.end = 'Hard landing'
    f.y = f.vy = 0
    if (Math.abs(f.vx) < 1 && !f.end) {
      if (++f.timer >= 24) {
        f.timer = 0
        if (pad === 1 && f.aboard + f.saved < 3) f.aboard++
        if (pad === 0 && f.aboard > 0) {
          f.aboard--
          if (++f.saved === 3) f.end = 'Mission complete'
        }
      }
    } else f.timer = 0
  } else {
    f.timer = 0
    if (f.y <= 0) f.end = 'Lost at sea'
  }
}
