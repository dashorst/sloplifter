export const shoreline = (pickup: number) => pickup - 6
export const lighthouse = 9
export const quayEdge = lighthouse + 2

export const rigHeight = 5.5
export const derrickOffset = 11
export function rigLayout(pad: number, side: 1 | -1) {
  const center = pad + 4 * side
  return { side, left: center - 10, right: center + 10, derrick: pad + side * derrickOffset }
}
