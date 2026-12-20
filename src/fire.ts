import type { Flight } from './game'
import type { Mission } from './missions'

export const lake = 30,
  lakeRadius = 8
export function fireState(m: Mission) {
  return {
    fronts: Array.from({ length: m.fire?.fronts ?? 0 }, (_, i) => ({
      x: m.pickup.x - 11 - 14 * i,
      out: false,
    })),
    fill: 0,
    held: false,
    drop: undefined as { x: number; y: number; vx: number; vy: number } | undefined,
    splash: 0,
    impact: 0,
    hit: false,
  }
}
export function blocked(f: Flight) {
  return !!f.mission.fire?.required && f.fire.fronts.some(p => !p.out)
}
export function flameHeight(f: Flight) {
  return 4 + 3 * (1 - f.ticksLeft / (f.mission.clock?.ticks || 1))
}
export function fightFire(f: Flight, release: boolean, dt: number) {
  const cfg = f.mission.fire
  if (!cfg) return
  const tank = f.fire
  const progress = 1 - f.ticksLeft / f.mission.clock!.ticks
  tank.splash = Math.max(0, tank.splash - dt)
  for (const [i, p] of tank.fronts.entries()) {
    if (p.out) continue
    p.x = f.mission.pickup.x - 11 - i * 14 + 4 * progress
    if (!f.flash && Math.abs(f.x - p.x) < 3 && f.y < flameHeight(f)) {
      f.flash = 1
      f.cues.push('hit')
      if (--f.armor === 0) f.end = 'Caught fire'
    }
  }
  if (!cfg.required) return
  if (
    !tank.drop &&
    tank.fill < 60 &&
    Math.abs(f.x - lake) <= lakeRadius &&
    f.y > 0 &&
    f.y <= 4 &&
    Math.abs(f.vx) < 2 &&
    Math.abs(f.vy) < 2
  ) {
    if (++tank.fill === 60) f.cues.push('filled')
  } else if (tank.fill < 60) tank.fill = 0
  if (release && !tank.held && tank.fill === 60 && f.y > 0) {
    tank.drop = { x: f.x, y: f.y, vx: f.vx, vy: Math.min(0, f.vy) }
    tank.fill = 0
    f.cues.push('release')
  }
  tank.held = release
  const d = tank.drop
  if (!d) return
  d.x += d.vx * dt
  d.vy -= 18 * dt
  d.y += d.vy * dt
  if (d.y > 0) return
  tank.splash = 0.65
  tank.impact = d.x
  tank.drop = undefined
  const hit = tank.fronts.find(p => !p.out && Math.abs(d.x - p.x) <= 4.5)
  tank.hit = !!hit
  if (hit) hit.out = true
  f.cues.push(hit ? 'quenched' : 'splash')
}
export function fireGuide(f: Flight) {
  const tank = f.fire
  if (tank.drop) return 'DROPPING'
  if (tank.splash > 0) return tank.hit ? 'FIRE OUT' : 'MISSED'
  if (!blocked(f)) return
  const full = tank.fill === 60
  const target = full ? tank.fronts.filter(p => !p.out).at(-1)!.x : lake
  const dx = target - f.x
  if (!full && Math.abs(dx) <= lakeRadius)
    return tank.fill
      ? 'FILL ' + Math.round((tank.fill * 100) / 60) + '%'
      : f.y > 4
        ? '↓ BELOW 40 m'
        : 'HOVER TO FILL'
  if (full && Math.abs(dx) < 4) return 'F · DROP WATER'
  return (
    (dx < 0 ? '← ' : '') +
    (full ? 'FIRE' : 'LAKE') +
    (dx > 0 ? ' → ' : ' ') +
    Math.round(Math.abs(dx) * 10) +
    ' m'
  )
}
