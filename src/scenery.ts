import * as T from 'three'
import { cottage, lighthouse, quayEdge } from './coast'
import { surf } from './effects'
import type { Flight } from './game'
import { grotto } from './grotto'
import { harbor } from './harbor'
import type { Mission } from './missions'
import {
  beachFront,
  buoy,
  grove,
  house,
  landingPad,
  lighthouseModel,
  lookoutTower,
  rigModel,
  rockBase,
  shipModel,
  storefront,
  woodland,
} from './models'
import { sectionAt, type Section } from './section'
import { alpine, paint } from './sky'
import { quayHeight, seaLevel } from './tide'

type ByKind = { [S in Section as S['kind']]: S }
type Kind = keyof ByKind
// A section with the edge it starts from.
type Placed<K extends Kind> = ByKind[K] & { from: number }
export type Chart = {
  ctx: CanvasRenderingContext2D
  x: (v: number) => number
  y: (v: number) => number
}
type Model = { parts: T.Object3D[]; update?: (f: Flight, time: number) => void }
// How one kind of section looks. A drawing gets all of the mission's sections of its kind,
// so water and tunnels that run through several sections are built once.
type Drawing<in K extends Kind> = {
  sky?: (canvas: HTMLCanvasElement, night: boolean) => void
  model(sections: Placed<K>[], m: Mission): Model
  chart?(sections: Placed<K>[], c: Chart): void
}

const edge = (s: Section) => ('through' in s ? s.through : s.until)

function building({ ctx, x, y }: Chart, at: number) {
  ctx.fillStyle = '#48757b'
  ctx.fillRect(x(at) - 9, y(3), 18, 30)
}

const woods: Drawing<'woods'> = {
  // The forest floor runs under every section, out past the end of the mission.
  model(woods, m) {
    return {
      parts: [
        woodland(
          m.reach,
          woods.flatMap(s => s.trees),
        ),
      ],
    }
  },
  chart(woods, { ctx, x, y }) {
    ctx.fillStyle = '#459562'
    for (const tree of woods.flatMap(s => s.trees))
      ctx.fillRect(x(tree.x) - 3, y(tree.height), 6, y(0) - y(tree.height))
  },
}

const sea: Drawing<'sea'> = {
  // The water runs across the whole route at sea level, buoys only over open sea.
  model(_, m) {
    const { water, wave } = surf()
    const marks = [0, 1, 2, 3].filter(i => sectionAt(m, quayEdge + 11 * (i + 1)).kind === 'sea')
    const buoys = marks.map(() => buoy())
    return {
      parts: [water, ...buoys],
      update(f, time) {
        const level = seaLevel(f)
        wave(level, time)
        buoys.forEach((b, n) => {
          const i = marks[n]
          b.position.set(quayEdge + 11 * (i + 1), level + 0.12 * Math.sin(i + time * 2.3), 0)
        })
      },
    }
  },
}

const quay: Drawing<'quay'> = {
  sky: paint,
  model: quays => ({
    parts: quays.map(s => {
      const base = new T.Group()
      landingPad(base, 1.72)
      base.add(harbor(s.wall === 'Embankment'))
      if (s.shops) base.add(storefront())
      if (s.lighthouse) base.add(lighthouseModel())
      base.position.y = quayHeight
      return base
    }),
  }),
  chart(quays, { ctx, x, y }) {
    ctx.fillStyle = '#48757b'
    for (const s of quays) if (s.lighthouse) ctx.fillRect(x(lighthouse) - 5, y(10), 10, 70)
  },
}

const beach: Drawing<'beach'> = {
  model: beaches => ({
    parts: beaches.map(s => {
      const g = new T.Group()
      if (s.shore) rockBase(g)
      landingPad(g)
      if (s.shore) beachFront(g)
      grove(g, 1)
      house(g)
      g.position.x = s.pickup
      return g
    }),
  }),
  chart(beaches, c) {
    for (const s of beaches) building(c, s.pickup + cottage)
  },
}

const rig: Drawing<'rig'> = {
  model: rigs => ({
    parts: rigs.map(s => {
      const g = rigModel()
      g.position.set(s.pad, s.deck, 0)
      g.scale.x = Math.sign(s.derrick - s.pad)
      return g
    }),
  }),
  chart(rigs, { ctx, x, y }) {
    ctx.fillStyle = '#48757b'
    for (const s of rigs) {
      const top = y(s.deck + 4)
      ctx.fillRect(x(s.derrick - 1.9), top, x(1.9) - x(-1.9), y(s.deck) - top)
    }
  },
}

const ship: Drawing<'ship'> = {
  model: ships => ({
    parts: ships.map(s => {
      const g = shipModel()
      g.position.x = s.pad
      return g
    }),
  }),
  chart(ships, c) {
    for (const s of ships) building(c, s.pad + cottage)
  },
}

const lookout: Drawing<'lookout'> = {
  sky: alpine,
  model() {
    const g = new T.Group()
    rockBase(g)
    landingPad(g)
    grove(g, -1)
    lookoutTower(g)
    return { parts: [g] }
  },
}

// The passages and the shaft are cut along one route, so they share a tunnel.
const tunnel: Drawing<'passage' | 'shaft'> = {
  model(sections, m) {
    const ledge = new T.Group()
    rockBase(ledge)
    landingPad(ledge)
    ledge.position.set(m.pickup.x, m.pickup.y, 0)
    const shaft = sections.find((s): s is Placed<'shaft'> => s.kind === 'shaft')
    const chasm = shaft && { left: shaft.from, right: edge(shaft) }
    return { parts: [ledge, grotto(sections[0].route, chasm)] }
  },
  chart([{ route }], { ctx, x, y }) {
    ctx.fillStyle = '#48757b'
    ctx.beginPath()
    ctx.moveTo(x(15), 0)
    for (const [pos, , roof] of route) if (pos >= 15) ctx.lineTo(x(pos), y(roof))
    ctx.lineTo(x(route[route.length - 1][0]), 0)
    ctx.fill()
  },
}

// Drawings are built and charted in this order. Where faces coincide the later one shows,
// so the quay's seawall stays in front of the forest soil.
const drawings: { [K in Kind]: Drawing<K> } = {
  woods,
  sea,
  quay,
  beach,
  rig,
  ship,
  lookout,
  passage: tunnel,
  shaft: tunnel,
}

function runs(m: Mission) {
  const placed = m.sections.map((s, i) => ({ ...s, from: i ? edge(m.sections[i - 1]) : -Infinity }))
  const runs = new Map<Drawing<Kind>, Placed<Kind>[]>()
  for (const drawing of new Set(Object.values(drawings) as Drawing<Kind>[])) {
    const own = placed.filter(s => drawings[s.kind] === drawing)
    if (own.length) runs.set(drawing, own)
  }
  return runs
}

// The home section paints the sky.
export const sky = (m: Mission) => drawings[m.sections[0].kind].sky!

export function scenery(m: Mission) {
  const group = new T.Group()
  const updates: NonNullable<Model['update']>[] = []
  for (const [drawing, sections] of runs(m)) {
    const { parts, update } = drawing.model(sections, m)
    group.add(...parts)
    if (update) updates.push(update)
  }
  return {
    group,
    update(f: Flight, time: number) {
      for (const update of updates) update(f, time)
    },
  }
}

export function chart(m: Mission, c: Chart) {
  for (const [drawing, sections] of runs(m)) drawing.chart?.(sections, c)
}
