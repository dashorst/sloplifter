import { cottage, lighthouse, quayEdge, trees, wheelhouse } from './coast'
import { floorAt, lookoutX, rock } from './cave'
import { quayHeight, seaLevel } from './tide'
import type { Flight } from './game'
import type { Mission } from './missions'

// A section runs from the previous section's edge up to and including `through`,
// or up to `until` when the next section owns that edge.
type Edge = { through: number } | { until: number }
export type Section = Edge &
  (
    | { kind: 'quay'; wall: 'Seawall' | 'Embankment'; lighthouse: boolean; shops: boolean }
    | { kind: 'sea' }
    // A beach without a shore is a clearing in the woods.
    | { kind: 'beach'; pickup: number; shore: boolean }
    | { kind: 'rig'; pad: number; deck: number; derrick: number }
    | { kind: 'ship'; pad: number }
    // In a landing zone the troops come to wherever the helicopter sets down.
    | { kind: 'woods'; trees: { x: number; height: number }[]; landingZone: boolean }
    | { kind: 'lookout' }
    | { kind: 'passage'; route: number[][] }
    | { kind: 'shaft'; route: number[][]; pad: { x: number; y: number } }
  )

export const sectionAt = (m: Mission, x: number) =>
  m.sections.find(s => ('through' in s ? x <= s.through : x < s.until))!

function ground(s: Section, f: Flight, x: number) {
  switch (s.kind) {
    case 'quay':
      return quayHeight
    case 'sea':
      return seaLevel(f)
    case 'rig':
      return s.deck
    case 'shaft':
      return Math.abs(x - s.pad.x) <= 3.6 ? s.pad.y : floorAt(s.route, x)
    case 'beach':
    case 'ship':
    case 'woods':
    case 'lookout':
    case 'passage':
      return 0
  }
}

// Where the skids come to rest.
export const surface = (f: Flight, x: number) => ground(sectionAt(f.mission, x), f, x)

// The highest solid ground, including cave floor the skids cannot rest on.
export function terrainHeight(f: Flight, x: number) {
  const s = sectionAt(f.mission, x),
    level = ground(s, f, x)
  return 'route' in s ? Math.max(level, floorAt(s.route, x)) : level
}

function tower(x: number, y: number) {
  const dx = Math.abs(x)
  return (
    (dx < 0.7 && y <= 5.55) ||
    (dx < 0.85 && y >= 5.45 && y <= 5.65) ||
    (dx < 0.47 && y <= 6.05) ||
    (dx < 0.9 && y >= 6.35 && y <= 7.005 - (dx * 0.65) / 0.9)
  )
}

// The grove past the pickup, mirrored behind the lookout.
function grove(distance: number, y: number) {
  if (distance > 11.5 && trees.some(t => y <= t.height * (1 - Math.abs(distance - t.x) / 0.925)))
    return 'Tree'
}

// Skyline in the flight plane, measured from the level of the skids.
export function obstacle(f: Flight, x: number, y: number) {
  const s = sectionAt(f.mission, x)
  switch (s.kind) {
    case 'quay':
      if (f.x > quayEdge && y < quayHeight) return s.wall
      if (s.lighthouse && tower(x - lighthouse, y - quayHeight)) return 'Lighthouse'
      return
    case 'sea':
      return
    case 'beach': {
      const house = Math.abs(x - s.pickup - cottage)
      if ((house <= 1.5 && y <= 2) || (house <= 1.42 && y <= 3.2 - house * 0.98)) return 'House'
      return grove(x - s.pickup, y)
    }
    case 'rig':
      if (y < s.deck && Math.abs(f.x - s.pad) > 3.6) return 'Rig deck'
      if (Math.abs(x - s.derrick) < 1.9 && y < s.deck + 4.15) return 'Derrick'
      return
    case 'ship':
      if (Math.abs(x - (s.pad + wheelhouse)) < 1.9 && y < 4) return 'Wheelhouse'
      return
    case 'woods':
      for (const tree of s.trees) {
        const dx = Math.abs(x - tree.x)
        if (y <= tree.height && (dx < 0.16 || dx < 1.15 * (1 - y / tree.height))) return 'Tree'
      }
      return
    case 'lookout':
      return tower(x - lookoutX, y) ? 'Lookout' : grove(-x, y)
    case 'passage':
    case 'shaft':
      return f.sealed && x >= 15 ? 'Rock wall' : rock(x, y, s.route)
  }
}

// 0 is the home pad, 1 the pickup, -1 no pad.
export function padAt(f: Flight, x: number) {
  const s = sectionAt(f.mission, x)
  if (s.kind === 'woods' && s.landingZone) return 1
  return [0, f.mission.pickup.x].findIndex(p => x >= p - 3.6 && x <= p + 3.6)
}

export function offPad(f: Flight, x: number) {
  const { kind } = sectionAt(f.mission, x)
  return kind === 'sea' ? 'Lost at sea' : kind === 'rig' ? 'Rig deck · skids' : 'Rocky landing'
}
