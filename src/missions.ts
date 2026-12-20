import { quayEdge, rigHeight, rigLayout, shoreline } from './coast'
import { field, forest } from './field'
import { cavePickup, gallery, galleryPickup, passage, ridge, shaft } from './cave'
import { tideTicks } from './tide'
import type { Section } from './section'

export const militaryLevels = [
  'breakwater',
  'ferry-road',
  'long-column',
  'crossfire',
  'double-pass',
  'steel-sky',
  'first-contact',
  'last-convoy',
] as const

export const waterLevels = [
  'daisy',
  'rising-tide',
  'crew-change',
  'lifeboat',
  'sandbar',
  'night-watch',
  'squall',
  'mayday',
] as const
export const caveLevels = [
  'last-light',
  'below-the-rim',
  'organ-pipes',
  'low-vault',
  'staircase',
  'echo-bend',
  'black-vein',
  'high-pass',
] as const
export const fireLevels = [
  'pine-hollow',
  'ash-road',
  'red-sky',
  'bucket-run',
  'firebreak',
  'twin-fronts',
  'ember-lake',
  'inferno',
] as const
export const chapters = [
  { name: 'Water Rescue', levels: waterLevels },
  { name: 'Cave Rescue', levels: caveLevels },
  { name: 'Fire Rescue', levels: fireLevels },
  { name: 'Military Service', levels: militaryLevels },
] as const
export const missionIds = chapters.flatMap(c => [...c.levels])
export function chapterOf(id: MissionId) {
  return chapters.find(c => (c.levels as readonly MissionId[]).includes(id))!
}
export function briefingTitle(id: MissionId) {
  const { name, levels } = chapterOf(id)
  return (
    name.toUpperCase() +
    ' / LEVEL ' +
    ((levels as readonly MissionId[]).indexOf(id) + 1) +
    ' OF ' +
    levels.length
  )
}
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
  fire?: { fronts: number; required: boolean; trees: { x: number; height: number }[] }
  rig?: ReturnType<typeof rigLayout>
  offshore?: 'rig' | 'ship'
  wind?: number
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
type Plan =
  | (Common & { setting: 'city' | 'coast'; lighthouse: boolean; shops: boolean })
  | (Common & { setting: 'cave'; route: number[][]; shaft?: typeof shaft })
export type Mission = Plan & { sections: Section[] }

function layout(m: Plan): Section[] {
  const { pickup } = m
  if (m.setting === 'cave') {
    const { route } = m
    const lookout = { kind: 'lookout', until: route[0][0] } as const
    const tunnel = { kind: 'passage', through: Infinity, route } as const
    if (!m.shaft) return [lookout, tunnel]
    return [
      lookout,
      { ...tunnel, through: m.shaft.left },
      { kind: 'shaft', until: m.shaft.right, route, pad: pickup },
      tunnel,
    ]
  }
  const quay = {
    kind: 'quay',
    through: quayEdge,
    wall: m.military ? 'Embankment' : 'Seawall',
    lighthouse: m.lighthouse,
    shops: m.shops,
  } as const
  const shore = shoreline(pickup.x)
  const beach = (shore: boolean) =>
    ({ kind: 'beach', through: Infinity, pickup: pickup.x, shore }) as const
  if (m.military)
    return [quay, { kind: 'woods', until: Infinity, trees: m.military.trees, landingZone: true }]
  if (m.fire)
    return [
      quay,
      { kind: 'woods', until: shore, trees: m.fire.trees, landingZone: false },
      beach(false),
    ]
  if (m.rig)
    return [
      quay,
      { kind: 'sea', until: m.rig.left },
      { kind: 'rig', through: m.rig.right, pad: pickup.x, deck: pickup.y, derrick: m.rig.derrick },
      { kind: 'sea', until: Infinity },
    ]
  if (m.offshore === 'ship')
    return [quay, { kind: 'sea', until: shore }, { kind: 'ship', through: Infinity, pad: pickup.x }]
  return [quay, { kind: 'sea', until: shore }, beach(true)]
}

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

function crossing(
  id: (typeof waterLevels)[number],
  name: string,
  story: string,
  x: number,
  passengers: number,
  seconds: number,
  offshore?: 'ship' | 'rig',
  wind = 0,
  night = false,
): Plan {
  const destination = offshore === 'ship' ? 'SHIP' : offshore ? 'RIG' : 'BEACH'
  return {
    id,
    name,
    story,
    objective:
      'Return all ' +
      passengers +
      ' to the dock' +
      (offshore ? ' before the weather closes in.' : ' before the tide covers the beach.'),
    setting: 'coast',
    lighthouse: x > 80,
    shops: false,
    offshore,
    rig: offshore === 'rig' ? rigLayout(x, id === 'squall' ? -1 : 1) : undefined,
    wind,
    pickup: { x, y: offshore === 'rig' ? rigHeight : 0 },
    reach: x,
    passengers,
    lighting: night ? 'night' : 'day',
    clock: {
      kind: offshore ? 'deadline' : 'tide',
      ticks: seconds * 60,
      failure: offshore ? 'Storm front' : 'Beach flooded',
    },
    hud: {
      banner: 'WATER RESCUE',
      destination,
      over: destination,
      home: 'BASE',
      timer: countdown(offshore ? 'STORM' : 'TIDE'),
    },
  }
}

