import { lighthouse, quayEdge } from './coast'
import { baseHeight } from './tide'
import { rock } from './cave'
import type { Flight } from './game'

export const lookoutX = -9,
  cottage = 10
export const trees = Array.from({ length: 6 }, (_, i) => ({
  x: 12.5 + i * 0.67,
  height: 1.7 + ((i * 17) % 7) * 0.38,
}))

// Skyline in the flight plane, measured from the level of the skids.
function obstacle(x: number, y: number, { mission, x: flightX }: Flight) {
  const cave = mission.setting === 'cave',
    pickup = mission.pickup.x
  const woods = mission.military ?? mission.fire
  if (woods) {
    for (const tree of woods.trees) {
      const dx = Math.abs(x - tree.x)
      if (y <= tree.height && (dx < 0.16 || dx < 1.15 * (1 - y / tree.height))) return 'Tree'
    }
    if (mission.military) return
  }
  const dx = Math.abs(x - (cave ? lookoutX : lighthouse))
  if (
    (cave || mission.lighthouse) &&
    ((dx < 0.7 && y <= 5.55) ||
      (dx < 0.85 && y >= 5.45 && y <= 5.65) ||
      (dx < 0.47 && y <= 6.05) ||
      (dx < 0.9 && y >= 6.35 && y <= 7.005 - (dx * 0.65) / 0.9))
  )
    return 'Lighthouse'
  if (mission.rig) {
    const { left, right, derrick } = mission.rig
    if (x >= left && x <= right && y < mission.pickup.y && Math.abs(flightX - pickup) > 3.6)
      return 'Rig deck'
    if (Math.abs(x - derrick) < 1.9 && y < mission.pickup.y + 4.15) return 'Derrick'
    return
  }
  if (mission.offshore) {
    if (Math.abs(x - pickup - 9) < 1.9 && y < 4) return 'Wheelhouse'
    return
  }
  const house = Math.abs(x - pickup - cottage)
  if ((house <= 1.5 && y <= 2) || (house <= 1.42 && y <= 3.2 - house * 0.98)) return 'House'
  const distance = x < 0 ? -x : x - pickup
  if (
    (cave || x > 0) &&
    distance > 11.5 &&
    trees.some(t => y <= t.height * (1 - Math.abs(distance - t.x) / 0.925))
  )
    return 'Tree'
}

export function yaw(facing: number) {
  return -Math.PI / 2 + facing * 1.42
}

export function collision(f: Flight) {
  const m = f.mission,
    cave = m.setting === 'cave'
  const c = Math.cos(f.bank),
    s = Math.sin(f.bank),
    side = Math.cos(yaw(f.facing))
  // Project local coordinates using the same yaw and bank as the helicopter.
  function check(x: number, y: number, part: string) {
    const px = f.x + c * x - s * y,
      py = f.y + s * x + c * y
    if (!cave && px <= quayEdge && f.x > quayEdge && py < 3)
      return (m.military ? 'Embankment · ' : 'Seawall · ') + part
    if (f.sealed && px >= 15) return 'Rock wall · ' + part
    const hit =
      m.setting === 'cave' && px > 0
        ? rock(px, py, m.route)
        : obstacle(px, px <= quayEdge ? py - baseHeight(m) : py, f)
    if (hit) return (cave && hit === 'Lighthouse' ? 'Lookout' : hit) + ' · ' + part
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
  if (!m.military && f.y <= 0 && f.tanks.some(t => Math.abs(f.x - t.center) <= 6.5))
    return 'Bridge · skids'
}
