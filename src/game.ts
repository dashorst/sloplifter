import { fireState, fightFire, blocked } from './fire'
import { runToChopper } from './field'
import { missions, type MissionId } from './missions'
import { quayEdge, shoreline } from './coast'
import { hazards, quake } from './quake'
import { loseCivilian } from './rescue'
import { aircraft, loadout } from './upgrades'
import { advanceTide, baseHeight, surface } from './tide'
import { arsenal, combat } from './combat'
import { collision } from './obstacles'
export function initial(
  id: MissionId = 'rising-tide',
  equipment = loadout(),
  random = Math.random,
) {
  const mission = missions[id]
  const specs = aircraft(equipment, !!mission.military)
  const cave = mission.setting === 'cave'
  const quakes = mission.clock?.kind === 'collapse'
  const pickup = mission.pickup.x
  const people = Array.from({ length: mission.passengers }, (_, i) => {
    const origin = mission.military?.positions[i] ?? pickup + 2 + i * (cave ? 0.55 : 0.68)
    return {
      id: i,
      time: 0,
      escape: 0,
      scatter: 0,
      gathering: false,
      x: mission.military ? origin + 3 * Math.sin(i * 2.4) : origin,
      origin,
      stride: 0,
      walking: false,
      safe: false,
    }
  })
  return {
    boost: { ticks: 0, cooldown: 0, speed: 0, direction: 1, held: false },
    fire: fireState(mission),
    random,
    nextShake: quakes ? Math.round(300 + random() * 240) : 0,
    shake: 0,
    mission,
    specs,
    people,
    rocks: quakes ? hazards() : [],
    sealed: false,
    ticksLeft: mission.clock?.ticks ?? 0,
    ...arsenal(mission.military?.patrols, mission.military?.jets, mission.military?.saucers),
    armor: specs.maxHealth,
    cyclic: 0,
    collective: 0,
    heading: 1,
    facing: 1,
    bank: 0,
    x: 0,
    y: baseHeight(mission),
    vx: 0,
    vy: 0,
    aboard: 0,
    exited: 0,
    saved: 0,
    timer: 0,
    end: '',
  }
}
export type Flight = ReturnType<typeof initial>
export type LandingLimits = Flight['specs']['landing']['drift']
export function landingDamage(speed: number, limits: LandingLimits) {
  return speed > limits.orange ? 3 : speed > limits.safe ? 1 : 0
}
export const dt = 1 / 60
export function step(
  f: Flight,
  x: number,
  y: number,
  forward = false,
  down = false,
  front = false,
  boost = false,
) {
  f.cues.length = 0
  if (f.end) return
  f.lossTimer = Math.max(0, f.lossTimer - dt)
  const { clock } = f.mission
  if (clock?.kind === 'deadline') {
    f.ticksLeft--
    if (!f.ticksLeft) {
      f.end = clock.failure
      f.cues.push('alert')
      return
    }
    if (f.ticksLeft === 600) f.cues.push('alert')
  }
  advance(f, x, y, forward, down, front, boost)
  quake(f, dt)
  if (f.end && f.end !== clock?.failure && f.end !== 'No survivors') {
    f.armor = 0
    if (f.end !== 'Bomb blast') f.cues.push('explosion')
  }
  advanceTide(f)
  if (!f.end && f.saved === f.people.length) f.end = 'Mission complete'
}
function advance(
  f: Flight,
  x: number,
  y: number,
  forward: boolean,
  down: boolean,
  front: boolean,
  pressed: boolean,
) {
  const { response, speed } = f.specs
  if (x) f.heading = x
  const aim = front ? 0 : f.heading
  const turn = 0.04 * response
  f.facing += Math.max(-turn, Math.min(turn, aim - f.facing))
  // The rotor disc takes time to tilt and unload, even after key release.
  const grounded = f.y === surface(f, f.x) && f.vy === 0
  const motor = f.boost
  // Remove last tick's temporary thrust before integrating normal drag.
  f.vx -= motor.speed
  motor.speed = 0
  if (pressed && !motor.held && f.specs.boost && !grounded && !motor.cooldown && !motor.ticks) {
    motor.ticks = 60
    motor.direction = f.heading
    f.cues.push('boost')
  }
  motor.held = pressed
  if (motor.cooldown) motor.cooldown--
  f.cyclic += (x - f.cyclic) * 0.075 * response
  f.collective += (y - f.collective) * 0.09 * response
  const drag = 0.004 + 0.013 * Math.abs(f.cyclic)
  if (grounded && y <= 0) {
    f.vx *= 0.7
    f.cyclic = 0
  } else {
    f.vx += (0.017 * speed * f.cyclic - drag * f.vx) * response
  }
  if (f.mission.wind && f.x > quayEdge + 5 && f.x < f.mission.pickup.x - 10) {
    f.vx += f.mission.wind * Math.sin(f.ticksLeft / 90) * dt
  }
  if (motor.ticks) {
    motor.speed = 7 * motor.direction
    f.vx += motor.speed
    if (!--motor.ticks) motor.cooldown = 600
  }
  const pitch = grounded ? 0 : (-0.04 * f.vx) / speed - 0.15 * f.cyclic
  f.bank += (pitch - f.bank) * 0.05 * response
  f.vy += (6 * f.collective - f.vy) * 0.026 * response
  f.x = Math.max(-11, Math.min(f.mission.reach + 13, f.x + f.vx * dt))
  f.y = Math.min(14, f.y + f.vy * dt)
  if (f.y === 14) f.vy = 0
  fightFire(f, down, dt)
  combat(f, forward && !front, down, dt)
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
  const pad =
    f.mission.military && f.x > quayEdge
      ? 1
      : [0, f.mission.pickup.x].findIndex(p => f.x >= p - 3.6 && f.x <= p + 3.6)
  const ground = surface(f, f.x)
  if (f.y <= ground && pad >= 0) {
    if (!grounded) {
      // Check once at touchdown, before anyone starts walking to the door.
      const nose = f.facing < 0 ? -1 : 1
      const victim = f.people.findIndex((person, i) => {
        const onPad =
          pad === 1 ? !blocked(f) && i >= f.exited + f.aboard : i < f.exited && !person.safe
        const offset = (person.x - f.x) * nose
        // Skid extends 1.475 aft and 1.69 forward. Allow for body width.
        return onPad && offset >= -1.475 - 0.23 && offset <= 1.69 + 0.23
      })
      if (victim >= 0) {
        loseCivilian(f, victim)
        f.cues.push('hit')
      }
      const damage = Math.max(
        landingDamage(-f.vy, f.specs.landing.descent),
        landingDamage(Math.abs(f.vx), f.specs.landing.drift),
      )
      if (!f.end && damage) {
        f.vx = 0
        f.armor = Math.max(0, f.armor - damage)
        if (!f.armor) f.end = 'Hard landing'
        else {
          f.flash = 0.65
          if (victim < 0) f.cues.push('hit')
        }
      }
    }
    if (motor.ticks) motor.cooldown = 600
    motor.ticks = motor.speed = 0
    f.y = ground
    f.vy = 0
    f.collective = 0
  } else if (f.y <= ground && f.mission.rig && f.x > quayEdge)
    f.end = ground === f.mission.pickup.y ? 'Rig deck · skids' : 'Lost at sea'
  else if (f.y <= ground)
    f.end =
      f.mission.setting === 'cave' ||
      f.mission.fire ||
      f.x <= quayEdge ||
      f.x >= shoreline(f.mission.pickup.x)
        ? 'Rocky landing'
        : 'Lost at sea'
  if (!f.end) transfer(f, f.y === ground && Math.abs(f.vx) < 1 ? pad : -1)
}

