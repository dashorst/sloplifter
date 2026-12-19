import { cavePickup, gallery, galleryPickup, passage, shaft } from './cave'
import { beach } from './coast'
import { tideTicks } from './tide'

export const missionIds = [
  'daisy',
  'rising-tide',
  'last-light',
  'below-the-rim',
  'high-pass',
] as const
export type MissionId = (typeof missionIds)[number]

// A deadline ends the flight. Tide and collapse strand whoever is still waiting.
export type Clock = { kind: 'deadline' | 'tide' | 'collapse'; ticks: number; failure: string }
type Briefing = {
  id: MissionId
  name: string
  story: string
  objective: string
  pickup: { x: number; y: number }
  reach: number
  passengers: number
  lighting: 'day' | 'dusk' | 'night'
  clock?: Clock
  patrols?: number[]
  client?: { arrived: string; missed: string }
  hud: {
    banner: string
    destination: string
    over: string
    home: string
    timer: (ticksLeft: number) => string
    shaft?: boolean
  }
}
export type Mission =
  | (Briefing & { setting: 'city' | 'coast'; lighthouse: boolean; shops: boolean })
  | (Briefing & { setting: 'cave'; route: number[][]; shaft?: typeof shaft })

export function shoppingClock(ticksLeft: number) {
  const seconds = 17 * 3600 + 30 * 60 - Math.ceil(ticksLeft / 60)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0'))
    .join(':')
}
const countdown = (label: string) => (ticksLeft: number) => {
  const seconds = Math.ceil(ticksLeft / 60)
  return label + '  ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
const collapseTicks = 180 * 60
const alpine = { banner: 'ALPINE RESCUE', destination: 'CAVE', over: 'CAVE', home: 'BASE' }

export const missions: Record<MissionId, Mission> = {
  daisy: {
    id: 'daisy',
    name: 'Driving Miss Daisy',
    story:
      'Miss Daisy is waiting on the island. The city shops close at 17:30, and she still has shopping to do.',
    objective: 'Pick her up on the island and get her to the shop door before closing time.',
    setting: 'city',
    lighthouse: false,
    shops: true,
    pickup: { x: 48, y: 0 },
    reach: 48,
    passengers: 1,
    lighting: 'day',
    clock: { kind: 'deadline', ticks: 90 * 60, failure: 'Shops closed' },
    client: {
      arrived: 'Miss Daisy reached the shop at ',
      missed: 'Miss Daisy missed the shops',
    },
    hud: {
      banner: 'CITY FLIGHTS',
      destination: 'DAISY',
      over: 'BEACH',
      home: 'SHOPS',
      timer: shoppingClock,
    },
  },
  'rising-tide': {
    id: 'rising-tide',
    name: 'Rising Tide',
    story:
      'Three tourists are trapped on an island beach. The rising tide will sweep them away in ' +
      tideTicks / 60 +
      ' seconds.',
    objective: 'Rescue all three and fly them over the lighthouse to the city dock.',
    setting: 'coast',
    lighthouse: true,
    shops: false,
    pickup: { x: beach, y: 0 },
    reach: beach,
    passengers: 3,
    lighting: 'day',
    clock: { kind: 'tide', ticks: tideTicks, failure: 'Beach flooded' },
    hud: {
      banner: 'COASTAL RESCUE',
      destination: 'BEACH',
      over: 'BEACH',
      home: 'BASE',
      timer: countdown('RISING TIDE'),
    },
  },
  'last-light': {
    id: 'last-light',
    name: 'Last Light',
    story:
      'A deep chasm cuts three tourists off from the cave entrance. Only a sliver of daylight reaches the far side.',
    objective: 'Bring all three to the lookout before darkness falls in two minutes.',
    setting: 'cave',
    route: gallery,
    shaft,
    pickup: { x: galleryPickup, y: 0 },
    reach: galleryPickup,
    passengers: 3,
    lighting: 'dusk',
    clock: { kind: 'deadline', ticks: 120 * 60, failure: 'Nightfall' },
    hud: { ...alpine, timer: countdown('DUSK') },
  },
  'below-the-rim': {
    id: 'below-the-rim',
    name: 'Below the Rim',
    story:
      'Two more tourists were left behind in the same cave. It’s dark now. Their signal is coming from a ledge 160 metres below the broken bridge.',
    objective:
      'Use your light to descend through the gap. Bring both tourists back to the lookout.',
    setting: 'cave',
    route: gallery,
    shaft,
    pickup: { x: shaft.pad, y: shaft.level },
    reach: galleryPickup,
    passengers: 2,
    lighting: 'night',
    hud: { ...alpine, destination: 'SHAFT', timer: () => '', shaft: true },
  },
  'high-pass': {
    id: 'high-pass',
    name: 'High Pass',
    story:
      'Three hikers are trapped deep in the mountain. Tremors are shaking rocks loose. The entrance will collapse in ' +
      collapseTicks / 3600 +
      ' minutes.',
    objective: 'Get all three out before the collapse and return them to the lookout.',
    setting: 'cave',
    route: passage,
    pickup: { x: cavePickup, y: 0 },
    reach: cavePickup,
    passengers: 3,
    lighting: 'day',
    clock: { kind: 'collapse', ticks: collapseTicks, failure: 'Cave sealed' },
    hud: { ...alpine, timer: countdown('COLLAPSE') },
  },
}
export const timeLeft = ({ ticksLeft, mission }: { ticksLeft: number; mission: Mission }) =>
  mission.clock ? ticksLeft / mission.clock.ticks : 0
export const numberOf = (id: MissionId) => String(missionIds.indexOf(id) + 1).padStart(2, '0')
export function missionActions(id: MissionId, end: string) {
  const won = end === 'Mission complete'
  const next = missionIds[missionIds.indexOf(id) + 1]
  const primary = won
    ? { id: next ?? missionIds[0], label: next ? 'Next mission →' : 'Back to Driving Miss Daisy →' }
    : { id, label: end ? 'Retry →' : 'Resume →' }
  const alternatives = missionIds
    .filter(other => other !== primary.id)
    .map(other => ({
      id: other,
      label: other === id ? 'Replay mission' : numberOf(other) + ' · ' + missions[other].name,
    }))
  return { primary, alternatives }
}
