import * as T from 'three'
import { flameHeight, lake, lakeRadius } from './fire'
import type { Flight } from './game'

export function wildfireScene(world: T.Scene) {
  const scene = new T.Group()
  world.add(scene)
  const box = new T.BoxGeometry(),
    cone = new T.ConeGeometry(0.5, 1, 6),
    ball = new T.IcosahedronGeometry(0.5, 1)
  function part(geometry: T.BufferGeometry, color: number, opacity = 1) {
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        color,
        opacity,
        transparent: opacity < 1,
        depthWrite: opacity === 1,
      }),
    )
    scene.add(mesh)
    return mesh
  }
  const water = part(box, 0x217ea4)
  water.position.set(lake, -1, 1.9)
  water.scale.set(2 * lakeRadius, 2, 0.2)
  const edge = part(box, 0x81edff)
  edge.position.set(lake, 0, 2)
  edge.scale.set(2 * lakeRadius, 0.14, 0.2)
  const waves = Array.from({ length: 14 }, (_, i) => {
    const wave = part(box, 0x58c5db)
    wave.scale.set(0.65 + (i % 3) * 0.24, 0.065, 0.1)
    return wave
  })
  const fires = Array.from({ length: 3 }, () => ({
    flames: Array.from({ length: 16 }, (_, i) => part(cone, [0xff4320, 0xff8821, 0xffd64b][i % 3])),
    smoke: Array.from({ length: 11 }, () => part(ball, 0x433f4a, 0.44)),
  }))
  const drops = Array.from({ length: 30 }, (_, i) => part(ball, i % 2 ? 0x66ceff : 0xc2f8ff))
  return (f: Flight, time: number) => {
    scene.visible = !!f.mission.fire
    if (!scene.visible) return
    waves.forEach((wave, i) => {
      wave.position.set(
        lake - 7 + i * 1.07 + 0.38 * Math.sin(time * 2 + i),
        -0.18 - ((i * 7) % 11) * 0.15,
        2.1,
      )
    })
    const height = flameHeight(f)
    fires.forEach(({ flames, smoke }, index) => {
      const front = f.fire.fronts[index]
      const lit = !!front && !front.out
      flames.forEach((mesh, i) => {
        mesh.visible = lit
        if (!lit) return
        const x = (((i * 7) % 16) - 7.5) * 0.33
        const h =
          height * (0.92 + Math.sin(time * 11 + i * 7) * 0.15 - Math.abs(x) * 0.16 - (i % 3) * 0.15)
        mesh.scale.set(1.3, h, 1)
        mesh.position.set(front.x + x, h / 2, 1.25 + (i % 3) * 0.32)
        mesh.rotation.z = -0.12 + 0.12 * Math.sin(time * 8 + i * 3)
      })
      smoke.forEach((mesh, i) => {
        mesh.visible = lit
        if (!lit) return
        const t = (time * 0.3 + i / 11) % 1
        mesh.scale.setScalar(1.8 + 3 * t)
        mesh.position.set(front.x + Math.sin(i * 7) + t * 4, height * 0.6 + t * 10, -1)
        mesh.material.opacity = 0.56 * (1 - t)
      })
    })
    const { drop, splash, impact, fill } = f.fire
    drops.forEach((mesh, i) => {
      const filling = fill > 0 && fill < 60
      mesh.visible = !!drop || splash > 0 || filling
      if (!mesh.visible) return
      const u = i / 29
      mesh.scale.setScalar(filling ? 0.12 : 0.38)
      if (drop) mesh.position.set(drop.x + Math.sin(i * 4) * (0.4 + u), drop.y + u * 1.6, 2.5)
      else if (splash) {
        const t = 1 - splash / 0.65
        mesh.position.set(
          impact + (u - 0.5) * 10 * t,
          Math.sin(t * Math.PI) * (1 + (i % 4) * 0.45),
          2.5,
        )
      } else mesh.position.set(f.x + 0.12 * Math.sin(i + time * 11), u * f.y, 1)
    })
  }
}
