export const cavePickup = 96
// Each station describes horizontal position, floor and roof in world units.
export const passage = [
  [5, 0, 18],
  [9, 0.8, 18],
  [12, 1.5, 18],
  [15, 2.1, 8.5],
  [18, 0.7, 12.5],
  [22, 1.6, 14],
  [28, 2.4, 14],
  [31, 6.3, 15],
  [34, 6.5, 14],
  [38, 3, 15],
  [44, 4, 15],
  [50, 5.8, 13],
  [56, 2, 12.8],
  [62, 3.8, 16],
  [68, 6.1, 14.5],
  [75, 3, 13],
  [81, 5.7, 15],
  [86, 3, 14],
  [89, -0.8, 13],
  [cavePickup, -1, 13],
  [100, -1, 13],
  [104, 1, 7],
  [107, 4, 4],
]
export const ridge = [
  [15, 8.5],
  [17, 13],
  [19, 14.4],
  [21, 18],
  [23, 19],
  [28, 26],
]
function outsideMountain(x: number, y: number) {
  for (let i = 1; i < ridge.length; i++) {
    const [a, low] = ridge[i - 1],
      [b, high] = ridge[i]
    if (x <= b) return y > low + ((high - low) * (x - a)) / (b - a)
  }
  return false
}
export function rock(x: number, y: number) {
  if (x < passage[0][0]) return
  for (let i = 1; i < passage.length; i++) {
    const [a, low, high] = passage[i - 1]
    const [b, floor, roof] = passage[i]
    if (x > b) continue
    const t = (x - a) / (b - a)
    if (y <= low + t * (floor - low)) return 'Cave floor'
    if (x >= ridge[0][0] && y >= high + t * (roof - high) && !outsideMountain(x, y - 0.1))
      return 'Cave roof'
    return
  }
  return 'Rock wall'
}
