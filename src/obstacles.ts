import { obstacle } from './section'
import type { Flight } from './game'

export function yaw(facing: number) {
  return -Math.PI / 2 + facing * 1.42
}

export function collision(f: Flight) {
  const cave = f.mission.setting === 'cave'
  const c = Math.cos(f.bank),
    s = Math.sin(f.bank),
    side = Math.cos(yaw(f.facing))
  // Project local coordinates using the same yaw and bank as the helicopter.
  function check(x: number, y: number, part: string) {
    const hit = obstacle(f, f.x + c * x - s * y, f.y + s * x + c * y)
    if (hit) return hit + ' · ' + part
  }
  // Check the swept rotor discs independently of blade animation speed.
  for (let i = -16; i <= 16; i++) {
    const u = i / 16
    const main = check(3.68 * u, 2.59, 'main rotor')
    if (main) return main
    const tail = check(side * (-4 + 0.66 * u), 1.88 - 0.66 * Math.sqrt(1 - u * u), 'tail rotor')
    if (tail) return tail
    if (cave) {
      const upper = check(side * (-4 + 0.66 * u), 1.88 + 0.66 * Math.sqrt(1 - u * u), 'tail rotor')
      if (upper) return upper
    }
  }
  for (let i = -16; i <= 16; i++) {
    const u = i / 16
    const hull = check(1.75 * u, 0.11, 'fuselage')
    if (hull) return hull
    const boom = check(side * (-2.61 + 1.55 * u), 1.39 - 0.25 * u, 'tail boom')
    if (boom) return boom
  }
}
