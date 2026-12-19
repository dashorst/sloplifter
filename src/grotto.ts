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
      [100, 24],
      [100, -8],
      [14, -8],
    ],
    0x183e53,
    -8,
  )
  for (let i = 0; i < 27; i++) {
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
    if (edge === 1) slab([...line, [59, -9], [5, -9]], 0x0b1a2e, -2)
    else slab([...line, [59, 26], ...ridge.slice(1).reverse()], 0x14283c, -2)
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
      [59, -9],
      [59, 25],
      [100, 25],
      [100, -9],
    ],
    0x0b1a2e,
    -1,
  )
  return group
}