function transfer(f: Flight, pad: number) {
  const door = f.x - 0.46 * f.facing
  if (pad < 0) f.timer = 0
  else f.timer++
  // Exited passengers still need to walk to safety.
  if (pad === 0 && f.aboard && f.timer >= 24) {
    f.people[f.exited].x = door
    f.exited++
    f.cues.push('exit')
    f.aboard--
    f.timer = 0
  }
  const next = f.exited + f.aboard
  if (f.mission.military) runToChopper(f, pad === 1, door)
  f.people.forEach((person, i) => {
    if (f.mission.military && i >= f.exited) return
    person.walking = false
    if (i >= f.exited && i < next) return
    const approaching = !blocked(f) && pad === 1 && f.aboard < f.specs.capacity && i >= next
    const target =
      i < f.exited ? -7.5 + (i % 6) * 0.78 : approaching ? door + (i - next) * 0.68 : person.origin
    const distance = target - person.x
    const travel = Math.sign(distance) * Math.min(Math.abs(distance), 3.2 * dt)
    person.x += travel
    person.walking = Math.abs(travel) > 0.0001
    person.stride += travel * 6
    if (i < f.exited && !person.safe && Math.abs(distance) <= 3.2 * dt) {
      person.safe = true
      person.walking = false
      f.saved++
      f.cues.push('safe')
    }
    if (approaching && i === next && Math.abs(distance) < 0.06 && f.timer >= 18) {
      f.aboard++
      f.cues.push('board')
      f.timer = 0
    }
  })
}
