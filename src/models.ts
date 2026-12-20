import { lighthouse, quayEdge, derrickOffset, rigHeight, cottage, trees, wheelhouse } from './coast'
import { lookoutX } from './cave'
import * as T from 'three'
const ink = 0x172d40,
  gold = 0xffac16,
  white = 0xfff6cf,
  red = 0xe24229
const cube = new T.BoxGeometry()
function add(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  geo: T.BufferGeometry = cube,
) {
  const m = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color, flatShading: true, roughness: 0.82 }),
  )
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  parent.add(m)
  return m
}
const round = new T.SphereGeometry(0.5, 16, 10)
export function helicopter(military = false) {
  const body = new T.Group()
  add(body, gold, 0, 1.15, 0, 3.55, 1.88, 1.65, round)
  add(body, ink, 0.12, 0.62, 0, 3.1, 0.98, 1.54, round)
  add(body, gold, -0.3, 1.94, 0, 2, 0.56, 1.14, round)
  add(body, ink, -1.16, 1.97, 0, 0.49, 0.35, 0.64)
  add(body, 0x305672, 0.86, 1.39, 0, 1.85, 1.34, 1.62, round)
  for (const s of [-1, 1]) {
    add(body, gold, 0.64, 1.45, s * 0.797, 0.09, 1, 0.05).rotation.z = 0.15
    add(body, ink, -0.46, 1.37, s * 0.78, 0.89, 0.82, 0.08)
    add(body, 0x43788c, -0.46, 1.39, s * 0.83, 0.75, 0.66, 0.04)
    add(body, white, -0.43, 0.78, s * 0.817, 0.4, 0.11, 0.04)
    add(body, white, -0.43, 0.78, s * 0.817, 0.11, 0.4, 0.04)
    add(body, ink, 0, 0.06, s * 0.56, 2.95, 0.11, 0.12)
    add(body, ink, 1.53, 0.125, s * 0.56, 0.32, 0.11, 0.12).rotation.z = 0.48
    for (const x of [-0.9, 0.85])
      add(body, ink, x, 0.3, s * 0.56, 0.11, 0.56, 0.11).rotation.z = x * 0.4
  }
  add(body, gold, -2.61, 1.56, 0, 3.1, 0.34, 0.36).rotation.z = -0.16
  add(body, red, -4, 2, 0, 0.41, 1.45, 0.21).rotation.z = 0.31
  add(body, white, -4.16, 2.53, 0, 0.41, 0.17, 0.22).rotation.z = 0.31
  for (const x of [-3.35, -3.04])
    add(body, ink, x, 1.56 - (x + 2.61) * 0.16, 0, 0.14, 0.36, 0.38).rotation.z = -0.16
  add(body, ink, 0, 2.34, 0, 0.17, 0.51, 0.17)
  const rotor = add(body, ink, 0, 2.59, 0, 7.36, 0.055, 0.17)
  const tail = add(body, ink, -4, 1.88, 0.27, 0.12, 1.32, 0.08)
  add(body, white, -4, 1.88, 0.33, 0.23, 0.23, 0.15, round)
  if (military) {
    // A repeatable woodland pattern wraps the curved hull and engine housing.
    const cloth = document.createElement('canvas')
    cloth.width = 256
    cloth.height = 128
    const ctx = cloth.getContext('2d')!
    ctx.fillStyle = '#748151'
    ctx.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = ['#394735', '#b4a16a', '#505e36', '#242f29'][i % 4]
      ctx.beginPath()
      ctx.ellipse(
        (i * 73) % 256,
        (i * i * 31) % 133,
        12 + (i % 18),
        6 + (i % 9),
        Math.sin(i),
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
    const paint = new T.CanvasTexture(cloth)
    paint.colorSpace = T.SRGBColorSpace
    for (const mesh of body.children) {
      if (!(mesh instanceof T.Mesh)) continue
      const color = mesh.material.color.getHex()
      if (color === gold) {
        mesh.material.color.setHex(0xffffff)
        mesh.material.map = paint
      } else if (color === red || color === white) mesh.material.color.setHex(0x414832)
    }
    add(body, 0x35402d, 0, 0.42, 0, 1.65, 0.32, 1.18)
    add(body, ink, 1.56, 0.96, 0, 0.94, 0.14, 0.16)
    add(body, 0x444c43, 1.31, 0.94, 0, 0.54, 0.44, 0.48, round)
    for (const side of [-1, 1]) {
      add(body, 0x303b27, -0.65, 0.73, side * 0.83, 1.13, 0.33, 0.09)
      add(body, 0xb7b58b, -0.65, 0.73, side * 0.89, 0.48, 0.08, 0.03)
      add(body, 0x424931, -1.23, 1.47, side * 0.55, 0.48, 0.85, 0.42, round)
    }
  }
  return { body, rotor, tail, military }
}
export function lighthouseModel() {
  const g = new T.Group()
  for (let i = 0; i < 5; i++)
    add(
      g,
      i % 2 ? red : white,
      lighthouse,
      0.56 + i * 1.1,
      -2,
      1.4 - i * 0.1,
      1.1,
      1,
      new T.CylinderGeometry(0.45, 0.5, 1, 10),
    )
  add(g, ink, lighthouse, 5.55, -2, 1.7, 0.2, 1.6)
  add(g, gold, lighthouse, 6, -2, 0.94, 0.8, 1)
  add(g, red, lighthouse, 6.68, -2, 1.8, 0.65, 1.7, new T.ConeGeometry(0.5, 1, 8))
  return g
}
// Islands and decks are assembled from these parts, in the order listed.
export function rockBase(g: T.Group) {
  add(g, 0x25394a, 0, -1.85, -1, 14, 3.3, 6, new T.DodecahedronGeometry(0.5))
}
// The home pad on the quay has a deeper deck face than the pads along the route.
export function landingPad(g: T.Group, face = 1.5) {
  add(g, 0x344653, 0, -0.55, -1, 10, 1, 4)
  add(g, 0xeab35a, 0, -0.1, 0, 7.2, 0.2, 2 * face)
  for (let i = -3; i <= 3; i++)
    add(g, ink, i, -0.11, face + 0.01, 0.45, 0.18, 0.02).rotation.z = 0.35
  for (const x of [-3.55, 3.55]) add(g, white, x, 0.08, -1, 0.16, 0.17, 0.16)
}
export function beachFront(g: T.Group) {
  add(g, 0xe3aa60, 2, -1.7, 1.65, 14, 3.32, 0.2)
  add(g, 0xffdb94, 2, -0.26, 1.68, 14, 0.4, 0.21)
  add(g, 0xe3aa60, -5.7, -2.14, 1.65, 3, 3.3, 0.19).rotation.z = 0.5
  for (let i = 0; i < 16; i++) {
    add(
      g,
      0xc9884d,
      -4 + i * 0.82,
      -0.6 - ((i * 7) % 5) * 0.24,
      1.77,
      0.16 + (i % 3) * 0.13,
      0.06,
      0.03,
    )
  }
}
// The grove past the pickup, mirrored behind the lookout.
export function grove(g: T.Group, side: 1 | -1) {
  for (let i = 0; i < trees.length; i++) {
    const x = side * trees[i].x,
      h = trees[i].height
    add(g, 0x243b41, x, -1, -4, 3, 2, 3, round)
    add(g, i % 2 ? 0x20404b : 0x29535b, x, h / 2, -4, 1.85, h, 2, new T.ConeGeometry(0.5, 1, 6))
  }
  add(g, 0x344653, side * 9.5, -0.6, -2, 12, 1.2, 3)
}
export function lookoutTower(g: T.Group) {
  for (const side of [-1, 1]) {
    add(g, ink, lookoutX + side * 0.49, 2.4, -2, 0.22, 4.8, 0.4)
    add(g, 0x765049, lookoutX, 2.4, -2, 0.16, 4.9, 0.38).rotation.z = side * 0.21
  }
  add(g, 0x9d412f, lookoutX, 5.25, -2, 1.44, 1.62, 1.3)
  add(g, gold, lookoutX, 5.55, -1.3, 1.29, 0.62, 0.12)
  add(g, ink, lookoutX, 5.55, -1.2, 0.1, 0.7, 0.1)
  add(g, white, lookoutX, 6.45, -2, 2.4, 0.84, 2.4, new T.ConeGeometry(0.5, 1, 4))
}
export function house(g: T.Group) {
  add(g, white, cottage, 1, -2, 3, 2, 2)
  add(g, red, cottage, 2.5, -2, 4, 1.4, 3, new T.ConeGeometry(0.5, 1, 4))
  add(g, ink, cottage, 0.75, -0.98, 0.8, 1.5, 0.1)
}
export function storefront() {
  const shop = new T.Group()
  // The shop occupies the same quay building as the rescue station.
  add(shop, 0xffddb5, -5.65, 1.42, -0.74, 2.1, 2.8, 0.12)
  add(shop, 0x27586a, -5.76, 1.17, -0.62, 1.65, 1.66, 0.14)
  add(shop, 0xffca67, -5.76, 1.14, -0.52, 1.48, 1.5, 0.1)
  add(shop, ink, -5.76, 1.14, -0.44, 0.09, 1.5, 0.1)
  for (let i = 0; i < 11; i++) {
    const color = i % 2 ? white : 0xb53751
    add(shop, color, -9.5 + i * 0.5, 2.5, -0.4, 0.51, 0.22, 1.52).rotation.x = 0.32
    add(shop, color, -9.5 + i * 0.5, 2.17, 0.32, 0.51, 0.29, 0.12)
  }
  return shop
}
export function person(daisy = false, trooper = false) {
  const p = new T.Group()
  const coat = daisy ? 0x982e82 : trooper ? 0x879b42 : red
  const limbs = new T.Group()
  p.add(limbs)
  for (const side of [-1, 1]) {
    const leg = new T.Group(),
      arm = new T.Group()
    leg.position.set(side * 0.075, 0.47, side * 0.1)
    arm.position.set(side * 0.18, 0.82, side * 0.18)
    add(leg, ink, 0, -0.23, 0, 0.135, 0.46, 0.14)
    add(arm, coat, 0, -0.19, 0, 0.115, 0.39, 0.12)
    limbs.add(leg, arm)
  }
  add(p, coat, 0, 0.65, 0, 0.46, 0.55, 0.35)
  add(p, 0xffcb89, 0, 1, 0, 0.39, 0.39, 0.4, round)
  if (trooper) {
    add(p, 0x37432a, 0, 1.16, 0, 0.53, 0.36, 0.5, round)
    add(p, 0x4e5e30, 0, 1.12, 0, 0.56, 0.085, 0.52)
    add(p, 0xf6d657, 0, 0.82, 0.19, 0.42, 0.095, 0.05)
    add(p, 0x354229, 0, 0.5, 0, 0.49, 0.1, 0.38)
  } else if (daisy) {
    add(p, white, 0, 1.18, 0, 0.76, 0.08, 0.56)
    add(p, coat, 0, 1.28, 0, 0.41, 0.19, 0.4)
    add(p, gold, 0.17, 1.28, 0.21, 0.13, 0.13, 0.12, round)
    add(p, 0xffae42, 0.31, 0.36, 0.25, 0.26, 0.29, 0.18)
    add(p, coat, 0, 0.46, 0, 0.6, 0.35, 0.45, new T.CylinderGeometry(0.36, 0.5, 1, 8))
  } else add(p, gold, 0, 1.18, 0, 0.46, 0.14, 0.42)
  return {
    body: p,
    pose(stride: number, walking: boolean, waiting: boolean) {
      const swing = walking ? Math.sin(stride) * 0.65 : 0
      const [leftLeg, leftArm, rightLeg, rightArm] = limbs.children
      leftLeg.rotation.z = swing
      rightLeg.rotation.z = -swing
      leftArm.rotation.z = waiting && !walking ? -2.65 : -swing
      rightArm.rotation.z = swing
      p.position.y = walking ? 0.065 * Math.abs(Math.sin(stride)) : 0
    },
  }
}
export function buoy() {
  const b = new T.Group()
  add(b, red, 0, 0, 0, 0.9, 0.45, 0.9, new T.CylinderGeometry(0.3, 0.5, 1, 8))
  add(b, white, 0, 0.38, 0, 0.22, 0.52, 0.22)
  add(b, red, 0, 0.7, 0, 0.26, 0.23, 0.26)
  return b
}

export function saucer() {
  const body = new T.Group(),
    aim = new T.Group()
  add(body, 0x58efe0, 0, 0.28, 0, 1.7, 1.15, 1.5, round)
  add(body, 0x543a81, 0, 0, 0, 3.5, 0.84, 2, round)
  add(body, ink, 0, -0.23, 0, 2.7, 0.56, 1.7, round)
  const glow = new T.MeshBasicMaterial({ color: 0xe696ff })
  for (let i = -3; i <= 3; i++) {
    const lamp = new T.Mesh(round, glow)
    lamp.position.set(i * 0.45, 0, 1.03)
    lamp.scale.set(0.25, 0.14, 0.14)
    body.add(lamp)
  }
  const dash = new T.BoxGeometry(0.32, 0.06, 0.06)
  for (const offset of [-0.23, 0, 0.23]) {
    for (let d = 1.9; d < 17; d += 0.85) {
      const mark = new T.Mesh(dash, glow)
      mark.position.set(d * Math.cos(offset), d * Math.sin(offset), 1.2)
      mark.rotation.z = offset
      aim.add(mark)
    }
  }
  body.add(aim)
  return { body, aim }
}

export function tank() {
  const body = new T.Group(),
    gun = new T.Group()
  add(body, ink, 0, 0.26, 0, 2.95, 0.49, 0.95)
  for (let i = -2; i <= 2; i++) add(body, 0x768580, i * 0.54, 0.26, 0.49, 0.4, 0.4, 0.12, round)
  add(body, 0x59644b, 0, 0.62, 0, 2.7, 0.45, 1.05)
  add(body, red, 0, 0.61, 0.54, 0.32, 0.4, 0.04)
  add(body, 0x39463d, 0, 1, 0, 1.5, 0.65, 0.95)
  gun.position.set(0, 0.8, 0.58)
  add(gun, ink, 0.96, 0, 0, 1.95, 0.18, 0.21)
  add(gun, red, 1.84, 0, 0, 0.35, 0.28, 0.26)
  const aim = new T.Group()
  for (let i = 0; i < 20; i++) add(aim, 0xff4832, 2.4 + i * 0.72, 0, 0, 0.38, 0.07, 0.07)
  gun.add(aim)
  body.add(gun)
  return { body, gun, aim }
}
export function interceptor() {
  const jet = new T.Group()
  add(jet, ink, 0, 0, 0, 4.7, 0.84, 1, round)
  add(jet, 0x8097a4, 0.25, 0.1, 0, 3.8, 0.65, 1, round)
  add(jet, 0x213848, 0.64, 0.39, 0, 1.35, 0.58, 0.78, round)
  add(jet, red, -1.62, 0.49, 0, 0.54, 1.2, 0.15).rotation.z = 0.43
  add(jet, ink, -1.89, 0, 0, 0.45, 0.56, 0.67)
  add(jet, gold, -2.36, 0, 0, 0.76, 0.32, 0.4, round)
  for (const side of [-1, 1]) {
    add(jet, 0x465f76, -0.45, 0, side * 1.14, 1.05, 0.14, 2.7).rotation.y = -side * 0.44
    add(jet, red, -0.97, 0, side * 2.35, 0.95, 0.15, 0.25)
  }
  jet.rotation.x = 0.35
  return jet
}

// Distant trees are scenery. The darker pines in the flight plane use the collision profile.
export function woodland(reach: number, pines: { x: number; height: number }[]) {
  const land = new T.Group()
  const width = reach + 70
  // The instruments can extend the view to 23 units below the valley.
  // Continue the soil behind the raised airbase as well.
  add(land, 0x49382f, reach / 2, -13, -1, reach + 220, 26, 5)
  add(land, 0x766143, quayEdge + width / 2, -0.65, -0.95, width, 1.3, 5)
  add(land, 0x85913e, quayEdge + width / 2, -0.13, -0.9, width, 0.26, 5)
  const pine = new T.ConeGeometry(0.5, 1, 7)
  const count = Math.ceil(width * 1.6)
  const distant = new T.InstancedMesh(
    pine,
    new T.MeshStandardMaterial({ flatShading: true }),
    count,
  )
  const matrix = new T.Matrix4()
  for (let i = 0; i < count; i++) {
    const x = i * 0.625
    const h = 1.6 + Math.sin(x * 0.4) + ((i * 37) % 17) * 0.15
    matrix.makeScale(2.6, h, 2.6).setPosition(x, h / 2, -9 - (i % 3) * 3)
    distant.setMatrixAt(i, matrix)
    distant.setColorAt(i, new T.Color([0x608378, 0x729289, 0x89a29a][i % 3]))
  }
  land.add(distant)
  const gravel = new T.InstancedMesh(cube, new T.MeshStandardMaterial({ color: 0x594734 }), count)
  for (let i = 0; i < count; i++) {
    const x = quayEdge + 0.25 + i * 0.625
    const depth = 0.42 + ((i * 43) % 17) * 0.045
    matrix.makeScale(0.12 + (i % 5) * 0.055, 0.07, 0.04).setPosition(x, -depth, 1.57)
    gravel.setMatrixAt(i, matrix)
  }
  land.add(gravel)
  for (const { x, height } of pines) {
    const tree = new T.Group()
    add(tree, 0x513527, 0, 0.23, 0, 0.32, 0.46, 0.35)
    add(tree, 0x143e30, 0, 0.52, 0, 2.3, 0.78, 2, pine)
    add(tree, 0x256043, 0, 0.67, 0, 1.85, 0.58, 1.7, pine)
    add(tree, 0x418348, 0, 0.81, 0, 1.33, 0.38, 1.25, pine)
    tree.position.x = x
    tree.scale.y = height
    land.add(tree)
  }
  return land
}

export function rigModel() {
  const g = new T.Group()
  landingPad(g)
  add(g, ink, 4, -0.38, 0, 20, 0.75, 3)
  // Keep the landing strip in front of the deck fascia from either approach.
  add(g, gold, 0, -0.22, 1.6, 7.2, 0.39, 0.08)
  for (let i = -3; i <= 3; i++) add(g, ink, i, -0.22, 1.66, 0.36, 0.34, 0.04).rotation.z = 0.48
  const depth = rigHeight + 4
  for (const x of [-4, 4, 12]) {
    add(g, 0xb64c2e, x, -depth / 2, -1, 0.85, depth, 1)
    for (const y of [-1.25, -6.8]) add(g, gold, x, y, -1, 0.95, 0.48, 1.1)
  }
  for (const x of [0, 8]) {
    for (const side of [-1, 1])
      add(g, 0x96432b, x, -4, -1.4, 0.26, 10, 0.28).rotation.z = side * Math.atan2(8, 6)
    add(g, 0xc67332, x, -4, -1.1, 8, 0.24, 0.36)
  }
  add(g, 0x516374, 4, -0.56, 1.52, 20, 0.26, 0.06)
  for (let i = 0; i < 8; i++) add(g, gold, 4.2 + i * 1.25, -0.18, 1.52, 0.6, 0.19, 0.06)

  for (const side of [-1, 1])
    add(g, gold, derrickOffset + side, 2, -1, 0.28, 4.2, 0.4).rotation.z = side * 0.25
  for (let i = 0; i < 4; i++) add(g, 0xb84d25, derrickOffset, i + 0.45, -1, 3 - i * 0.46, 0.2, 0.4)
  lamps(g, derrickOffset, 0x47ffdc, 0.4)
  return g
}
export function shipModel() {
  const g = new T.Group()
  rockBase(g)
  landingPad(g)
  add(g, ink, 3, -0.38, 0, 18, 0.75, 3)
  add(g, 0x9b362b, 3, -1.85, 0, 17, 2.7, 3)
  add(g, white, 3, -0.82, 1.53, 17, 0.3, 0.05)
  add(g, white, wheelhouse, 1.65, -1, 3.6, 3.3, 1.7)
  add(g, ink, wheelhouse, 2.6, 0, 3.7, 0.68, 0.5)
  add(g, red, wheelhouse, 3.55, -1, 3.85, 0.5, 2)
  lamps(g, wheelhouse, 0xffe786, 0.3)
  return g
}
// Deck lights at both pad corners and a red light on the mast.
function lamps(g: T.Group, mast: number, color: number, size: number) {
  for (const x of [-3.55, 3.55, mast]) {
    const lamp = new T.Mesh(round, new T.MeshBasicMaterial({ color: x > 4 ? 0xff4422 : color }))
    lamp.position.set(x, x > 4 ? 4 : 0.14, 0)
    lamp.scale.setScalar(size)
    g.add(lamp)
  }
}
