import { expect, test } from 'vitest'
import {
  fireLevels,
  caveLevels,
  waterLevels,
  militaryLevels,
  missions,
  missionIds,
  type MissionId,
} from './missions'
import { initial, step, type Flight } from './game'
import { loadout } from './upgrades'
import { blocked, lake } from './fire'
import { allPickedUp } from './rescue'
import { seaLevel } from './tide'
import { surface, terrainHeight } from './section'
import { floorAt, rock } from './cave'
import { banner, guide, summary, timer } from './hud'

type Input = [x: number, y: number, forward: boolean, down: boolean, front: boolean]
type Pilot = (f: Flight, tick: number) => Input

const loadouts = {
  stock: [],
  rescue: ['light', 'seats', 'seat3'],
  combat: ['handling', 'speed', 'armor', 'integrity', 'weapons'],
} as const

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

function hasher() {
  let a = 0x811c9dc5,
    b = 0x01000193
  const bits = new Float64Array(1),
    words = new Uint32Array(bits.buffer)
  function mix(word: number) {
    a = Math.imul(a ^ word, 0x01000193) >>> 0
    b = Math.imul(b ^ word, 0x5bd1e995) >>> 0
  }
  return {
    add(...values: (number | string | boolean)[]) {
      for (const v of values) {
        if (typeof v === 'string') for (let i = 0; i < v.length; i++) mix(v.charCodeAt(i))
        else {
          bits[0] = Number(v)
          mix(words[0])
          mix(words[1])
        }
        mix(0x2c)
      }
    },
    hex: () => a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0'),
  }
}

// Follow the ferry with random detours, shots and bombs.
function wander(seed: number): Pilot {
  const roll = seeded(seed)
  const guide = ferry()
  let until = 0,
    detour = false,
    input: Input = [0, 0, false, false, false]
  return (f, tick) => {
    const planned = guide(f, tick)
    if (tick >= until) {
      detour = roll() < 0.3
      until = tick + (detour ? 5 + Math.floor(roll() * 30) : 30 + Math.floor(roll() * 120))
      const climb = roll()
      input = [
        Math.floor(roll() * 3) - 1,
        climb < 0.45 ? 1 : climb < 0.75 ? 0 : -1,
        roll() < 0.3,
        roll() < 0.08,
        roll() < 0.1,
      ]
    }
    const [x, y, forward, down, front] = detour ? input : planned
    return [
      x,
      y,
      forward || (input[2] && tick % 7 === 0),
      down || (input[3] && tick % 50 === 0),
      front,
    ]
  }
}

// Fly between the pads, holding the middle of the open air between floor and roof.
function ferry(altitude = 12): Pilot {
  let leg: 'out' | 'board' | 'back' | 'unload' = 'out'
  const roofs = new Map<number, number>()
  function roofAt(route: number[][], u: number) {
    const key = route.length * 1000 + u
    let roof = roofs.get(key)
    if (roof === undefined) {
      roof = Infinity
      for (let y = floorAt(route, u) + 0.5; y < 20; y += 0.25)
        if (rock(u, y, route) === 'Cave roof') {
          roof = y
          break
        }
      roofs.set(key, roof)
    }
    return roof
  }
  function clearance(f: Flight, x: number, ahead: number) {
    let floor = -Infinity,
      roof = Infinity
    const from = Math.round(x + Math.min(0, ahead)) - 4.5
    const m = f.mission
    for (let u = from; u <= x + Math.max(0, ahead) + 4.5; u += 0.5) {
      floor = Math.max(floor, terrainHeight(f, u))
      if (m.setting === 'cave') roof = Math.min(roof, roofAt(m.route, u))
    }
    return { floor, roof }
  }
  return f => {
    const cave = f.mission.setting === 'cave'
    if (blocked(f)) {
      const full = f.fire.fill === 60
      const x = full ? f.fire.fronts.filter(p => !p.out).at(-1)!.x : lake
      const dx = x - f.x
      const goal = !full && Math.abs(dx) < 3 ? 2.5 : 11
      const vx = f.y < 9 ? 0 : Math.max(-6, Math.min(6, dx * 0.56))
      const vy = Math.max(-4, Math.min(4, (goal - f.y) * 1.2))
      return [
        f.vx < vx - 0.18 ? 1 : f.vx > vx + 0.18 ? -1 : 0,
        f.vy < vy - 0.12 ? 1 : f.vy > vy + 0.12 ? -1 : 0,
        false,
        full && Math.abs(dx) < 1.5,
        false,
      ]
    }
    const grounded = f.y === surface(f, f.x) && f.vy === 0
    if (leg === 'board' && (f.aboard === f.specs.capacity || allPickedUp(f))) leg = 'back'
    if (leg === 'unload' && !f.aboard) leg = 'out'
    if (
      leg === 'board' &&
      f.mission.military &&
      f.aboard &&
      f.people[f.exited + f.aboard]?.origin !== f.people[f.exited + f.aboard - 1].origin
    )
      leg = 'back'
    const target =
      leg === 'out' || leg === 'board'
        ? f.mission.military
          ? (f.people[f.exited + f.aboard]?.origin ?? 0)
          : f.mission.pickup.x - 1.2
        : 0
    const dx = target - f.x
    const near = Math.abs(dx) < 0.6 && Math.abs(f.vx) < 0.3
    if (grounded && near) {
      if (leg === 'out') leg = 'board'
      if (leg === 'back') leg = 'unload'
      if (leg === 'board' || leg === 'unload') return [0, 0, false, false, false]
    }
    if ((leg === 'board' || leg === 'unload') && !grounded) leg = leg === 'board' ? 'out' : 'back'
    const { floor, roof } = clearance(f, f.x, Math.sign(dx) * 6)
    const ground = terrainHeight(f, target)
    const cruise = cave ? Math.min(13, roof - 3.4, Math.max(floor + 4, 6)) : altitude
    const goal = near ? ground : Math.abs(dx) < 2.5 ? Math.max(ground + 1, f.y) : cruise
    const gap = goal - f.y
    const want = near && gap > -1.2 ? -0.3 : Math.max(-4, Math.min(4, gap * 1.2))
    const y = f.vy < want - 0.12 ? 1 : f.vy > want + 0.12 ? -1 : 0
    const level = Math.abs(gap) < 0.8 || f.y > goal
    const speed = level ? Math.max(-6, Math.min(6, dx * 0.45)) : 0
    const x = f.vx < speed - 0.25 ? 1 : f.vx > speed + 0.25 ? -1 : 0
    return [x, y, false, false, cave && Math.abs(dx) < 4]
  }
}

