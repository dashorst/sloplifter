export const cavePickup = 96
export const lookoutX = -9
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
// Last Light shares the mountain mouth, then opens into a split limestone gallery.
export const galleryPickup = 60
export const shaft = { left: 30, right: 51, pad: 40, level: -16 }
export const gallery = [
  ...passage.slice(0, 6),
  [26, 2, 12],
  [shaft.left, 1.3, 10],
  [31, -5, 11],
  [32, -12, 12],
  [33, -15, 13],
  [35, -17, 14],
  [45, -17, 15],
  [48, -14, 13],
  [49, -8, 12],
  [50, -4, 11],
  [shaft.right, 1.4, 10],
  [54, -0.7, 11],
  [galleryPickup, -1, 12],
  [64, -1, 12],
  [68, 1, 8],
  [71, 4, 4],
]
export function floorAt(route: number[][], x: number) {
  for (let i = 1; i < route.length; i++) {
    const [a, y] = route[i - 1],
      [b, h] = route[i]
    if (x >= a && x <= b) return y + ((h - y) * (x - a)) / (b - a)
  }
  return 0
}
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
export function rock(x: number, y: number, route = passage) {
  if (x < route[0][0]) return
  for (let i = 1; i < route.length; i++) {
    const [a, low, high] = route[i - 1]
    const [b, floor, roof] = route[i]
    if (x > b) continue
    const t = (x - a) / (b - a)
    if (y <= low + t * (floor - low)) return 'Cave floor'
    if (x >= ridge[0][0] && y >= high + t * (roof - high) && !outsideMountain(x, y - 0.1))
      return 'Cave roof'
    return
  }
  return 'Rock wall'
}
