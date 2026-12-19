import { collapseSeconds } from './quake'
import { tideTicks } from './tide'

export const missionIds = [
  'daisy',
  'rising-tide',
  'last-light',
  'below-the-rim',
  'high-pass',
] as const
export type MissionId = (typeof missionIds)[number]
export const daylightTicks = 120 * 60
export const shoppingTicks = 90 * 60
export const briefings = {
  daisy: {
    name: 'Driving Miss Daisy',
    story:
      'Miss Daisy is waiting on the island. The city shops close at 17:30, and she still has shopping to do.',
    objective: 'Pick her up on the island and get her to the shop door before closing time.',
  },
  'rising-tide': {
    name: 'Rising Tide',
    story:
      'Three tourists are trapped on an island beach. The rising tide will sweep them away in ' +
      tideTicks / 60 +
      ' seconds.',
    objective: 'Rescue all three and fly them over the lighthouse to the city dock.',
  },
  'last-light': {
    name: 'Last Light',
    story:
      'A deep chasm cuts three tourists off from the cave entrance. Only a sliver of daylight reaches the far side.',
    objective: 'Bring all three to the lookout before darkness falls in two minutes.',
  },
  'below-the-rim': {
    name: 'Below the Rim',
    story:
      'Two more tourists were left behind in the same cave. It’s dark now. Their signal is coming from a ledge 160 metres below the broken bridge.',
    objective:
      'Use your light to descend through the gap. Bring both tourists back to the lookout.',
  },
  'high-pass': {
    name: 'High Pass',
    story:
      'Three hikers are trapped deep in the mountain. Tremors are shaking rocks loose. The entrance will collapse in ' +
      collapseSeconds / 60 +
      ' minutes.',
    objective: 'Get all three out before the collapse and return them to the lookout.',
  },
}
export function shoppingClock(ticksLeft: number) {
  const seconds = 17 * 3600 + 30 * 60 - Math.ceil(ticksLeft / 60)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0'))
    .join(':')
}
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
      label: other === id ? 'Replay mission' : numberOf(other) + ' · ' + briefings[other].name,
    }))
  return { primary, alternatives }
}
