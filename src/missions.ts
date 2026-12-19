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
          'Three hikers are stranded in a mountain cave. Fly east under the low arch, then climb over the ridge to reach their landing pad.',
        objective: 'Bring all three hikers back to the lookout. No time limit.',
      }
    : {
        name: 'Rising Tide',
        story:
          'Three tourists are trapped on an island beach. The rising tide will sweep them away in ' +
          seconds +
          ' seconds.',
        objective:
          'Land on the beach to the right. Shuttle the tourists to the lighthouse. Pick up the last tourist before the water reaches them.',
      }
}
