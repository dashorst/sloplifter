// Each station describes horizontal position, floor and roof in world units.
export const passage = [
  [8, -2, 16],
  [11, 0.7, 11],
  [15, 1.3, 8.5],
  [18, 0.7, 12.5],
  [22, 1.6, 14],
  [28, 2.4, 14],
  [31, 6.3, 15],
  [34, 6.5, 14],
  [38, 3, 15],
  [41, -0.8, 12],
  [48, -1, 13],
  [52, -1, 13],
  [56, 1, 7],
  [59, 4, 4],
]
export function rock(x: number, y: number) {
  if (x < passage[0][0]) return
  for (let i = 1; i < passage.length; i++) {
    const [a, low, high] = passage[i - 1]
    const [b, floor, roof] = passage[i]
    if (x > b) continue
    const t = (x - a) / (b - a)
    if (y <= low + t * (floor - low)) return 'Cave floor'
    if (y >= high + t * (roof - high)) return 'Cave roof'
    return
  }
  return 'Rock wall'
}
