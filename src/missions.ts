import { field } from './field'
import { cavePickup, gallery, galleryPickup, passage, ridge, shaft } from './cave'
import { tideTicks } from './tide'

export const militaryLevels = [
  'breakwater',
  'ferry-road',
  'long-column',
  'crossfire',
  'double-pass',
  'steel-sky',
  'first-contact',
] as const

export const missionIds = [
  'daisy',
  'rising-tide',
  'last-light',
  'below-the-rim',
  'high-pass',
  ...militaryLevels,
] as const
export type MissionId = (typeof missionIds)[number]

// A deadline ends the flight. Tide and collapse strand whoever is still waiting.
export type Clock = { kind: 'deadline' | 'tide' | 'collapse'; ticks: number; failure: string }
type Common = {
  id: MissionId
  name: string
  story: string
  objective: string
  pickup: { x: number; y: number }
  reach: number
  passengers: number
  lighting: 'day' | 'dusk' | 'night'
  // Past this x only the cabin light shows the cave, and the map charts only what it struck.
  dark?: number
  clock?: Clock
  military?: ReturnType<typeof field>['military']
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
  | (Common & { setting: 'city' | 'coast'; lighthouse: boolean; shops: boolean })
  | (Common & { setting: 'cave'; route: number[][]; shaft?: typeof shaft })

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

const service = {
  setting: 'coast',
  lighthouse: false,
  shops: false,
  hud: {
    banner: 'MILITARY SERVICE',
    destination: 'TROOPS',
    over: 'TROOPS',
    home: 'BASE',
    timer: () => '',
  },
} as const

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
    pickup: { x: 72, y: 0 },
    reach: 72,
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
      'A deep chasm cuts three tourists off from the cave entrance. Beyond it the cave is pitch dark.',
    objective: 'Bring all three to the lookout before darkness falls in two minutes.',
    setting: 'cave',
    route: gallery,
    shaft,
    pickup: { x: galleryPickup, y: 0 },
    reach: galleryPickup,
    passengers: 3,
    lighting: 'dusk',
    dark: shaft.left,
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
    dark: ridge[0][0],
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
  breakwater: {
    ...service,
    id: 'breakwater',
    name: 'Breakwater',
    lighting: 'day',
    story: 'A tank has cut off a scout team in the foothills.',
    objective: 'Extract both scouts. Land on open ground nearby and fly them back to base.',
    ...field([105, 105], [91], [34, 58, 81]),
  },
  'ferry-road': {
    ...service,
    id: 'ferry-road',
    name: 'Ferry Road',
    lighting: 'day',
    story: 'Two patrols are separated by a wooded ridge. A tank controls the road between them.',
    objective: 'Find both patrols and bring four troopers home.',
    ...field([91, 91, 120, 120], [106], [34, 58, 100]),
  },
  'long-column': {
    ...service,
    id: 'long-column',
    name: 'Long Column',
    lighting: 'day',
    story: 'Enemy armor has split a retreating column into two groups on either side of the pines.',
    objective: 'Bring six troopers back to base.',
    ...field([99, 99, 99, 132, 132, 132], [85, 117], [34, 58, 109]),
  },
  crossfire: {
    ...service,
    id: 'crossfire',
    name: 'Crossfire',
    lighting: 'day',
    story:
      'Two medical teams are pinned down in the forest. A jet intercepts helicopters carrying troops.',
    objective: 'Extract all four medics and evade the jet on the way home.',
    ...field([99, 99, 132, 132], [85, 117], [34, 58, 109], 1),
  },
  'double-pass': {
    ...service,
    id: 'double-pass',
    name: 'Double Pass',
    lighting: 'day',
    story:
      'Five troopers are spread across three gaps in the forest. Two jets are flying cover for the armored patrols.',
    objective: 'Pick up all three teams and return them to base.',
    ...field([97, 97, 127, 127, 157], [82, 112, 142], [34, 58, 105, 135], 2),
  },
  'steel-sky': {
    ...service,
    id: 'steel-sky',
    name: 'Steel Sky',
    lighting: 'day',
    story:
      'Three teams have finished sabotaging an enemy convoy. Four tanks and three jets are hunting them.',
    objective: 'Extract six troopers from behind enemy lines.',
    ...field([98, 98, 131, 131, 164, 164], [84, 114, 146, 177], [34, 58, 107, 139], 3),
  },
  'first-contact': {
    ...service,
    id: 'first-contact',
    name: 'First Contact',
    lighting: 'night',
    story:
      'Two alien saucers are tracking our recon teams. Enemy armor and jets still control the valley.',
    objective:
      'Recover all six scouts under cover of darkness. Dodge the violet volleys or shoot down the saucers.',
    ...field([98, 98, 131, 131, 164, 164], [84, 114, 146, 177], [34, 58, 107, 139], 3, [86, 116]),
  },
}
export const timeLeft = ({ ticksLeft, mission }: { ticksLeft: number; mission: Mission }) =>
  mission.clock ? ticksLeft / mission.clock.ticks : 0
export const numberOf = (id: MissionId) => String(missionIds.indexOf(id) + 1).padStart(2, '0')

export function militaryLevel(id: MissionId) {
  const levels: readonly MissionId[] = militaryLevels
  return levels.indexOf(id) + 1
}
