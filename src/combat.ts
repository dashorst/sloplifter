import type { Flight } from './game'

export type Cue = 'gun' | 'cannon' | 'hit' | 'explosion'
type Shot = { x: number; y: number; vx: number; vy: number; enemy: boolean }
type Burst = { x: number; y: number; life: number }

export function arsenal() {
  return {
    tanks: [16, 32].map(center => ({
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
    cooldown: 0,
    armor: 3,
    flash: 0,
  }
}

export function combat(f: Flight, forward: boolean, down: boolean, dt: number) {
  const { shots, bursts, tanks } = f
  f.flash = Math.max(0, f.flash - dt)
  f.bursts = bursts.filter(b => {
    b.life -= dt
    return b.life > 0
  })
  f.cooldown = Math.max(0, f.cooldown - dt)
  if ((forward || down) && !f.cooldown) {
    const vertical = down
    shots.push({
      x: f.x + (vertical ? 0 : 1.6 * f.heading),
      y: f.y + (vertical ? 0.3 : 1),
      vx: vertical ? 0 : 32 * f.heading,
      vy: vertical ? -32 : 0,
      enemy: false,
    })
    f.cues.push('gun')
    f.cooldown = 0.14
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
    s.x += s.vx * dt
    s.y += s.vy * dt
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
      const hit = tanks.find(t => t.alive && Math.abs(t.x - s.x) < 1.45 && s.y <= 1.55)
      if (hit) {
        f.cues.push('explosion')
        hit.alive = false
        f.bursts.push({ x: hit.x, y: 0.8, life: 0.55 })
        return false
      }
    }
    return s.y >= 0 && s.y < 18 && s.x > -6 && s.x < 54
  })
}
