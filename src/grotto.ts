import * as T from 'three'
import { passage } from './cave'

export function grotto() {
  const group = new T.Group()
  function slab(points: number[][], color: number, z: number) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshBasicMaterial({ color }))
    mesh.position.z = z
    group.add(mesh)
  }
  slab(
    [
      [8, -8],
      [8, 24],
      [100, 24],
      [100, -8],
    ],
    0x183e53,
    -8,
  )
  for (let i = 0; i < 34; i++) {
    const x = 8 + i * 1.6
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
  for (const edge of [1, 2]) {
    const sign = edge === 1 ? -1 : 1
    const outside = edge === 1 ? -9 : 25
    const line = passage.map(p => [p[0], p[edge]])
    slab([...line, [59, outside], [8, outside]], 0x0b1a2e, -2)
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1],
        [u, v] = line[i]
      const tip = [(x + u) / 2, (y + v) / 2 + sign * (3 + (i % 3))]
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
