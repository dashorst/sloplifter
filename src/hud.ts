import { fireGuide } from './fire'
import { nearestSquad, rallyRange } from './field'
import { shaft } from './cave'
import { fleetSize, runScore, type Run, type Settlement, type Standing } from './campaign'
import { missions, numberOf } from './missions'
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
  const { hud, pickup } = f.mission
  const home = baseHeight(f.mission)
  const squad = f.mission.military ? nearestSquad(f) : undefined
  const target = f.aboard === f.specs.capacity || allPickedUp(f) ? 0 : (squad ?? pickup.x),
    delta = target - f.x
  const direction = target ? hud.destination + ' → ' : '← ' + hud.home + ' '
  let text = direction + Math.round(Math.abs(delta) * 10) + ' m'
  if (Math.abs(delta) <= 3.6) {
    if (f.y > (target ? pickup.y : home)) text = 'OVER ' + (target ? hud.over : 'BASE')
    else text = target ? 'BOARDING' : f.aboard ? 'UNLOADING' : 'AT BASE'
  }
  if (squad !== undefined && target) {
    text =
      Math.abs(delta) <= rallyRange && f.y < 3.5
        ? f.y === 0
          ? 'BOARDING'
          : 'TROOPS NEAR'
        : (delta < 0 ? '← TROOPS ' : 'TROOPS → ') + Math.round(Math.abs(delta) * 10) + ' m'
  }
  if (f.y === home && Math.abs(f.x) <= 3.6 && f.aboard) text = 'UNLOADING'
  if (hud.shaft && target && delta < -3.6) text = '← SHAFT ' + Math.round(-delta * 10) + ' m'
  if (hud.shaft && f.x > shaft.left && f.y < 2 && !target) text = '↑ SHAFT'
  if (hud.shaft && target && Math.abs(delta) <= 3.6 && f.y > pickup.y)
    text = '↓ ' + Math.ceil((f.y - pickup.y) * 10) + ' m'
  if (f.mission.fire) text = fireGuide(f) ?? text
  if (f.lossTimer) text = f.mission.military ? 'TROOPER LOST' : 'CIVILIAN LOST'
  else if (f.blastWarning) text = f.flash ? 'BLAST HIT' : 'BLAST WAVE'
  else if (f.flash) text = 'HIT'
  else if (f.jets.some(j => j.active && j.x < f.x)) text = '← JET'
  else if (f.saucers.some(u => u.alive && u.charge > 0)) text = '⚠ ALIEN LOCK'
  else if (f.tanks.some(t => t.alive && t.charge >= 0.7)) text = '⚠ TANK LOCK'
  else {
    const incoming = f.tanks.find(t => t.alive && t.approach && Math.abs(t.x - f.x) < 37)
    if (incoming) text = incoming.x < f.x ? '← TANK' : 'TANK →'
  }
  return text
}

export function summary(f: Flight) {
  const { client, hud, passengers } = f.mission
  const losses = passengers - f.people.length
  const part = f.end.split(' · ')[1]
  if (client)
    return f.end === 'Mission complete' ? client.arrived + hud.timer(f.ticksLeft) : client.missed
  return (
    (part ? 'Impact · ' + part + ' / ' : '') +
    f.saved +
    ' of ' +
    passengers +
    ' rescued' +
    (losses ? ' · ' + losses + ' lost' : '')
  )
}

export function debrief(f: Flight, s: Settlement) {
  const payout =
    '+' +
    s.earned +
    ' credits' +
    (s.earned < s.reward ? ' · ' + (s.reward - s.earned) + ' already paid' : '') +
    (s.repairs ? ' · Repairs −' + s.repairs + ' cr' : '')
  const points =
    'Score ' +
    s.points +
    (s.bonus ? ' incl. time bonus +' + s.bonus : '') +
    (s.best > s.points ? ' · Best ' + s.best : '')
  const fleet = (s.lost ? 'Helicopter lost · ' : '') + helicopters(s.helicopters) + ' left'
  return summary(f) + '   /   ' + payout + '\n' + points + '   /   ' + fleet
}

const helicopters = (n: number) => n + (n === 1 ? ' helicopter' : ' helicopters')

export const fleet = (n: number) => 'HELICOPTERS ' + n + '/' + fleetSize

export function progress(run: Run) {
  const next = missions[run.furthest]
  return (
    'Mission ' +
    numberOf(next.id) +
    ' · ' +
    next.name +
    ' · ' +
    helicopters(run.helicopters) +
    ' · Score ' +
    runScore(run) +
    ' · Started ' +
    run.started
  )
}

export function record({ entry, place }: Standing) {
  return (
    'Run score ' +
    entry.score +
    ' · ' +
    entry.missions +
    (entry.missions === 1 ? ' mission' : ' missions') +
    ' · ' +
    entry.rescued +
    ' rescued' +
    (place >= 0 ? ' · High score #' + (place + 1) : '')
  )
}
