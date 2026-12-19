import { tower, cottage, trees } from './obstacles'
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
export function helicopter() {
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
  return { body, rotor, tail }
}
export function island(home: boolean, shelter = false, alpine = false) {
  const g = new T.Group(),
    s = home ? -1 : 1
  add(g, 0x25394a, 0, -1.85, -1, 14, 3.3, 6, new T.DodecahedronGeometry(0.5))
  add(g, 0x344653, 0, -0.55, -1, 10, 1, 4)
  add(g, 0xeab35a, 0, -0.1, 0, 7.2, 0.2, 3)
  for (let i = -3; i <= 3; i++) add(g, ink, i, -0.11, 1.51, 0.45, 0.18, 0.02).rotation.z = 0.35
  for (const x of [-3.55, 3.55]) add(g, white, x, 0.08, -1, 0.16, 0.17, 0.16)
  if (shelter) return g
  if (home && !alpine) {
    add(g, 0x243849, -5, -4, -1, 20, 7, 3)
    for (let i = 0; i < 8; i++) {
      add(
        g,
        i % 2 ? 0x304558 : 0x344c5f,
        3.7 - i * 2.5,
        -4,
        -0.4,
        2.4,
        7,
        2,
        new T.DodecahedronGeometry(0.55),
      )
    }
  }
  if (!home) {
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
  for (let i = 0; i < trees.length; i++) {
    const x = s * trees[i].x,
      h = trees[i].height
    add(g, 0x243b41, x, -1, -4, 3, 2, 3, round)
    add(g, i % 2 ? 0x20404b : 0x29535b, x, h / 2, -4, 1.85, h, 2, new T.ConeGeometry(0.5, 1, 6))
  }
  add(g, 0x344653, s * 9.5, -0.6, -2, 12, 1.2, 3)
  if (alpine) {
    for (const side of [-1, 1]) {
      add(g, ink, tower + side * 0.49, 2.4, -2, 0.22, 4.8, 0.4)
      add(g, 0x765049, tower, 2.4, -2, 0.16, 4.9, 0.38).rotation.z = side * 0.21
    }
    add(g, 0x9d412f, tower, 5.25, -2, 1.44, 1.62, 1.3)
    add(g, gold, tower, 5.55, -1.3, 1.29, 0.62, 0.12)
    add(g, ink, tower, 5.55, -1.2, 0.1, 0.7, 0.1)
    add(g, white, tower, 6.45, -2, 2.4, 0.84, 2.4, new T.ConeGeometry(0.5, 1, 4))
  } else if (home) {
    for (let i = 0; i < 5; i++)
      add(
        g,
        i % 2 ? red : white,
        tower,
        0.56 + i * 1.1,
        -2,
        1.4 - i * 0.1,
        1.1,
        1,
        new T.CylinderGeometry(0.45, 0.5, 1, 10),
      )
    add(g, ink, tower, 5.55, -2, 1.7, 0.2, 1.6)
    add(g, gold, tower, 6, -2, 0.94, 0.8, 1)
    add(g, red, tower, 6.68, -2, 1.8, 0.65, 1.7, new T.ConeGeometry(0.5, 1, 8))
  } else {
    add(g, white, cottage, 1, -2, 3, 2, 2)
    add(g, red, cottage, 2.5, -2, 4, 1.4, 3, new T.ConeGeometry(0.5, 1, 4))
    add(g, ink, cottage, 0.75, -0.98, 0.8, 1.5, 0.1)
  }
  return g
}
export function person() {
  const p = new T.Group()
  const limbs = new T.Group()
  p.add(limbs)
  for (const side of [-1, 1]) {
    const leg = new T.Group(),
      arm = new T.Group()
    leg.position.set(side * 0.075, 0.47, side * 0.1)
    arm.position.set(side * 0.18, 0.82, side * 0.18)
    add(leg, ink, 0, -0.23, 0, 0.135, 0.46, 0.14)
    add(arm, red, 0, -0.19, 0, 0.115, 0.39, 0.12)
    limbs.add(leg, arm)
  }
  add(p, red, 0, 0.65, 0, 0.46, 0.55, 0.35)
  add(p, 0xffcb89, 0, 1, 0, 0.39, 0.39, 0.4, round)
  add(p, gold, 0, 1.18, 0, 0.46, 0.14, 0.42)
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
export function causeway() {
  const g = new T.Group()
  add(g, 0x354654, 0, -0.28, 0, 10, 0.56, 1)
  for (const x of [-4, 0, 4]) add(g, ink, x, -1.7, 0, 0.7, 3, 1)
  for (let x = -4; x <= 4; x++) add(g, gold, x, -0.24, 0.52, 0.33, 0.32, 0.05).rotation.z = 0.34
  return g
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
