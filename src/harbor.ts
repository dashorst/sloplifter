import * as T from 'three'
import { quayEdge } from './coast'

// Batch the skyline, windows and quay into a single draw call.
export function harbor(military = false) {
  const blocks: { matrix: T.Matrix4; color: T.Color }[] = []
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    blocks.push({
      matrix: new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
      color: new T.Color(color),
    })
  }
  if (military) {
    // Flight line behind the rescue station and a glazed control tower.
    for (const x of [-27, -17, -7, 3]) {
      box(x, 1.8, -8, 9.7, 3.6, 4, 0x596a57)
      box(x, 3.7, -8, 10, 0.3, 4.4, 0x35463c)
      box(x, 1.6, -5.95, 7, 3.2, 0.1, 0x253544)
      for (let i = -3; i <= 3; i++) box(x + i, 3, -5.85, 0.7, 0.16, 0.1, 0xffdb85)
    }
    box(-10, 3, -4, 2, 6, 2, 0x778478)
    box(-10, 6, -4, 3.4, 1.5, 2.4, 0x223447)
    for (let i = -2; i <= 2; i++) box(-10 + i * 0.62, 6, -2.76, 0.5, 0.75, 0.1, 0x8ddeda)
    box(-10, 6.8, -4, 3.8, 0.2, 2.8, 0xb7bfa5)
    box(-10, 7.8, -4, 0.12, 2, 0.12, 0x28384a)
    box(-10, 8.8, -4, 0.25, 0.25, 0.25, 0xff3626)
  } else {
    const palette = [0x45566c, 0x646079, 0x915e5d, 0x385369, 0x5a7482]
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < 19; i++) {
        const x = (layer ? -7 : -2) - i * 2.85,
          z = layer ? -6 : -12
        const floors = 2 + ((i * 7 + layer * 11) % 9) + (layer ? 0 : 3)
        const h = floors * 0.84 + 0.7
        const color = layer ? palette[i % 5] : [0x978095, 0x97777c, 0xa38b88][i % 3]
        box(x, h / 2, z, 2.7, h, 2, color)
        box(x, h, z, 2.82, 0.18, 2.1, layer ? 0x293f51 : 0x82657a)
        box(x - 0.46, h + 0.27, z, 1.3, 0.46, 1.5, color)
        if (i % 3 === 1) {
          box(x, h + 1, z, 0.06, 2, 0.06, 0x35485d)
          box(x, h + 2, z, 0.16, 0.13, 0.16, 0xff7241)
        }
        for (let r = 0; r < floors; r++)
          for (let c = 0; c < 3; c++) {
            const lit = (r * 7 + c * 3 + i * 11) % 13 < 4
            box(
              x + (c - 1) * 0.76,
              1 + r * 0.84,
              z + 1.02,
              0.46,
              0.39,
              0.06,
              lit ? 0xffd793 : layer ? 0x213b50 : 0x78647a,
            )
          }
      }
    }
  }
  // Continuous seawall with a rescue station, mooring posts and vertical fenders.
  box(quayEdge - 34, -4, -1, 68, 7.9, 5, 0x344c5f)
  box(quayEdge - 34, -0.26, 1.56, 68, 0.4, 0.18, 0x647783)
  box(quayEdge - 34, -0.65, 1.56, 68, 0.17, 0.18, 0x192f41)
  for (let i = 0; i < 23; i++) {
    const x = quayEdge - 0.6 - i * 2.8
    box(x, -3.3, 1.7, 0.44, 5.6, 0.32, 0x213546)
    box(x, -1, 1.72, 0.46, 0.25, 0.36, 0xe9aa52)
    if (Math.abs(x) > 4) {
      box(x, 0.22, 0.6, 0.35, 0.44, 0.5, 0x172b3b)
      box(x, 0.46, 0.6, 0.52, 0.12, 0.58, 0x172b3b)
    }
  }
  box(-7, 1.45, -2, 5.6, 2.9, 2, military ? 0x65745b : 0xe2af7b)
  box(-7, 2.97, -2, 5.9, 0.26, 2.4, 0xb64332)
  box(-7.6, 1, -0.95, 1.6, 2, 0.14, 0x20394c)
  box(-5.65, 1.6, -0.95, 1.5, 1.5, 0.15, 0xfff0cf)
  for (const w of [0.36, 1.18]) box(-5.65, 1.6, -0.85, w, 1.54 - w, 0.1, 0xd64432)
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), blocks.length)
  blocks.forEach(({ matrix, color }, i) => {
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color)
  })
  return mesh
}

export function gulls() {
  const flock = new T.Group()
  const wing = new T.Shape()
  wing.moveTo(0, 0)
  wing.quadraticCurveTo(0.17, 0.18, 0.43, 0.06)
  wing.quadraticCurveTo(0.18, 0.11, 0, -0.055)
  const geometry = new T.ShapeGeometry(wing)
  const material = new T.MeshBasicMaterial({ color: 0x304958, side: T.DoubleSide })
  const birds = Array.from({ length: 7 }, (_, i) => {
    const body = new T.Group()
    const wings = [-1, 1].map(side => {
      const mesh = new T.Mesh(geometry, material)
      mesh.scale.x = side
      body.add(mesh)
      return mesh
    })
    body.scale.setScalar(0.68 + (i % 3) * 0.13)
    flock.add(body)
    return { body, wings }
  })
  return {
    flock,
    animate(time: number, center: number, width: number) {
      const span = width + 14
      flock.position.set(
        center + ((time * 1.35 - center * 0.24 + span * 10.67) % span) - span * 0.5,
        13,
        -16,
      )
      birds.forEach(({ body, wings }, i) => {
        const phase = time + i * 2.3
        body.position.set(
          -i * 1.03 + 0.2 * Math.cos(phase),
          (i % 2 ? 0.33 * i : -0.28 * i) + 0.24 * Math.sin(phase),
          0,
        )
        const angle = 0.13 + 0.48 * Math.sin(phase * 5.4) * Math.max(0, Math.sin(phase * 0.9))
        wings[0].rotation.z = -angle
        wings[1].rotation.z = angle
      })
    },
  }
}
