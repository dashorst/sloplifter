import type { Flight } from './game'

// Keep survivors ordered by location: at base, in the cabin, then waiting.
export function loseCivilian(f: Flight, index: number) {
  const person = f.people[index]
  if (!person || person.safe || (index >= f.exited && index < f.exited + f.aboard)) return
  if (index < f.exited) f.exited--
  f.people.splice(index, 1)
  f.lossTimer = 1.5
  if (!f.people.length && !f.end) f.end = 'No survivors'
}

export function allPickedUp(f: Flight) {
  return f.exited + f.aboard === f.people.length
}
