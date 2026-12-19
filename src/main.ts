import { hangar } from './hangar'
import { reward } from './upgrades'
import { rescueSeconds, floodFailure, baseHeight, seaLevel } from './tide'
import { briefing, missionActions } from './missions'
import { grotto } from './grotto'
import { islanders } from './combat'
import { createSound } from './audio'
import { yaw, pads } from './obstacles'
import { battlefield, damageSmoke, surf, searchlight } from './effects'
import './style.css'
import * as T from 'three'
import { initial, step, dt } from './game'
import { helicopter, island, person, buoy } from './models'
import { paint, alpine } from './sky'
const el = (id: string) => document.getElementById(id)!
const panel = document.querySelector('main')!,
  title = document.querySelector('h1')!,
  message = document.querySelector('p')!
const canvas = el('scene') as HTMLCanvasElement
if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) {
  panel.textContent = 'WebGL 2 is unavailable. Enable hardware acceleration or try a newer browser.'
  throw Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
const world = new T.Scene(),
  camera = new T.OrthographicCamera()
const drawBattle = battlefield(world)
const beam = searchlight(world)
const smoke = damageSmoke(world)
const drawSurf = surf(world)
const sun = new T.DirectionalLight(0xffebc3, 2.4)
sun.position.set(6, 10, 5)
world.add(sun, new T.HemisphereLight(0xfffaff, 0x9397bb, 1.85))
const heli = helicopter(),
  base = island(true),
  house = island(false)
house.position.x = pads[1]
const lookout = island(true, false, true),
  cave = grotto(),
  shelter = island(false, true)
shelter.position.x = pads[1]
world.add(cave, shelter, lookout)
const buoys = [buoy(), buoy(), buoy()]
world.add(...buoys)
const people = islanders.map(() => person())
world.add(heli.body, base, house, ...people.map(p => p.body))
let f = initial(),
  mode = 'intro',
  muted = false
const shop = hangar(() => {
  if (mode === 'briefing') {
    f = initial(f.cave, shop.specs())
    change('briefing')
  }
})
let width = 0,
  height = 0
function backdrop() {
  const draw = f.cave ? alpine : paint
  draw(el('sky') as HTMLCanvasElement)
  document.querySelector('strong')!.textContent = f.cave
    ? '///  ALPINE RESCUE'
    : '///  COASTAL RESCUE'
}
function resize() {
  backdrop()
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight, false)
  height = 22
  width = (height * innerWidth) / innerHeight
  Object.assign(camera, {
    left: -width / 2,
    right: width / 2,
    top: 11,
    bottom: -11,
    near: 0.1,
    far: 120,
  })
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)

let sound: ReturnType<typeof createSound> | undefined
function volume() {
  if (!muted && mode === 'fly') sound ??= createSound(new AudioContext())
  sound?.setMode(!muted && mode !== 'pause', mode === 'fly')
}
el('sound').onclick = () => {
  muted = !muted
  el('sound').textContent = muted ? 'Sound off' : 'Sound on'
  volume()
}
const keys = new Set<string>()
function change(next: string) {
  mode = next
  keys.clear()
  volume()
  const flying = mode === 'fly'
  panel.hidden = flying
  const briefingOpen = next === 'briefing'
  panel.classList.toggle('briefing', briefingOpen)
  el('hangar').hidden = flying || next === 'pause'
  el('health').hidden = el('counts').hidden = briefingOpen || next === 'end'
  el('objective').hidden = !briefingOpen
  el('tide').hidden = !flying || f.cave || f.aboard + f.exited === 3
  el('caves').hidden = next === 'pause' || briefingOpen
  document.querySelector('small')!.textContent = f.cave ? '02 / HIGH PASS' : '01 / RISING TIDE'
  el('pause').hidden = el('guide').hidden = document.querySelector('section')!.hidden = !flying
  if (!flying) {
    panel.classList.add('overlay')
    if (briefingOpen) {
      const info = briefing(f.cave, rescueSeconds)
      document.querySelector('small')!.textContent = 'MISSION BRIEFING / 0' + (f.cave ? 2 : 1)
      title.style.fontSize = 'clamp(28px,6vw,64px)'
      title.textContent = info.name
      message.textContent = info.story
      const trips = Math.ceil(3 / f.specs.capacity)
      el('objective').textContent =
        info.objective +
        ' ' +
        f.specs.capacity +
        (f.specs.capacity === 1 ? ' seat' : ' seats') +
        ' · ' +
        trips +
        (trips === 1 ? ' trip' : ' trips')
      el('start').textContent = 'Fly now →'
      el('start').focus()
      return
    }
    title.style.fontSize = 'min(8vw,12vh)'
    title.textContent = f.end.split(' · ')[0] || 'Paused'
    message.textContent =
      f.end === floodFailure
        ? 'The tide reached the islanders. Get all three aboard before the beach floods.'
        : f.end === 'Bomb blast'
          ? 'Your own bomb destroyed the helicopter. Drop from higher up.'
          : f.casualty >= 0
            ? 'An islander was killed by friendly fire. Keep fire clear of the pickup pad.'
            : f.end === 'Midair collision'
              ? 'Climb or dive away from the red flight path.'
              : f.end.includes(' · ')
                ? 'Impact with the ' + f.end.split(' · ')[1] + '. Keep clear of the scenery.'
                : f.saved === 3
                  ? 'All three are safe.'
                  : f.end === 'Shot down' || f.end === 'Collision'
                    ? 'Dodge the red line or drop bombs from above.'
                    : f.end
                      ? 'Slow down over the yellow pad before landing.'
                      : 'Release controls to hover.'
    if (f.end) {
      const earned = reward(f.saved, f.end === 'Mission complete')
      message.textContent += '  +' + earned + ' credits'
    }
    const actions = missionActions(f.cave, f.end)
    el('start').textContent = actions.primary.label
    el('caves').textContent = actions.secondary.label
    if (f.end) el('start').focus()
  }
}
function start(cave = f.cave) {
  if (mode !== 'pause' && mode !== 'briefing') {
    const replay = mode === 'end' && f.end === 'Mission complete'
    const changed = cave !== f.cave
    f = initial(cave, shop.specs())
    if (changed) backdrop()
    if (mode === 'intro' || changed || replay) {
      change('briefing')
      return
    }
  }
  change('fly')
}
el('start').onclick = () => start(missionActions(f.cave, f.end).primary.cave)
el('caves').onclick = () => start(missionActions(f.cave, f.end).secondary.cave)
el('pause').onclick = () => change('pause')
window.onblur = () => {
  if (mode === 'fly') change('pause')
}
document.onvisibilitychange = () => {
  if (document.hidden && mode === 'fly') change('pause')
}
const key = (e: KeyboardEvent) =>
  ({ ArrowLeft: 'a', ArrowRight: 'd', ArrowUp: 'w', ArrowDown: 's' })[e.key] || e.key.toLowerCase()
