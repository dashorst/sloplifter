import { shaft } from './cave'
import type { Flight } from './game'
import { shoppingClock } from './missions'
import { allPickedUp } from './rescue'
import { baseHeight } from './tide'

export function banner(f: Flight) {
  return f.daisy ? '///  CITY FLIGHTS' : f.cave ? '///  ALPINE RESCUE' : '///  COASTAL RESCUE'
}

export function timer(f: Flight) {
  const seconds = Math.ceil(f.ticksLeft / 60)
  return {
    hidden: f.cave ? f.sealed || f.night : !f.daisy && allPickedUp(f),
    urgent: seconds <= 10,
    text: f.night
      ? ''
      : f.daisy
        ? shoppingClock(f.ticksLeft)
        : (f.dusk ? 'DUSK  ' : f.cave ? 'COLLAPSE  ' : 'RISING TIDE  ') +
          Math.floor(seconds / 60) +
          ':' +
          String(seconds % 60).padStart(2, '0'),
  }
}

export function guide(f: Flight) {
  const home = baseHeight(f.cave)
  const target = f.aboard === f.specs.capacity || allPickedUp(f) ? 0 : f.pickup,
    delta = target - f.x
  const destination = f.night ? 'SHAFT → ' : f.daisy ? 'DAISY → ' : f.cave ? 'CAVE → ' : 'BEACH → '
  const direction = target ? destination : f.daisy ? '← SHOPS ' : '← BASE '
  let text = direction + Math.round(Math.abs(delta) * 10) + ' m'
  if (Math.abs(delta) <= 3.6) {
    if (f.y > (target ? f.pickupY : home))
      text = 'OVER ' + (target ? (f.cave ? 'CAVE' : 'BEACH') : 'BASE')
    else text = target ? 'BOARDING' : f.aboard ? 'UNLOADING' : 'AT BASE'
  }
  if (f.y === home && Math.abs(f.x) <= 3.6 && f.aboard) text = 'UNLOADING'
  if (f.night && target && delta < -3.6) text = '← SHAFT ' + Math.round(-delta * 10) + ' m'
  if (f.night && f.x > shaft.left && f.y < 2 && !target) text = '↑ SHAFT'
  if (f.night && target && Math.abs(delta) <= 3.6 && f.y > f.pickupY)
    text = '↓ ' + Math.ceil((f.y - f.pickupY) * 10) + ' m'
  if (f.lossTimer) text = 'CIVILIAN LOST'
  else if (f.blastWarning) text = f.flash ? 'BLAST HIT' : 'BLAST WAVE'
  else if (f.flash) text = 'HIT'
  else if (f.jet.active && f.jet.x < f.x) text = '← JET'
  else if (f.tanks.some(t => t.alive && t.charge >= 0.7)) text = '⚠ TANK LOCK'
  return text
}

export function summary(f: Flight) {
  const losses = f.total - f.people.length
  const part = f.end.split(' · ')[1]
  return f.daisy
    ? f.end === 'Mission complete'
      ? 'Miss Daisy reached the shop at ' + shoppingClock(f.ticksLeft)
      : 'Miss Daisy missed the shops'
    : (part ? 'Impact · ' + part + ' / ' : '') +
        f.saved +
        ' of ' +
        f.total +
        ' rescued' +
        (losses ? ' · ' + losses + ' lost' : '')
}
