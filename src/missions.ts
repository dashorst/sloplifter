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
