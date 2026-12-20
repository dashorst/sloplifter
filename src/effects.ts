import * as T from 'three'
import { interceptor, tank, woodland, saucer } from './models'
import { missions } from './missions'
import type { Flight } from './game'
import { terrainHeight } from './section'
import { darkness } from './nightLight'

export function battlefield(world: T.Scene) {
  const group = new T.Group()
  world.add(group)
  const forests = Object.values(missions).map(m => m.military ?? m.fire)
  const levels = Object.values(missions).map(m => m.military)
  const tankCount = Math.max(
    ...levels.map(m => (m ? m.patrols.length + new Set(m.positions).size : 0)),
  )
  const jetCount = Math.max(...levels.map(m => m?.jets ?? 0))
  const alienCount = Math.max(...levels.map(m => m?.saucers?.length ?? 0))
  const jets = Array.from({ length: jetCount }, () => {
    const jet = interceptor()
    const lane = new T.Group()
    const dash = new T.BoxGeometry(0.52, 0.05, 0.05)
    const warning = new T.MeshBasicMaterial({ color: 0xff4326 })
    for (let i = 0; i < 60; i++) {
      const m = new T.Mesh(dash, warning)
      m.position.x = i + 2.5
      lane.add(m)
    }
    group.add(jet, lane)
    return { jet, lane }
  })
  const aliens = Array.from({ length: alienCount }, () => saucer())
  for (const u of aliens) group.add(u.body)
  const patrols = Array.from({ length: tankCount }, () => tank())
  for (const t of patrols) group.add(t.body)
  const { land, trees } = woodland(
    Math.max(...Object.values(missions).map(m => m.reach)),
    Math.max(...forests.map(m => m?.trees.length ?? 0)),
  )
  group.add(land)
  const ball = new T.SphereGeometry(1, 8, 6)
  const sparks = Array.from({ length: 60 }, () => {
    const mesh = new T.Mesh(ball, new T.MeshBasicMaterial())
    group.add(mesh)
    return mesh
  })
  return (f: Flight, visible: boolean) => {
    group.visible = visible
    if (!visible) return
    aliens.forEach(({ body, aim }, i) => {
      const u = f.saucers[i]
      body.visible = !!u?.alive
      if (!body.visible) return
      body.position.set(u.x, u.y, 0)
      aim.visible = u.charge > 0
      aim.rotation.z = u.angle
    })
    jets.forEach(({ jet, lane }, i) => {
      const j = f.jets[i]
      jet.visible = !!j?.active
      lane.visible = jet.visible && j.x < f.x
      if (!jet.visible) return
      jet.position.set(j.x, j.y, 0)
      lane.position.set(j.x, j.y, -1)
    })
    const field = f.mission.military ?? f.mission.fire
    land.visible = !!field
    if (field)
      trees.forEach((tree, i) => {
        const pine = field.trees[i]
        tree.visible = !!pine
        if (!pine) return
        tree.position.x = pine.x
        tree.scale.y = pine.height
      })
    for (const patrol of patrols) patrol.body.visible = false
    f.tanks.forEach((t, i) => {
      const { body, gun, aim } = patrols[i]
      body.visible = t.alive
      body.position.x = t.x
      gun.rotation.z = t.angle
      aim.visible = t.charge >= 0.7
    })
    let count = 0
    function spark(x: number, y: number, r: number, color: number) {
      const mesh = sparks[count++]
      if (!mesh) return
      mesh.visible = true
      mesh.position.set(x, y, 1.3)
      mesh.scale.setScalar(r)
      mesh.material.color.setHex(color)
    }
    for (const s of f.shots) {
      if (s.plasma) {
        spark(s.x, s.y, 0.26, 0xf5caff)
        spark(s.x - s.vx * 0.024, s.y - s.vy * 0.024, 0.18, 0xc340ff)
        continue
      }
      if (s.bomb) {
        const speed = Math.hypot(s.vx, s.vy) || 1
        spark(s.x, s.y, 0.24, 0x151c29)
        spark(s.x - (0.23 * s.vx) / speed, s.y - (0.23 * s.vy) / speed, 0.14, 0xffbc39)
        continue
      }
      spark(s.x, s.y, s.enemy ? 0.23 : 0.14, s.enemy ? 0xff3521 : 0xfff783)
      spark(s.x - s.vx * 0.012, s.y - s.vy * 0.012, 0.09, 0xff8722)
    }
    for (const b of f.bursts) {
      const radius = 2 - 3 * b.life
      for (let i = 0; i < 10; i++)
        spark(
          b.x + radius * Math.cos(i * 2.4),
          b.y + radius * Math.sin(i * 2.4),
          b.life,
          i % 2 ? 0xffcf39 : 0xff4521,
        )
    }
    for (; count < sparks.length; count++) sparks[count].visible = false
  }
}

