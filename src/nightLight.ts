import type { Flight } from './game'
import type { Mission } from './missions'

// Night covers the whole cave. Otherwise the dark closes in over a few metres around the edge,
// and daylight from the entrance keeps reaching past it, fading with depth.
export const fade = 4
export const glow = { spill: 0.5, reach: 18, floor: 0.15 }
export function darkness(m: Mission, x: number) {
  if (m.dark === undefined) return 0
  if (m.lighting === 'night') return 1
  const t = Math.min(1, Math.max(0, (x - m.dark + fade) / (2 * fade)))
  const depth = Math.max(0, x - m.dark)
  return (
    t * t * (3 - 2 * t) * Math.min(1 - glow.floor, 1 - glow.spill * Math.exp(-depth / glow.reach))
  )
}

// Trace a fan against the same cross-section used by the flight simulation.
export const rayCount = 49
export const roofTilt = 0.7
function surfaces(m: Mission) {
  const edges: number[][] = [
    [-100, 0, 5, 0],
    [m.pickup.x - 3.6, m.pickup.y, m.pickup.x + 3.6, m.pickup.y],
  ]
  if (m.setting !== 'cave') return edges
  for (let i = 1; i < m.route.length; i++) {
    const [x, y, roof] = m.route[i - 1],
      [u, v, top] = m.route[i]
    edges.push([x, y, u, v])
    if (x >= 15) edges.push([u, top, x, roof])
  }
  return edges
}
export function nightLight(upward = false) {
  let previous: Mission | undefined,
    edges: number[][] = []
  const distances = new Float32Array(rayCount)
  // A few samples across the illuminated patch approximate diffuse reflection.
  const bounce = new Float32Array(6 * 4)
  const source = { x: 0, y: 0, angle: 0, spread: 0, range: 0, distances, bounce }
  return (f: Flight) => {
    if (previous !== f.mission) {
      previous = f.mission
      edges = surfaces(previous)
    }
    const { facing, bank } = f
    const x = f.x + (upward ? 0.4 : 1.5) * facing,
      y = f.y + (upward ? 2.65 : 0.7)
    // The roof lamp leans forward with the nose instead of pointing straight up.
    const angle =
      (upward
        ? Math.PI / 2 - roofTilt * facing
        : Math.atan2(-1 + 0.48 * Math.abs(facing), facing)) + bank
    const spread = upward ? 0.62 : f.specs.light ? 0.55 : 0.39
    const range = f.armor ? (upward ? 14 : f.specs.lightRange) : 0
    Object.assign(source, { x, y, angle, spread, range })
    bounce.fill(0)
    for (let i = 0; i < rayCount; i++) {
      const t = (2 * i) / (rayCount - 1) - 1
      const dx = Math.cos(angle + t * spread),
        dy = Math.sin(angle + t * spread)
      let limit = range,
        nx = 0,
        ny = 0
      for (const [a, b, c, d] of edges) {
        const vx = c - a,
          vy = d - b,
          det = dx * vy - dy * vx
        if (Math.abs(det) < 1e-6) continue
        const along = ((a - x) * dy - (b - y) * dx) / det
        if (along < 0 || along > 1) continue
        const distance = ((a - x) * vy - (b - y) * vx) / det
        if (distance <= 0 || distance >= limit) continue
        limit = distance
        const length = Math.hypot(vx, vy)
        nx = -vy / length
        ny = vx / length
      }
      distances[i] = limit
      if (i % 8 === 4 && limit < range) {
        const k = Math.floor(i / 8) * 4
        const strength =
          (1 - t * t) * (1 - 0.8 * (limit / range) ** 2) * Math.max(0, -dx * nx - dy * ny)
        bounce[k] = x + dx * limit
        bounce[k + 1] = y + dy * limit
        bounce[k + 2] = nx * strength
        bounce[k + 3] = ny * strength
      }
    }
    return source
  }
}
export type NightBeam = ReturnType<ReturnType<typeof nightLight>>
