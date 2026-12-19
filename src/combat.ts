import { loseCivilian } from './rescue'
import { surface } from './tide'
import { rock } from './cave'
import type { Flight } from './game'

export type RescueCue = 'board' | 'exit' | 'safe'
export type Cue =
  RescueCue | 'rumble' | 'release' | 'alert' | 'gun' | 'cannon' | 'hit' | 'explosion'
type Shot = { x: number; y: number; vx: number; vy: number; enemy: boolean; bomb?: boolean }
type Burst = { x: number; y: number; life: number }

export function arsenal(centers: number[] = []) {
  return {
    lossTimer: 0,
    jet: { enabled: false, x: -6, y: 0, active: false, destroyed: false, fired: false, delay: 0 },
    tanks: centers.map(center => ({
      center,
      x: center,
      speed: 1.35,
      alive: true,
      angle: Math.PI / 2,
      charge: 0,
    })),
    cues: [] as Cue[],
    shots: [] as Shot[],
    bursts: [] as Burst[],
    blastWarning: 0,
    bombDelay: 0,
    cooldown: 0,
    armor: 3,
    flash: 0,
  }
}

// A return-leg attack locks its altitude at entry. Staying clear of
// the marked lane avoids both the burst and the aircraft.
function attackRun(f: Flight, dt: number) {
  const j = f.jet
  if (!j.enabled || f.mission.setting === 'cave' || j.destroyed) return
  if (!j.active) {
    j.delay = Math.max(0, j.delay - dt)
    if (j.delay || !f.aboard || f.x < 12 || f.x > 42) return
    j.active = true
    j.fired = false
    j.x = -6
    j.y = Math.max(4, Math.min(13, f.y + 1))
    f.cues.push('alert')
  }
  j.x += dt * 13
  if (!j.fired && f.x - j.x <= 22) {
    j.fired = true
    f.cues.push('cannon')
    f.shots.push({ x: j.x + 2, y: j.y, vx: 21, vy: 0, enemy: true })
  }
  if (j.x > 55) {
    j.active = false
    j.delay = 4
  }
}

export function combat(f: Flight, forward: boolean, down: boolean, dt: number) {
  const { shots, bursts, tanks, jet } = f
  attackRun(f, dt)
  f.blastWarning = Math.max(0, f.blastWarning - dt)
  f.flash = Math.max(0, f.flash - dt)
  f.bursts = bursts.filter(b => {
    b.life -= dt
    return b.life > 0
  })
  f.cooldown = Math.max(0, f.cooldown - dt)
  if (forward && !f.cooldown) {
    const c = Math.cos(f.bank),
      s = Math.sin(f.bank)
    const dx = c * f.heading,
      dy = s * f.heading
    shots.push({
      x: f.x - s + 1.6 * dx,
      y: f.y + c + 1.6 * dy,
      vx: 32 * dx,
      vy: 32 * dy,
      enemy: false,
    })
    f.cues.push('gun')
    f.cooldown = 0.14 * f.specs.cooldownScale
  }
  f.bombDelay = Math.max(0, f.bombDelay - dt)
  if (down && !f.bombDelay && f.y > surface(f, f.x)) {
    shots.push({ x: f.x, y: f.y + 0.2, vx: f.vx, vy: f.vy, enemy: false, bomb: true })
    f.cues.push('release')
    f.bombDelay = 0.8 * f.specs.cooldownScale
  }
  for (const tank of tanks) {
    if (!tank.alive) continue
    if (tank.charge < 0.7) {
      tank.x += tank.speed * dt
      if (Math.abs(tank.x - tank.center) > 2.6) tank.speed *= -1
      tank.angle = Math.atan2(f.y + 0.2, f.x - tank.x)
    }
    if (Math.abs(f.x - tank.x) > 10) {
      tank.charge = 0
      continue
    }
    tank.charge += dt
    if (tank.charge >= 1.55) {
      f.cues.push('cannon')
      shots.push({
        x: tank.x,
        y: 0.8,
        vx: 12 * Math.cos(tank.angle),
        vy: 12 * Math.sin(tank.angle),
        enemy: true,
      })
      tank.charge = 0
    }
  }
  f.shots = shots.filter(s => {
    const oldX = s.x,
      oldY = s.y
    if (s.bomb) return flyBomb(f, s, dt)
    s.x += s.vx * dt
    s.y += s.vy * dt
    if (f.mission.setting === 'cave' && rock(s.x, s.y, f.mission.route)) return false
    if (s.enemy) {
      if (Math.hypot(s.x - f.x, s.y - f.y - 1) < 1.15) {
        if (!f.flash) {
          f.flash = 0.65
          if (--f.armor === 0) f.end = 'Shot down'
          else f.cues.push('hit')
          f.bursts.push({ x: s.x, y: s.y, life: 0.35 })
        }
        return false
      }
    } else {
      // Check the whole tick so a fast round cannot skip a narrow target.
      if (
        Math.min(oldY, s.y) <= f.mission.pickup.y + 1.25 &&
        Math.max(oldY, s.y) >= f.mission.pickup.y
      ) {
        const victim = f.people.findIndex(
          ({ x }, i) =>
            i >= f.aboard + f.exited &&
            Math.min(oldX, s.x) <= x + 0.23 &&
            Math.max(oldX, s.x) >= x - 0.23,
        )
        if (victim >= 0) {
          loseCivilian(f, victim)
          f.cues.push('hit')
          return false
        }
      }
      if (jet.active && Math.abs(jet.x - s.x) < 2.1 && Math.abs(jet.y - s.y) < 0.65) {
        jet.active = false
        jet.destroyed = true
        f.cues.push('explosion')
        f.bursts.push({ x: jet.x, y: jet.y, life: 0.55 })
        return false
      }
      const hit = tanks.find(t => t.alive && Math.abs(t.x - s.x) < 1.45 && s.y <= 1.55)
      if (hit) {
        f.cues.push('explosion')
        hit.alive = false
        f.bursts.push({ x: hit.x, y: 0.8, life: 0.55 })
        return false
      }
    }
    return s.y >= surface(f, s.x) && s.y < 18 && s.x > -6 && s.x < f.mission.pickup.x + 6
  })
  if (jet.active && Math.abs(jet.x - f.x) < 2.8 && Math.abs(jet.y - f.y - 1) < 1.4) {
    f.end = 'Midair collision'
  }
}