function replay(mission: MissionId, specs: readonly string[], pilot: Pilot, ticks: number) {
  const f = initial(mission, loadout(specs as Parameters<typeof loadout>[0]), seeded(7))
  const hash = hasher(),
    hud = hasher()
  const title = banner(f)
  let tick = 0
  for (; tick < ticks && !f.end; tick++) {
    step(f, ...pilot(f, tick))
    hash.add(
      f.x,
      f.y,
      f.vx,
      f.vy,
      f.bank,
      f.facing,
      f.heading,
      f.armor,
      f.aboard,
      f.exited,
      f.saved,
      f.end,
      f.ticksLeft,
      f.sealed,
      f.shake,
      f.nextShake,
      f.flash,
      f.lossTimer,
      f.blastWarning,
      f.bursts.length,
      f.cues.join(),
      surface(f, f.x),
      terrainHeight(f, f.x),
      seaLevel(f),
    )
    for (const p of f.people) hash.add(p.x, p.walking, p.safe)
    for (const s of f.shots) hash.add(s.x, s.y)
    for (const r of f.rocks) hash.add(r.y, r.falling, r.warning)
    const clock = timer(f)
    hud.add(clock.hidden, clock.urgent, clock.text, guide(f))
  }
  return {
    sim: { ticks: tick, end: f.end, saved: f.saved, armor: f.armor, hash: hash.hex() },
    hud: { banner: title, summary: f.end && summary(f), hash: hud.hex() },
  }
}

const flown = new Map<MissionId, ReturnType<typeof fly>>()
function fly(mission: MissionId) {
  return Object.entries(loadouts).flatMap(([name, specs]) => [
    { name, pilot: 'ferry', ...replay(mission, specs, ferry(), 12000) },
    ...[23, 59].map(seed => ({
      name,
      pilot: 'wander ' + seed,
      ...replay(mission, specs, wander(seed), 3000),
    })),
  ])
}
function flights(mission: MissionId) {
  if (!flown.has(mission)) flown.set(mission, fly(mission))
  return flown.get(mission)!
}

test.each(missionIds)(
  '%s replays the recorded flights',
  mission => {
    expect(
      flights(mission).map(({ name, pilot, sim }) => ({ name, pilot, ...sim })),
    ).toMatchSnapshot()
  },
  30000,
)

test.each(missionIds)(
  '%s shows the recorded HUD',
  mission => {
    expect(
      flights(mission).map(({ name, pilot, hud }) => ({ name, pilot, ...hud })),
    ).toMatchSnapshot()
  },
  30000,
)

test.each(militaryLevels)(
  '%s can be cleared with a stock helicopter above the jet lane',
  mission => {
    const high = ferry(14)
    const { sim } = replay(
      mission,
      [],
      (f, tick) => {
        const input = high(f, tick)
        input[3] =
          f.tanks.some(
            t => t.alive && f.y > 5 && Math.abs(t.x - f.x - f.vx * Math.sqrt((f.y - 0.8) / 9)) < 1,
          ) ||
          f.saucers.some(
            u =>
              u.alive &&
              f.y > u.y + 2 &&
              Math.abs(u.x - f.x - f.vx * Math.sqrt((f.y + 0.2 - u.y) / 9)) < 0.25,
          )
        return input
      },
      48000,
    )
    expect(sim.end, JSON.stringify(sim)).toBe('Mission complete')
    expect(sim.saved).toBe(missions[mission].passengers)
  },
)

test.each(waterLevels.slice(2))('%s can be flown with an upgraded rescue cabin', id => {
  const { sim } = replay(id, ['seats', 'seat3', 'seat4'], ferry(), 15000)
  expect(sim.saved, JSON.stringify(sim)).toBe(missions[id].passengers)
})

test.each(caveLevels.slice(2, -1))('%s has a navigable round trip', id => {
  const { sim } = replay(id, ['seats', 'seat3'], ferry(), 15000)
  expect(sim.saved, JSON.stringify(sim)).toBe(missions[id].passengers)
})

test.each(fireLevels)('%s permits containment and evacuation before the deadline', id => {
  const { sim } = replay(id, ['seats', 'seat3', 'seat4'], ferry(), 20000)
  expect(sim.saved, JSON.stringify(sim)).toBe(missions[id].passengers)
})