// Keep puffs in world space so the wake trails behind a moving helicopter.
export function damageSmoke(world: T.Scene) {
  const shape = new T.IcosahedronGeometry(1, 0)
  const pool = Array.from({ length: 16 }, () => {
    const mesh = new T.Mesh(
      shape,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
      }),
    )
    mesh.visible = false
    world.add(mesh)
    return { mesh, age: 1 }
  })
  let delay = 0,
    index = 0
  return (f: Flight, elapsed: number) => {
    if (!f.armor || f.armor === f.specs.maxHealth) {
      if (delay === 0) return
      for (const p of pool) p.mesh.visible = false
      delay = 0
      return
    }
    if (!elapsed) return
    const critical = f.armor <= 1
    delay -= elapsed
    if (delay <= 0) {
      const p = pool[index++ % pool.length]
      p.age = 0
      p.mesh.visible = true
      p.mesh.position.set(f.x - 1.15 * f.facing, f.y + 2, -1)
      p.mesh.material.color.setHex(critical ? 0x171820 : 0x555966)
      delay = critical ? 0.07 : 0.15
    }
    for (const p of pool) {
      if (!p.mesh.visible) continue
      p.age += elapsed
      p.mesh.visible = p.age < 1
      p.mesh.position.y += elapsed * 2.7
      p.mesh.position.x -= elapsed * 0.85
      p.mesh.scale.setScalar(0.16 + p.age * (critical ? 0.86 : 0.55))
      p.mesh.material.opacity = (critical ? 0.85 : 0.64) * Math.max(0, 1 - p.age)
    }
  }
}

// Continuous foreground water across the entire flight path.
export function surf(world: T.Scene) {
  const water = new T.Group()
  world.add(water)
  const strips = 640
  const positions = new Float32Array((strips + 1) * 6)
  const geometry = new T.BufferGeometry()
  const vertices = new T.BufferAttribute(positions, 3)
  geometry.setAttribute('position', vertices)
  const indices: number[] = []
  for (let i = 0; i < strips; i++) {
    const n = 2 * i
    indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
  }
  geometry.setIndex(indices)
  const colors = new T.BufferAttribute(new Float32Array((strips + 1) * 8), 4)
  for (let i = 0; i <= strips; i++) {
    const alpha = Math.min(1, i / 15, (strips - i) / 15)
    colors.setXYZW(i * 2, 1, 1, 1, 0.48)
    colors.setXYZW(i * 2 + 1, 1, 1, 1, alpha)
  }
  geometry.setAttribute('color', colors)
  const sheet = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0x137ba2,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  const crest = new T.BufferGeometry()
  const foam = new T.BufferAttribute(new Float32Array((strips + 1) * 3), 3)
  crest.setAttribute('position', foam)

  const line = new T.Line(crest, new T.LineBasicMaterial({ color: 0xd9fffa }))
  sheet.frustumCulled = line.frustumCulled = false
  water.add(sheet, line)
  return (visible: boolean, level: number, time: number) => {
    water.visible = visible
    if (!visible) return
    for (let i = 0; i <= strips; i++) {
      const x = i / strips
      const px = -100 + x * 256
      const y = level + 0.055 * Math.sin(px * 2.4 + time * 3) + 0.04 * Math.sin(px - time * 4)
      vertices.setXYZ(i * 2, px, -7, 2.1)
      vertices.setXYZ(i * 2 + 1, px, y, 2.1)
      foam.setXYZ(i, px, y, 2.12)
    }
    vertices.needsUpdate = foam.needsUpdate = true
  }
}

export function searchlight(world: T.Scene) {
  const cone = new T.Shape()
  cone.moveTo(0, 0)
  cone.lineTo(13, -6)
  cone.lineTo(13, 1)
  cone.closePath()
  const geometry = new T.ShapeGeometry(cone)
  const colors = new T.BufferAttribute(new Float32Array(12), 4)
  for (let i = 0; i < 3; i++)
    colors.setXYZW(i, 1, 0.95, 0.6, geometry.attributes.position.getX(i) === 0 ? 0.52 : 0.04)
  geometry.setAttribute('color', colors)
  const beam = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  const lamp = new T.Mesh(new T.SphereGeometry(0.14), new T.MeshBasicMaterial({ color: 0xfff9bb }))
  world.add(beam, lamp)
  return (f: Flight) => {
    lamp.visible = f.armor > 0
    const ahead = f.x + 1.5 * f.facing
    // Where the darkness mask takes over it draws the beam itself.
    beam.material.opacity = 1 - darkness(f.mission, ahead)
    beam.visible =
      beam.material.opacity > 0 && lamp.visible && (f.mission.setting === 'cave' || f.specs.light)
    lamp.position.set(ahead, f.y + 0.7, f.mission.dark === undefined ? 1.4 : 8.4)
    if (!beam.visible) return
    beam.position.copy(lamp.position)
    const angle = Math.atan2(-0.95 + 0.56 * Math.abs(f.facing), f.facing) + f.bank
    let distance = f.specs.lightRange
    // Stop the beam at the first floor or landing surface along its axis.
    for (let d = 0.15; d < distance; d += 0.15) {
      const x = lamp.position.x + d * Math.cos(angle)
      if (lamp.position.y + d * Math.sin(angle) <= terrainHeight(f, x)) {
        distance = d
        break
      }
    }
    beam.scale.setScalar(distance / 13)
    beam.rotation.z = angle + 0.19
  }
}
