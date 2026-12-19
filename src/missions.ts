export function missionActions(cave: boolean, end: string) {
  const other = cave ? '01 · North Sound' : '02 · High Pass'
  if (end === 'Mission complete') {
    return {
      primary: { label: cave ? 'Back to North Sound →' : 'Next mission →', cave: !cave },
      secondary: { label: 'Replay mission', cave },
    }
  }
  return {
    primary: { label: end ? 'Retry →' : 'Resume →', cave },
    secondary: { label: other, cave: !cave },
  }
}
