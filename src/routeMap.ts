import { lake, lakeRadius } from './fire'
import type { NightBeam } from './nightLight'
import { quayEdge, shoreline, lighthouse } from './coast'
import type { Flight } from './game'
import { terrainHeight } from './tide'
import { cottage } from './obstacles'

// The camera sweeps a continuous interval during each sortie.
export function exploration() {
  let flight: Flight | undefined,
    left = Infinity,
    right = -Infinity
  return (f: Flight, center: number, width: number) => {
    if (flight !== f) {
      flight = f
      left = Infinity
      right = -Infinity
    }
    left = Math.min(left, center - width / 2)
    right = Math.max(right, center + width / 2)
    return { left, right }
  }
}

export function routeMap(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  let markerX = 1,
    markerY = 1
  const { width: w, height: h } = canvas
  new ResizeObserver(([{ contentRect: rect }]) => {
    if (!rect.width || !rect.height) return
    markerX = (w / rect.width) * 0.42
    markerY = (h / rect.height) * 0.42
  }).observe(canvas)
  const explore = exploration()
  const surveyed = document.createElement('canvas')
  surveyed.width = w
  surveyed.height = h
  const marks = surveyed.getContext('2d')!
  let current: Flight | undefined
  let lowest = 0
  return (f: Flight, center: number, width: number, beams?: NightBeam[]) => {
    const { left, right } = explore(f, center, width)
    if (f !== current) {
      current = f
      lowest = 0
      marks.clearRect(0, 0, w, h)
    }
    lowest = Math.min(lowest, f.y)
    const m = f.mission,
      deep = m.setting === 'cave' && !!m.shaft
    const span = m.reach + 30
    const x = (v: number) => ((v + 14) * w) / span
    const y = (v: number) => (deep ? h - ((v + 19) * h) / 38 : h - ((v + 5) * h) / 24)
    ctx.fillStyle = '#091e2b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#193643'
    for (let i = 0; i < w; i += 40) for (let j = 0; j < h; j += 40) ctx.fillRect(i, j, 3, 3)
    ctx.save()
    ctx.beginPath()
    // Discover the lower shelf only after descending far enough to see it.
    const bottom = deep ? Math.min(h, y(lowest - 6)) : h
    const edge = m.dark ?? Infinity
    const lit = Math.min(right, edge)
    ctx.rect(x(left), 0, x(lit) - x(left), bottom)
    ctx.clip()
    ctx.fillStyle = '#15394a'
    ctx.fillRect(0, 0, w, h)
    for (let i = Math.max(0, Math.ceil(x(left))); i < Math.min(w, x(right)); i++) {
      const pos = (i * span) / w - 14
      const level = y(terrainHeight(f, pos))
      const sea =
        !m.fire &&
        !m.military &&
        m.setting !== 'cave' &&
        pos > quayEdge &&
        (m.rig ? pos < m.rig.left || pos > m.rig.right : pos < shoreline(m.pickup.x))
      ctx.fillStyle = sea ? '#216995' : '#407775'
      ctx.fillRect(i, level, 1, h)
      ctx.fillStyle = sea ? '#62ceff' : '#83d6be'
      ctx.fillRect(i, level, 1, 4)
    }
    ctx.fillStyle = '#48757b'
    if (m.setting === 'cave') {
      ctx.beginPath()
      ctx.moveTo(x(15), 0)
      for (const [pos, , roof] of m.route) if (pos >= 15) ctx.lineTo(x(pos), y(roof))
      ctx.lineTo(x(m.route[m.route.length - 1][0]), 0)
      ctx.fill()
    } else if (m.military) {
      ctx.fillStyle = '#459562'
      for (const tree of m.military.trees)
        ctx.fillRect(x(tree.x) - 3, y(tree.height), 6, y(0) - y(tree.height))
      ctx.fillStyle = '#ffe995'
      for (const p of f.people.slice(f.exited + f.aboard)) ctx.fillRect(x(p.x) - 3, y(1) - 4, 6, 9)
      ctx.fillStyle = '#ff594b'
      for (const t of f.tanks) if (t.alive) ctx.fillRect(x(t.x) - 7, y(1.5), 14, 9)
    } else {
      if (m.lighthouse) ctx.fillRect(x(lighthouse) - 5, y(10), 10, 70)
      if (m.rig) {
        const top = y(m.pickup.y + 4)
        ctx.fillRect(x(m.rig.derrick - 1.9), top, x(1.9) - x(-1.9), y(m.pickup.y) - top)
      } else ctx.fillRect(x(m.pickup.x + cottage) - 9, y(3), 18, 30)
    }
    if (m.fire) {
      ctx.fillStyle = '#459562'
      for (const tree of m.fire.trees)
        ctx.fillRect(x(tree.x) - 3, y(tree.height), 6, y(0) - y(tree.height))
      ctx.fillStyle = '#56d8ff'
      ctx.fillRect(x(lake - lakeRadius), y(0), x(lakeRadius) - x(-lakeRadius), 12)
      ctx.fillStyle = '#ff643c'
      for (const front of f.fire.fronts)
        if (!front.out) ctx.fillRect(x(front.x) - 6, y(4), 12, y(0) - y(4))
    }
    ctx.fillStyle = '#ffdc70'
    for (const pad of m.military ? [0] : [0, m.pickup.x])
      ctx.fillRect(x(pad - 3.6), y(terrainHeight(f, pad)) - 5, x(3.6) - x(-3.6), 6)
    ctx.restore()
    if (beams) {
      for (const beam of beams) {
        // Remember only surfaces actually struck by the lamp, never the hidden tunnel profile.
        const { angle, spread, range, distances } = beam
        for (let i = 1; i < distances.length - 1; i++) {
          const d = distances[i]
          if (d >= range - 0.05) continue
          const a = angle + spread * ((2 * i) / (distances.length - 1) - 1)
          const px = beam.x + d * Math.cos(a),
            py = beam.y + d * Math.sin(a)
          if (px < edge) continue
          marks.fillStyle = Math.abs(py - m.pickup.y) < 0.01 ? '#ffdc70' : '#83d6be'
          marks.fillRect(x(px) - 1.5, y(py) - 1.5, 3, 3)
        }
      }
      ctx.drawImage(surveyed, 0, 0)
    }
    ctx.translate(x(f.x), y(f.y + 1))
    ctx.scale(f.heading * markerX, markerY)
    ctx.beginPath()
    ctx.moveTo(16, 0)
    ctx.lineTo(-11, -11)
    ctx.lineTo(-6, 0)
    ctx.lineTo(-11, 11)
    ctx.closePath()
    ctx.strokeStyle = '#071d28'
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.fillStyle = '#ffcf48'
    ctx.fill()
    ctx.resetTransform()
  }
}