const gravity = 18,
  blastRadius = 2.4

function flyBomb(f: Flight, b: Shot, dt: number) {
  // Integrate constant acceleration without coupling to later flight inputs.
  b.x += b.vx * dt
  b.y += b.vy * dt - 0.5 * gravity * dt * dt
  b.vy -= gravity * dt
  const ground = surface(f, b.x)
  const x = b.x,
    y = Math.max(ground, b.y)
  const jet = f.jet
  const contact = f.tanks.some(t => t.alive && Math.abs(t.x - x) < 1.45 && y <= 1.55)
  const airHit = jet.active && Math.abs(jet.x - x) < 2.1 && Math.abs(jet.y - y) < 0.65
  const m = f.mission
  if (y > ground && !contact && !airHit && !(m.setting === 'cave' && rock(x, y, m.route)))
    return true

  repelHelicopter(f, x, y)
  const near = (px: number, py: number) => Math.hypot(x - px, y - py) <= blastRadius
  for (const t of f.tanks) if (near(t.x, 0.8)) t.alive = false
  if (jet.active && near(jet.x, jet.y)) {
    jet.active = false
    jet.destroyed = true
  }
  const victim = f.people.findIndex(
    (person, i) => i >= f.exited + f.aboard && near(person.x, f.mission.pickup.y + 0.6),
  )
  if (victim >= 0) loseCivilian(f, victim)
  f.bursts.push({ x, y, life: 0.55 })
  f.cues.push('explosion')
  return false
}

// Measure from the lower fuselage. The outer pressure wave affects flight
// without spending armor or granting temporary protection from enemy fire.
function repelHelicopter(f: Flight, x: number, y: number) {
  const dx = f.x - x,
    dy = f.y + 0.6 - y
  const distance = Math.hypot(dx, dy)
  if (distance >= blastRadius) return
  const impulse = 10 * (1 - distance / blastRadius)
  f.vx += distance ? (impulse * dx) / distance : 0
  f.vy += distance ? (impulse * dy) / distance : impulse
  f.blastWarning = 0.65
  if (distance <= 1.65 && !f.flash) {
    f.flash = 0.65
    if (--f.armor === 0) f.end = 'Bomb blast'
    else f.cues.push('hit')
  }
}
