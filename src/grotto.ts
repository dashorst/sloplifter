import type { Flight } from './game'
import { entrance, hazards } from './quake'
import * as T from 'three'
import { passage, ridge } from './cave'

export function grotto() {
  const group = new T.Group()
  function slab(points: number[][], color: number, z: number) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({ color }))
    mesh.position.z = z
    group.add(mesh)
  }
  // The dark recess starts behind the lip of the mountain.
  slab(
    [
      [14, 2],
      [15, 8.5],
      [18, 12.5],
      [22, 14],
      [26, 14],
      [30, 24],
      [110, 24],
      [110, -8],
      [14, -8],
    ],
    0x183e53,
    -8,
  )
  for (let i = 0; i < 57; i++) {
    const x = 17 + i * 1.6
    const height = 3 + Math.sin(i * 3) * 2
    slab(
      [
        [x, -4],
        [x + 1, height],
        [x + 4, height + 2],
        [x + 6, -4],
      ],
      0x205065,
      -7,
    )
    if (x > 26)
      slab(
        [
          [x, 22],
          [x + 1, 12 + height],
          [x + 2, 9 + height],
          [x + 4, 22],
        ],
        0x133348,
        -7,
      )
  }
  slab(
    [
      [-100, -9],
      [-100, 0],
      [5, 0],
      [5, -9],
    ],
    0x172b3d,
    -3,
  )
  // Inclined outer face with snow shelves above the entrance.

  for (const edge of [1, 2]) {
    const sign = edge === 1 ? -1 : 1
    const line = passage.filter(p => edge === 1 || p[0] >= 15).map(p => [p[0], p[edge]])
    if (edge === 1) slab([...line, [107, -9], [5, -9]], 0x0b1a2e, -2)
    else slab([...line, [107, 26], ...ridge.slice(1).reverse()], 0x14283c, -2)
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1],
        [u, v] = line[i]
      const tip = [(x + u) / 2, (y + v) / 2 + sign * (3 + (i % 3))]
      if (edge === 2 && x < 22) continue
      slab([[x, y], [u, v], tip], i % 2 ? 0x30526a : 0x274159, -1.7)
      slab([[x, y], tip, [x, y + sign * 5]], 0x192f48, -1.6)
      slab(
        [
          [x, y],
          [u, v],
          [u, v + sign * 0.1],
          [x, y + sign * 0.1],
        ],
        0x74e2db,
        -1.4,
      )
      if (i % 2 === 0) {
        const glow = new T.Mesh(
          new T.OctahedronGeometry(0.21),
          new T.MeshBasicMaterial({ color: 0xffcd52 }),
        )
        glow.position.set(x, y + sign * 0.48, -1)
        group.add(glow)
      }
    }
  }
  slab(
    [
      [15, 8.5],
      [17, 13],
      [19, 14.4],
      [18, 12.5],
    ],
    0x6a8292,
    -1,
  )
  slab(
    [
      [18, 12.5],
      [19, 14.4],
      [21, 18],
      [22, 14],
    ],
    0x455b70,
    -1,
  )
  slab(
    [
      [21, 18],
      [23, 19],
      [28, 26],
      [22, 14],
    ],
    0x839caf,
    -1,
  )
  slab(
    [
      [19, 14.4],
      [21, 18],
      [23, 19],
      [22, 17],
      [21.5, 17.4],
      [20.7, 16],
    ],
    0xd3e7ed,
    -0.9,
  )
  slab(
    [
      [15, 8.5],
      [18, 12.5],
      [22, 14],
      [18, 12.15],
    ],
    0x75d4cc,
    -0.8,
  )
  slab(
    [
      [107, -9],
      [107, 25],
      [160, 25],
      [160, -9],
    ],
    0x0b1a2e,
    -1,
  )
  return group
}

export function rockfalls(world: T.Scene) {
  const rubble = new T.Group()
  world.add(rubble)
  const stone = new T.DodecahedronGeometry(1)
  const basalt = new T.MeshStandardMaterial({ color: 0x64778b, flatShading: true })
  for (let i = 0; i < 18; i++) {
    const block = new T.Mesh(stone, basalt)
    block.position.set(entrance + (i % 3) * 0.65, 2.1 + Math.floor(i / 3) * 1.3, 1)
    block.rotation.z = i * 2.7
    block.scale.set(0.9, 1.3, 0.85)
    rubble.add(block)
  }

  const zones = hazards().map(({ x, roof, floor }) => {
    const group = new T.Group()
    const boulder = new T.Mesh(stone, basalt)
    boulder.scale.setScalar(0.52)
    const warning = new T.MeshBasicMaterial({ color: 0xffae47, transparent: true })
    const markers = new T.Group()
    for (let i = 0; i < 9; i++) {
      const shard = new T.Mesh(stone, warning)
      shard.scale.set(0.075, 0.16, 0.075)
      shard.position.y = floor + ((roof - floor) * (i + 1)) / 10
      markers.add(shard)
    }
    group.position.set(x, 0, 1.4)
    group.add(boulder, markers)
    world.add(group)
    return { group, boulder, markers, warning }
  })
  return (f: Flight) => {
    rubble.visible = f.sealed
    zones.forEach(({ group, boulder, markers, warning }, i) => {
      const b = f.rocks[i]
      group.visible = !!b && !f.sealed && (b.warning > 0 || b.falling)
      if (!group.visible) return
      markers.visible = b.warning > 0
      if (b.warning) warning.opacity = 0.65 + 0.35 * Math.sin(b.warning * 0.4)
      boulder.position.y = b.y
      boulder.rotation.z = b.y * 1.7
      boulder.position.x = b.warning ? 0.09 * Math.sin(b.warning) : 0
    })
  }
}