window.onkeydown = e => {
  if (e.repeat || shop.dialog.open) return
  const k = key(e)
  if (k === 'm' && !e.metaKey && !e.ctrlKey && !e.altKey) {
    el('sound').click()
    return
  }
  if (mode === 'briefing' && [' ', 'escape'].includes(k)) {
    e.preventDefault()
    start()
    return
  }
  if (mode === 'fly' && k === ' ') e.preventDefault()
  if (k === 'p' && mode === 'fly') change('pause')
  else if (k === 'p' && mode === 'pause') start()
  else if (k === 'r') {
    mode = 'restart'
    start()
  } else if (mode === 'fly') keys.add(k)
}
window.onkeyup = e => keys.delete(key(e))
document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(b => {
  b.onpointerdown = e => {
    b.setPointerCapture(e.pointerId)
    keys.add(b.dataset.key!)
  }
  b.onlostpointercapture = () => keys.delete(b.dataset.key!)
})
let last = 0,
  remaining = 0,
  spin = 0
const pressed = (k: string) => Number(keys.has(k))
function frame(now: number) {
  const elapsed = Math.min(0.1, (now - last) / 1000)
  last = now
  const intro = mode === 'intro',
    portrait = width < 22
  if (mode === 'fly') {
    remaining += elapsed
    while (remaining >= dt) {
      step(
        f,
        pressed('d') - pressed('a'),
        pressed('w') - pressed('s'),
        keys.has(' '),
        keys.has('f'),
      )
      if (f.cues.includes('safe')) {
        shop.award(reward(f.cues.filter(c => c === 'safe').length, f.end === 'Mission complete'))
      }
      if (sound && !muted) for (const cue of f.cues) sound.play(cue)
      remaining -= dt
      if (f.end) {
        change('end')
        break
      }
    }

    sound?.fly(f.vx, f.vy)
    const seconds = Math.ceil(f.ticksLeft / 60)
    el('tide').hidden = mode !== 'fly' || f.cave || f.aboard + f.exited === 3
    el('tide').textContent =
      'RISING TIDE  ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    el('tide').classList.toggle('urgent', seconds <= 10)
    const home = baseHeight(f.cave)
    const target = f.aboard === f.specs.capacity || f.aboard + f.exited === 3 ? 0 : 48,
      delta = target - f.x
    const destination = f.cave ? 'CAVE → ' : 'BEACH → '
    const altitude = f.y - (target ? 0 : home)
    const direction = target ? destination : '← BASE '
    const hint =
      Math.abs(delta) > 3.6
        ? direction + Math.round(Math.abs(delta) * 10) + ' m'
        : altitude > 0
          ? '↓ LAND SLOWLY'
          : target
            ? 'BOARDING'
            : 'UNLOADING'
    el('guide').textContent =
      f.exited === 3
        ? 'WALKING TO SAFETY'
        : f.y === home && Math.abs(f.x) <= 3.6 && !f.aboard
          ? '↑ LIFT OFF   /   ' + destination
          : hint
    if (f.y === 0 && Math.abs(f.x - 48) <= 3.6 && target === 0)
      el('guide').textContent = '← RETURN TO BASE'
    if (f.y === home && Math.abs(f.x) <= 3.6 && f.aboard) el('guide').textContent = 'UNLOADING'
    if (f.blastWarning)
      el('guide').textContent = f.flash ? 'BLAST HIT  /  HEALTH ' + f.armor : 'BLAST WAVE'
    else if (f.flash) el('guide').textContent = 'HIT  /  HEALTH ' + f.armor
    else if (f.jet.active && f.jet.x < f.x) el('guide').textContent = '← JET   /   CLIMB OR DIVE'
    else if (f.tanks.some(t => t.alive && t.charge >= 0.7))
      el('guide').textContent = '⚠ MOVE  /  TANK LOCK'
    else if (altitude > 0 && Math.abs(delta) <= 3.6) {
      el('guide').textContent =
        Math.abs(f.vx) > 6
          ? 'BRAKE'
          : f.vy < -5
            ? 'EASE UP'
            : '↓ LAND  /  ' + Math.ceil(altitude * 10) + ' m'
    }
    const health =
      f.end && f.end !== floodFailure && f.end !== 'Mission complete' && f.casualty < 0
        ? 0
        : f.armor
    if (
      el('health').getAttribute('aria-valuenow') !== String(health) ||
      el('health').getAttribute('aria-valuemax') !== String(f.specs.maxHealth)
    ) {
      el('health').setAttribute('aria-valuemax', String(f.specs.maxHealth))
      document.querySelector('.segments')!.replaceChildren(
        ...Array.from({ length: f.specs.maxHealth }, (_, i) => {
          const segment = document.createElement('span')
          if (i >= health) segment.style.background = '#465967'
          return segment
        }),
      )
      el('health').setAttribute('aria-valuenow', String(health))
      el('hp').textContent = health + '/' + f.specs.maxHealth
    }
    el('counts').textContent =
      'ABOARD ' + f.aboard + '/' + f.specs.capacity + '   SAFE ' + f.saved + '/3'
  }
  if (intro || mode === 'fly') spin += elapsed * 23
  heli.rotor.rotation.y = spin
  heli.tail.rotation.z = -spin * 2
  const zoom = intro ? Math.min(2.45, width * 0.086) : Math.min(1, width / 10)
  heli.body.scale.setScalar(zoom)
  heli.body.position.set(
    intro ? (portrait ? 0.06 : 0.255) * width : f.x,
    intro ? (portrait ? 1.7 : 4) + Math.sin(spin * 0.065) * 0.18 : f.y,
    0,
  )
  heli.body.rotation.set(0, intro ? -0.42 : yaw(f.facing), intro ? -0.065 : f.bank, 'ZXY')
  heli.body.visible = !f.flash || Math.floor(f.flash * 12) % 2 === 0 || !!f.end
  beam(f)
  smoke(f, mode === 'fly' ? elapsed : 0)
  drawBattle(f, !intro)
  const level = seaLevel(f.ticksLeft)
  drawSurf(!intro && !f.cave, level, spin / 23)
  base.position.set(intro ? width * 0.08 + 4 : 0, intro ? -2.6 : baseHeight(f.cave), 0)
  base.visible = !f.cave && (!intro || !portrait)
  lookout.visible = f.cave
  house.visible = !intro && !f.cave
  cave.visible = shelter.visible = f.cave
  buoys.forEach((b, i) => {
    b.visible = !intro && !f.cave
    b.position.set(12 * (i + 1), level + 0.12 * Math.sin(i + spin * 0.1), 0)
  })
  people.forEach((p, i) => {
    const waiting = i >= f.exited + f.aboard
    const person = f.people[i]
    p.body.visible = !intro && i !== f.casualty && (i < f.exited || waiting)
    p.body.position.set(person.x, 0, 1.8 + i * 0.04)
    p.pose(person.stride, person.walking, waiting)
    if (!waiting) p.body.position.y += baseHeight(f.cave)
  })
  // Keep both the cabin and the walkers in frame on narrow screens.
  const escort = f.exited > 0 && f.y === baseHeight(f.cave) && Math.abs(f.x) <= 3.6
  const focus = escort ? Math.max(0, 8 + f.x - width / 2) : 0
  const lookAhead = f.cave ? Math.min(3, width * 0.1) * Math.max(0, 1 - f.x / 22) : 0
  camera.position.set(
    intro ? 0 : f.x + lookAhead - Math.min(width * 0.28, focus),
    6 + Math.max(0, f.y - 8) * 0.29,
    50,
  )
  renderer.render(world, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
