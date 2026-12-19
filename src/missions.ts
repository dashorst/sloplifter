import { collapseSeconds } from './quake'
export function missionActions(cave: boolean, end: string) {
  const other = cave ? '01 · Rising Tide' : '02 · High Pass'
  if (end === 'Mission complete') {
    return {
      primary: { label: cave ? 'Back to Rising Tide →' : 'Next mission →', cave: !cave },
      secondary: { label: 'Replay mission', cave },
    }
  }
  return {
    primary: { label: end ? 'Retry →' : 'Resume →', cave },
    secondary: { label: other, cave: !cave },
  }
}

export function briefing(cave: boolean, seconds: number) {
  return cave
    ? {
        name: 'High Pass',
        story:
          'Four hikers are trapped deep in the mountain. Tremors are shaking rocks loose. The entrance will collapse in ' +
          collapseSeconds / 60 +
          ' minutes.',
        objective: 'Get all four out before the collapse and return them to the lookout.',
      }
    : {
        name: 'Rising Tide',
        story:
          'Three tourists are trapped on an island beach. The rising tide will sweep them away in ' +
          seconds +
          ' seconds.',
        objective: 'Rescue all three and fly them over the lighthouse to the city dock.',
      }
}
