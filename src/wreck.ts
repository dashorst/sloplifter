import * as T from 'three'
import { passage } from './cave'
import type { Flight } from './game'
import type { helicopter } from './models'
import { surface } from './tide'

function floor(f: Flight, x: number) {
  if (!f.cave) return surface(f, x)
  for (let i = 1; i < passage.length; i++) {
    const [a, y] = passage[i - 1],
      [b, h] = passage[i]
    if (x >= a && x <= b) return Math.max(0, y + ((h - y) * (x - a)) / (b - a))
  }
  return 0
}

export function wreckage(world: T.Scene, heli: ReturnType<typeof helicopter>) {
  const root = new T.Group()
  world.add(root)
  function section(x: number, y: number, kick: number, lift: number, spin: number, radius: number) {
    const group = new T.Group()
    root.add(group)
    return { group, pivot: new T.Vector3(x, y, 0), kick, lift, spin, radius }
  }
  const cabin = section(0, 1.2, 0.7, 2, -1, 0.95)
  const tail = section(-3, 1.7, -3, 5, 4, 0.65)
  const skids = section(0, 0.2, 3, 3, 6, 0.22)
  const blades = section(0, 2.59, 2, 7, -4, 0.3)
  const parts = [cabin, tail, skids, blades]
  // Share geometry with the live aircraft, but keep independent scorched paint and pivots.
  for (const mesh of heli.body.children) {
    if (!(mesh instanceof T.Mesh)) continue
    const part =
      mesh === heli.rotor
        ? blades
        : mesh.position.x < -2
          ? tail
          : mesh.position.y < 0.4
            ? skids
            : cabin
    const copy = mesh.clone()
    copy.material = mesh.material.clone()
    copy.material.color.multiplyScalar(0.45)
    copy.position.sub(part.pivot)
    part.group.add(copy)
  }
  const geo = new T.IcosahedronGeometry(1, 0)
  const burst = Array.from({ length: 36 }, (_, i) => {
    const smoke = i < 10
    const mesh = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color: smoke ? 0x393e49 : i % 2 ? 0xffab22 : 0xffec94,
        transparent: true,
        depthWrite: false,
      }),
    )
    root.add(mesh)
    const angle = i * 2.4,
      speed = smoke ? 2 : 6 + (i % 7)
    return {
      mesh,
      smoke,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed + 4,
      life: smoke ? 1.8 : 0.35 + (i % 8) * 0.065,
    }
  })
  let time = 0
  const axis = new T.Vector3(0, 0, 1)
  return (f: Flight, elapsed: number) => {
    root.visible = f.armor === 0
    if (!root.visible) {
      time = 0
      return false
    }
    time = Math.min(1.8, time + elapsed)
    const t = time,
      dir = Math.sign(f.heading)
    for (const { group, pivot, kick, lift, spin, radius } of parts) {
      const p = group.position
        .copy(pivot)
        .applyQuaternion(heli.body.quaternion)
        .add(heli.body.position)
      p.x += (f.vx * 0.6 + kick * dir) * t
      const bottom = floor(f, p.x) + radius
      const v = lift + f.vy * 0.4
      const impact = (v + Math.sqrt(v * v + 48 * Math.max(0, p.y - bottom))) / 24
      const age = Math.max(0, t - impact)
      p.y = age ? bottom + Math.max(0, age * (3 - 12 * age)) : p.y + v * t - 12 * t * t
      if (f.end === 'Lost at sea') p.y -= age * 3
      group.quaternion.copy(heli.body.quaternion)
      group.rotateOnWorldAxis(axis, spin * dir * (t - age))
      if (group === blades.group) group.rotateY(heli.rotor.rotation.y + 12 * (t - age))
    }
    for (const { mesh, smoke, dx, dy, life } of burst) {
      const u = t / life
      mesh.visible = u < 1
      mesh.position.set(f.x + dx * t, f.y + 1 + dy * t - (smoke ? 0 : 10 * t * t), 1.3)
      mesh.scale.setScalar(smoke ? 0.35 + u : 1.2 * Math.exp(-14 * t) + 0.09)
      mesh.material.opacity = (1 - u) * (smoke ? 0.7 : 1)
    }
    return t === 1.8
  }
}
