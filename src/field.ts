import type { Flight } from './game'

// Repeated positions are members of the same squad.
export function forest(woods: number[]) {
  return woods.flatMap(x =>
    [-1.4, 0, 1.35].map((offset, i) => ({ x: x + offset, height: [3.5, 5.2, 4.2][i] })),
  )
}
export function field(
  positions: number[],
  patrols: number[],
  woods: number[],
  jets = 0,
  saucers: number[] = [],
) {
  const reach = Math.max(...positions)
  const trees = forest(woods)
  return {
    reach,
    pickup: { x: reach, y: 0 },
    passengers: positions.length,
    military: { positions, patrols, trees, jets, saucers },
  }
}

export function nearestSquad(f: Flight) {
  let closest: number | undefined
  for (let i = f.exited + f.aboard; i < f.people.length; i++) {
    const x = f.people[i].origin
    if (closest === undefined || Math.abs(x - f.x) < Math.abs(closest - f.x)) closest = x
  }
  return closest
}

export const rallyRange = 9

export function runToChopper(f: Flight, landed: boolean, door: number) {
  const next = f.exited + f.aboard
  let boarding = -1
  for (let i = next; i < f.people.length; i++) {
    const p = f.people[i]
    const nearby = Math.abs(f.x - p.origin) <= rallyRange
    const gathering =
      nearby && f.aboard < f.specs.capacity && f.y < 3.5 && f.vy <= 0 && Math.abs(f.vx) < 2
    const side = p.x < f.x ? -1 : 1
    if (p.gathering && !gathering) {
      p.scatter = 90
      p.escape = f.x + (p.id % 2 ? 1 : -1) * (4 + p.id * 0.35)
    }
    p.gathering = gathering
    p.time++
    const patrol = p.origin + 3 * Math.sin(p.time * (0.016 + p.id * 0.001) + p.id * 2.4)
    let target = patrol
    if (gathering) {
      p.scatter = 0
      target = landed ? door : f.x + side * (2.6 + 0.38 * (p.id % 3))
    } else if (p.scatter > 0) {
      p.scatter--
      target = p.escape
    }
    const distance = target - p.x
    const travel = Math.sign(distance) * Math.min(Math.abs(distance), 5.4 / 60)
    p.x += travel
    p.walking = Math.abs(travel) > 0.0001
    p.stride += travel * 6
    if (landed && gathering && Math.abs(p.x - door) < 0.06 && boarding < 0) boarding = i
  }
  // Keep the cabin contiguous even when a distant squad boards first.
  if (boarding >= 0 && f.timer >= 18) {
    const [trooper] = f.people.splice(boarding, 1)
    f.people.splice(next, 0, trooper)
    f.aboard++
    f.timer = 0
    f.cues.push('board')
  }
}
