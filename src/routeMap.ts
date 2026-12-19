import { quayEdge, shoreline, lighthouse } from './coast'
import type { Flight } from './game'
import { passage } from './cave'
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
  return (f: Flight, center: number, width: number) => {
    const { left, right } = explore(f, center, width)
    const x = (v: number) => ((v + 14) * w) / (f.pickup + 30)
    const y = (v: number) => h - ((v + 5) * h) / 24
    ctx.fillStyle = '#091e2b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#193643'
    for (let i = 0; i < w; i += 40) for (let j = 0; j < h; j += 40) ctx.fillRect(i, j, 3, 3)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x(left), 0, x(right) - x(left), h)
    ctx.clip()
    ctx.fillStyle = '#15394a'
    ctx.fillRect(0, 0, w, h)
    for (let i = Math.max(0, Math.ceil(x(left))); i < Math.min(w, x(right)); i++) {
      const pos = (i * (f.pickup + 30)) / w - 14
      const level = y(terrainHeight(f, pos))
      const sea = !f.cave && pos > quayEdge && pos < shoreline(f.pickup)
      ctx.fillStyle = sea ? '#216995' : '#407775'
      ctx.fillRect(i, level, 1, h)
      ctx.fillStyle = sea ? '#62ceff' : '#83d6be'
      ctx.fillRect(i, level, 1, 4)
    }
    ctx.fillStyle = '#48757b'
    if (f.cave) {
      ctx.beginPath()
      ctx.moveTo(x(15), 0)
      for (const [pos, , roof] of passage) if (pos >= 15) ctx.lineTo(x(pos), y(roof))
      ctx.lineTo(x(107), 0)
      ctx.fill()
    } else {
      if (!f.daisy) ctx.fillRect(x(lighthouse) - 5, y(10), 10, 70)
      ctx.fillRect(x(f.pickup + cottage) - 9, y(3), 18, 30)
    }
    ctx.fillStyle = '#ffdc70'
    for (const pad of [0, f.pickup])
      ctx.fillRect(x(pad - 3.6), y(terrainHeight(f, pad)) - 5, x(3.6) - x(-3.6), 6)
    ctx.restore()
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
