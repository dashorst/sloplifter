export const shoreline = (pickup: number) => pickup - 6
export const lighthouse = 9
export const quayEdge = lighthouse + 2
// The house and grove beyond the pickup, measured from the pickup.
export const cottage = 10
export const trees = Array.from({ length: 6 }, (_, i) => ({
  x: 12.5 + i * 0.67,
  height: 1.7 + ((i * 17) % 7) * 0.38,
}))

export const rigHeight = 5.5
export const derrickOffset = 11
export const wheelhouse = 9
export function rigLayout(pad: number, side: 1 | -1) {
  const center = pad + 4 * side
  return { side, left: center - 10, right: center + 10, derrick: pad + side * derrickOffset }
}
