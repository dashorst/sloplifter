import { shaft } from './cave'
import type { Flight } from './game'
import { allPickedUp } from './rescue'
import { baseHeight } from './tide'

export function banner(f: Flight) {
  return '///  ' + f.mission.hud.banner
}

export function timer(f: Flight) {
  const { clock, hud } = f.mission
  return {
    hidden: !clock || (clock.kind === 'tide' && allPickedUp(f)) || f.sealed,
    urgent: Math.ceil(f.ticksLeft / 60) <= 10,
    text: hud.timer(f.ticksLeft),
  }
}

export function guide(f: Flight) {
  const { hud } = f.mission
  const home = baseHeight(f.mission)
  const target = f.aboard === f.specs.capacity || allPickedUp(f) ? 0 : f.pickup,
    delta = target - f.x
  const direction = target ? hud.destination + ' → ' : '← ' + hud.home + ' '
  let text = direction + Math.round(Math.abs(delta) * 10) + ' m'
  if (Math.abs(delta) <= 3.6) {
    if (f.y > (target ? f.pickupY : home)) text = 'OVER ' + (target ? hud.over : 'BASE')
    else text = target ? 'BOARDING' : f.aboard ? 'UNLOADING' : 'AT BASE'
  }
  if (f.y === home && Math.abs(f.x) <= 3.6 && f.aboard) text = 'UNLOADING'
  if (hud.shaft && target && delta < -3.6) text = '← SHAFT ' + Math.round(-delta * 10) + ' m'
  if (hud.shaft && f.x > shaft.left && f.y < 2 && !target) text = '↑ SHAFT'
  if (hud.shaft && target && Math.abs(delta) <= 3.6 && f.y > f.pickupY)
    text = '↓ ' + Math.ceil((f.y - f.pickupY) * 10) + ' m'
  if (f.lossTimer) text = 'CIVILIAN LOST'
  else if (f.blastWarning) text = f.flash ? 'BLAST HIT' : 'BLAST WAVE'
  else if (f.flash) text = 'HIT'
  else if (f.jet.active && f.jet.x < f.x) text = '← JET'
  else if (f.tanks.some(t => t.alive && t.charge >= 0.7)) text = '⚠ TANK LOCK'
  return text
}

export function summary(f: Flight) {
  const { client, hud } = f.mission
  const losses = f.total - f.people.length
  const part = f.end.split(' · ')[1]
  if (client)
    return f.end === 'Mission complete' ? client.arrived + hud.timer(f.ticksLeft) : client.missed
  return (
    (part ? 'Impact · ' + part + ' / ' : '') +
    f.saved +
    ' of ' +
    f.total +
    ' rescued' +
    (losses ? ' · ' + losses + ' lost' : '')
  )
}