function cavern(
  id: (typeof caveLevels)[number],
  name: string,
  story: string,
  passengers: number,
  dark: number,
  stations: number[][],
): Plan {
  const x = stations[stations.length - 1][0] + 14
  const route = [
    ...passage.slice(0, 6),
    ...stations,
    [x - 7, -0.8, 13],
    [x, -1, 13],
    [x + 5, -1, 13],
    [x + 9, 1, 8],
    [x + 12, 4, 4],
  ]
  return {
    id,
    name,
    story,
    objective: 'Return all ' + passengers + ' to the lookout.',
    passengers,
    setting: 'cave',
    route,
    dark,
    pickup: { x, y: 0 },
    reach: x,
    lighting: 'day',
    hud: { ...alpine, timer: () => '' },
  }
}

function wildfire(
  id: (typeof fireLevels)[number],
  name: string,
  story: string,
  x: number,
  passengers: number,
  seconds: number,
  drops: number,
  night = false,
): Plan {
  const objective = drops
    ? 'Hover low and slow over the lake below 40 m to fill. Press F or Water above each blaze. Put out ' +
      drops +
      (drops === 1 ? ' fire' : ' fires') +
      ', refilling between drops, then rescue all ' +
      passengers +
      '.'
    : 'Fly above the flames. Bring all ' +
      passengers +
      ' residents home before the fire reaches their cabin.'
  return {
    id,
    name,
    story,
    objective,
    setting: 'coast',
    shops: false,
    lighthouse: false,
    pickup: { x, y: 0 },
    reach: x,
    passengers,
    lighting: night ? 'night' : 'day',
    clock: { kind: 'deadline', ticks: seconds * 60, failure: 'Forest overrun' },
    fire: {
      fronts: drops || 1,
      required: drops > 0,
      trees: forest([17, x - 12, ...(x > 85 ? [50] : [])]),
    },
    hud: {
      banner: 'FIRE RESCUE',
      destination: 'CABIN',
      over: 'CABIN',
      home: 'BASE',
      timer: countdown('FIRE'),
    },
  }
}
const plans: Record<MissionId, Plan> = {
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
  'crew-change': crossing(
    'crew-change',
    'Crew Change',
    'The supply boat is overdue. Two engineers have finished their shift on the offshore rig.',
    65,
    2,
    110,
    'rig',
  ),
  lifeboat: crossing(
    'lifeboat',
    'Dead in the Water',
    'A research ship has lost power. Two scientists are waiting on its stern. Gusts will push you across the channel.',
    86,
    2,
    125,
    'ship',
    0.75,
  ),
  sandbar: crossing(
    'sandbar',
    'Vanishing Sand',
    'Four campers are cut off on a sandbar. The channel is windy and the water is rising.',
    92,
    4,
    210,
    undefined,
    1,
  ),
  'night-watch': crossing(
    'night-watch',
    'Night Watch',
    'Three lighthouse technicians need a night transfer from the service ship. Look for its running lights.',
    98,
    3,
    160,
    'ship',
    1,
    true,
  ),
  squall: crossing(
    'squall',
    'Squall Line',
    'A storm is bearing down on the outer rig. Three drillers are waiting on the far deck. Fly over the derrick to reach them, then clear it again on the way home.',
    112,
    3,
    180,
    'rig',
    1.7,
  ),
  mayday: crossing(
    'mayday',
    'Mayday',
    'Four sailors have abandoned the engine room of a listing ship. The gale is strengthening after dark.',
    124,
    4,
    245,
    'ship',
    2,
    true,
  ),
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
  'organ-pipes': cavern(
    'organ-pipes',
    'Organ Pipes',
    'Two climbers are stranded beyond the limestone columns. Climb above the ridge, then descend under the far arch.',
    2,
    48,
    [
      [31, 4, 15],
      [38, 6, 16],
      [47, 3, 14],
      [57, 1, 9],
      [64, 1, 10],
    ],
  ),
  'low-vault': cavern(
    'low-vault',
    'Low Vault',
    'Three geologists are trapped beyond a low vault. Stay low through the first passage and climb as the roof opens.',
    3,
    40,
    [
      [30, 1, 9],
      [39, 1, 8.5],
      [49, 3, 14],
      [58, 6, 16],
      [68, 4, 15],
    ],
  ),
  staircase: cavern(
    'staircase',
    'The Staircase',
    'A survey team has lost its ropes. Follow the stepped floor up to the high chamber and down the other side.',
    3,
    34,
    [
      [32, 3, 13],
      [42, 5, 15],
      [53, 7.5, 17],
      [61, 7.5, 17],
      [73, 3, 13],
      [83, 1, 10],
    ],
  ),
  'echo-bend': cavern(
    'echo-bend',
    'Echo Bend',
    'Two cavers are waiting beyond a hanging rock shelf. Cross the first ridge, duck under the shelf and climb again.',
    2,
    30,
    [
      [33, 5.5, 15],
      [41, 5, 15],
      [53, 1, 10],
      [60, 1, 9],
      [72, 4, 14],
      [81, 6, 16],
    ],
  ),
  'black-vein': cavern(
    'black-vein',
    'Black Vein',
    'Three miners are beyond a pair of low arches. Daylight ends at the mouth of the mine.',
    3,
    22,
    [
      [30, 1, 9],
      [38, 1, 9],
      [50, 5, 15],
      [59, 7, 17],
      [71, 4, 14],
      [82, 1, 9],
      [89, 1, 9],
    ],
  ),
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
    dark: 32,
    pickup: { x: cavePickup, y: 0 },
    reach: cavePickup,
    passengers: 3,
    lighting: 'day',
    clock: { kind: 'collapse', ticks: collapseTicks, failure: 'Cave sealed' },
    hud: { ...alpine, timer: countdown('COLLAPSE') },
  },
  'pine-hollow': wildfire(
    'pine-hollow',
    'Pine Hollow',
    'Lightning struck the pines near a lakeside home. Two residents are waiting by the cabin.',
    62,
    2,
    105,
    0,
  ),
  'ash-road': wildfire(
    'ash-road',
    'Ash Road',
    'The forest road is blocked by burning timber. Three neighbours are cut off.',
    78,
    3,
    155,
    0,
  ),
  'red-sky': wildfire(
    'red-sky',
    'Red Sky',
    'Four campers have taken shelter with a ranger after dark. The last road out is burning.',
    92,
    4,
    210,
    0,
    true,
  ),
  'bucket-run': wildfire(
    'bucket-run',
    'Bucket Run',
    'A fire blocks the footpath from the cabin. Your aircraft now carries a water tank.',
    70,
    2,
    155,
    1,
  ),
  firebreak: wildfire(
    'firebreak',
    'Firebreak',
    'The flames have jumped the ridge. Three residents cannot reach the clearing.',
    90,
    3,
    200,
    1,
  ),
  'twin-fronts': wildfire(
    'twin-fronts',
    'Twin Fronts',
    'Two separate fires have trapped a family in the valley. Each needs a full tank.',
    96,
    3,
    225,
    2,
  ),
  'ember-lake': wildfire(
    'ember-lake',
    'Ember Lake',
    'Embers have ignited two stands of timber after sunset. Four people are sheltering beyond them.',
    104,
    4,
    285,
    2,
    true,
  ),
  inferno: wildfire(
    'inferno',
    'Inferno',
    'Three fire fronts are closing on the last inhabited cabin in the valley.',
    118,
    4,
    315,
    3,
    true,
  ),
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
  'last-convoy': {
    ...service,
    id: 'last-convoy',
    name: 'Last Convoy',
    lighting: 'night',
    story:
      'The last convoy has broken up across four forest clearings. Three saucers and a fighter wing are closing in.',
    objective:
      'Bring twelve troopers back to the airbase. The transport can carry all four squads.',
    ...field(
      [98, 98, 98, 131, 131, 131, 164, 164, 164, 197, 197, 197],
      [84, 114, 146, 180, 210],
      [34, 58, 107, 139, 172],
      4,
      [86, 116, 148],
    ),
  },
}
export const missions = Object.fromEntries(
  Object.entries(plans).map(([id, m]) => [id, { ...m, sections: layout(m) }]),
) as Record<MissionId, Mission>
export const timeLeft = ({ ticksLeft, mission }: { ticksLeft: number; mission: Mission }) =>
  mission.clock ? ticksLeft / mission.clock.ticks : 0
export const numberOf = (id: MissionId) => String(missionIds.indexOf(id) + 1).padStart(2, '0')

export function militaryLevel(id: MissionId) {
  const levels: readonly MissionId[] = militaryLevels
  return levels.indexOf(id) + 1
}
