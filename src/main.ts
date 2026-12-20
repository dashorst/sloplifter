import { blocked } from './fire'
import { wildfireScene } from './wildfire'
import { harbor, gulls } from './harbor'
import { quayEdge, shoreline } from './coast'
import { wreckage } from './wreck'
import { intensity } from './quake'

import { instruments } from './instruments'
import { hangar } from './hangar'
import { onHomePad } from './refit'
import { loadout } from './upgrades'
import {
  actions,
  endRun,
  loadRun,
  loadScores,
  newRun,
  others,
  outcome,
  bill,
  recordDamage,
  saveRun,
  settle,
  type Entry,
  type Run,
  type Settlement,
  type Standing,
  type Store,
} from './campaign'
import { baseHeight, quayHeight, seaLevel } from './tide'
import {
  missions,
  numberOf,
  missionIds,
  briefingTitle,
  chapterOf,
  type MissionId,
} from './missions'
import { banner, debrief, fleet, guide, progress, record, timer } from './hud'
import { grotto, rockfalls, lastLight, nightGallery } from './grotto'
import { createSound } from './audio'
import { darkness } from './nightLight'
import { yaw } from './obstacles'
import { battlefield, damageSmoke, surf, searchlight } from './effects'
import './style.css'
import * as T from 'three'
import { initial, step, dt } from './game'
import {
  offshoreDeck,
  helicopter,
  island,
  person,
  buoy,
  storefront,
  lighthouseModel,
} from './models'
import { paint, alpine } from './sky'
const el = (id: string) => document.getElementById(id)!
const updateDials = instruments(el('instruments'))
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
const drawNight = nightGallery(world)
const drawRocks = rockfalls(world)
const drawFire = wildfireScene(world)
const drawBattle = battlefield(world)
const beam = searchlight(world)
const smoke = damageSmoke(world)
const drawSurf = surf(world)
const sun = new T.DirectionalLight(0xffebc3, 2.4)
sun.position.set(6, 10, 5)
world.add(sun, new T.HemisphereLight(0xfffaff, 0x9397bb, 1.85))
const civilian = helicopter(),
  transport = helicopter(true),
  base = island(true),
  cabin = island(false, false, false, true),
  house = island(false)
const rig = offshoreDeck(true),
  ship = offshoreDeck(false)
world.add(rig, ship, cabin)
const city = harbor(),
  airbase = harbor(true),
  birds = gulls()
const shops = storefront()
const beacon = lighthouseModel()
base.add(airbase, city, shops, beacon)
world.add(birds.flock)

const lookout = island(true, false, true),
  shelter = island(false, true)
const tunnels = new Map<number[][], ReturnType<typeof grotto>>()
const drawDusk = lastLight(world)
world.add(shelter, lookout)
const buoys = Array.from({ length: 4 }, () => buoy())
world.add(...buoys)
const people = Array.from(
  { length: Math.max(...missionIds.map(id => missions[id].passengers)) },
  () => person(),
)
const troopers = people.map(() => person(false, true))
world.add(...troopers.map(p => p.body))
const daisy = person(true)
world.add(daisy.body)
const civilianWreck = wreckage(world, civilian)
const militaryWreck = wreckage(world, transport)
world.add(civilian.body, transport.body, base, house, ...people.map(p => p.body))

type Debrief = { kind: 'end'; run: Run; result: Settlement }
type Over = { kind: 'over'; result: Settlement; standing: Standing }
type Mode =
  | { kind: 'title'; saved: Run | undefined; confirming: boolean }
  | { kind: 'briefing'; run: Run }
  | { kind: 'fly'; run: Run }
  | { kind: 'pause'; run: Run }
  // The hangar dialog is open over a flight paused on the home pad.
  | { kind: 'refit'; run: Run }
  | { kind: 'crash'; after: Debrief | Over }
  | Debrief
  | Over
type Shown = Exclude<Mode, { kind: 'fly' } | { kind: 'refit' } | { kind: 'crash' }>
type Choice = { chapter?: string; label: string; act: () => void }
type Screen = {
  kicker: string
  title: string
  message: string
  objective?: string
  primary: Choice
  choices: Choice[]
  scores?: { table: Entry[]; place: number }
}

const store: Store = {
  getItem: key => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: key => localStorage.removeItem(key),
}
function today() {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map(n => String(n).padStart(2, '0'))
    .join('-')
}
let f = initial(missionIds[0]),
  mode: Mode = { kind: 'title', saved: loadRun(store, today()), confirming: false },
  muted = false,
  screen: Screen | undefined
const shop = hangar(
  () => ('run' in mode ? mode.run : undefined),
  () => (mode.kind === 'refit' ? f : undefined),
  () => f.specs.armed,
  () => {
    if (!('run' in mode)) return
    save(mode.run)
    if (mode.kind === 'briefing') brief(mode.run, f.mission.id)
    if (mode.kind === 'refit') updateInstruments()
  },
)
function save(run: Run) {
  shop.refresh(saveRun(store, run))
}
let width = 0,
  height = 0
function backdrop() {
  const draw = f.mission.setting === 'cave' ? alpine : paint
  draw(el('sky') as HTMLCanvasElement, f.mission.lighting === 'night')
  document.querySelector('strong')!.textContent = banner(f)
}
function resize() {
  backdrop()
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.setSize(innerWidth, innerHeight, false)
  fitCamera()
}
function fitCamera() {
  const panel = el('instruments')
  const reserved = panel.hidden ? 0 : 1 - panel.getBoundingClientRect().top / innerHeight
  height = 22 / (1 - Math.min(0.45, reserved))
  width = (height * innerWidth) / innerHeight
  Object.assign(camera, {
    left: -width / 2,
    right: width / 2,
    top: 11,
    bottom: 11 - height,
    near: 0.1,
    far: 120,
  })
  camera.updateProjectionMatrix()
}
new ResizeObserver(fitCamera).observe(el('instruments'))
resize()
window.addEventListener('resize', resize)

let sound: ReturnType<typeof createSound> | undefined
function volume() {
  if (!muted && mode.kind === 'fly') sound ??= createSound(new AudioContext())
  sound?.setMode(!muted && mode.kind !== 'pause' && mode.kind !== 'refit', mode.kind === 'fly')
}
el('sound').onclick = () => {
  muted = !muted
  el('sound').textContent = muted ? 'Sound off' : 'Sound on'
  volume()
}
const keys = new Set<string>()
// Short taps can start and end between two simulation ticks.
const taps = new Set<string>()
function press(k: string) {
  keys.add(k)
  if (k === 'b' || k === 'f') taps.add(k)
}
const fps = el('fps')
let sampleStart: number | undefined,
  frames = 0
function updateFps(now: number) {
  if (sampleStart === undefined) {
    sampleStart = now
    return
  }
  frames++
  const duration = now - sampleStart
  if (duration < 500) return
  fps.textContent = Math.round((frames * 1000) / duration) + ' FPS'
  sampleStart = now
  frames = 0
}
function change(next: Mode) {
  mode = next
  keys.clear()
  taps.clear()
  volume()
  const { kind } = next
  const flying = kind === 'fly',
    cockpit = flying || kind === 'refit'
  if (flying) {
    sampleStart = undefined
    frames = 0
    fps.textContent = '— FPS'
  }
  el('instruments').hidden = !cockpit
  canvas.dataset.mode = kind
  panel.hidden = cockpit || kind === 'crash'
  document.querySelector('footer')!.hidden = kind !== 'pause'
  const briefingOpen = kind === 'briefing'
  panel.classList.toggle('briefing', briefingOpen)
  panel.classList.toggle('overlay', kind !== 'title' || next.confirming)
  el('hangar').hidden = !('run' in next) || kind === 'pause' || (flying && !onHomePad(f))
  if (flying) el('hangar').setAttribute('aria-keyshortcuts', 'H')
  else el('hangar').removeAttribute('aria-keyshortcuts')
  shop.refresh()
  const helicopters = helicoptersIn(next)
  el('fleet').hidden = helicopters === undefined
  el('fleet').textContent = fleet(helicopters ?? 0)
  el('health').hidden = !cockpit
  el('objective').hidden = !briefingOpen
  el('tide').hidden = !cockpit || timer(f).hidden
  document.querySelectorAll<HTMLElement>('[data-weapon]').forEach(control => {
    control.hidden = !f.specs.armed
  })
  el('tank').hidden = !cockpit || !f.mission.fire?.required
  el('water').hidden = !f.mission.fire?.required
  el('boost').hidden = !flying || !f.specs.boost
  el('front').hidden = f.mission.setting !== 'cave'
  el('pause').hidden = document.querySelector('section')!.hidden = !flying
  if (cockpit || kind === 'crash') return
  show(next)
}
function helicoptersIn(m: Mode): number | undefined {
  if (m.kind === 'title') return undefined
  if (m.kind === 'crash') return helicoptersIn(m.after)
  return 'run' in m ? m.run.helicopters : m.result.helicopters
}
function screenFor(m: Shown): Screen {
  const kicker = numberOf(f.mission.id) + ' / ' + f.mission.name.toUpperCase()
  switch (m.kind) {
    case 'title': {
      const { saved } = m
      const begin = { label: saved ? 'Erase and start →' : 'New game →', act: newGame }
      if (m.confirming && saved)
        return {
          kicker: 'NEW GAME',
          title: 'Start over?',
          message:
            'Your saved run is erased and not entered in the high scores. ' + progress(saved),
          primary: begin,
          choices: [{ label: 'Keep my run', act: () => change({ ...m, confirming: false }) }],
        }
      return {
        kicker: saved
          ? 'SAVED RUN / ' +
            numberOf(saved.furthest) +
            ' ' +
            missions[saved.furthest].name.toUpperCase()
          : 'COASTAL RESCUE CAMPAIGN',
        title: 'Sloplifter',
        message: saved
          ? progress(saved)
          : 'Fly every rescue in order with three helicopters. Lose all three and the run is over.',
        primary: saved ? { label: 'Continue →', act: () => brief(saved, saved.furthest) } : begin,
        choices: saved
          ? [{ label: 'New game', act: () => change({ ...m, confirming: true }) }]
          : [],
        scores: { table: loadScores(store), place: -1 },
      }
    }
    case 'briefing':
      return {
        kicker: briefingTitle(f.mission.id),
        title: f.mission.name,
        message: f.mission.story,
        objective: f.mission.objective,
        primary: { label: 'Fly now →', act: () => change({ kind: 'fly', run: m.run }) },
        choices: others(m.run, f.mission.id).map(o => ({
          chapter: chapterOf(o.id).name,
          label: o.label,
          act: () => brief(m.run, o.id),
        })),
      }
    case 'pause':
      return {
        kicker,
        title: 'Paused',
        message: '',
        primary: { label: 'Resume →', act: () => change({ kind: 'fly', run: m.run }) },
        choices: [],
      }
    case 'end': {
      const { primary, alternatives } = actions(m.run, f.mission.id, f.end)
      return {
        kicker,
        title: f.end.split(' · ')[0],
        message: debrief(f, m.result),
        primary: {
          label: primary.label,
          act: primary.id === f.mission.id ? () => retry(m.run) : () => brief(m.run, primary.id),
        },
        choices: alternatives.map(a => ({
          chapter: chapterOf(a.id).name,
          label: a.label,
          act: () => brief(m.run, a.id),
        })),
      }
    }
    case 'over':
      return {
        kicker,
        title: m.standing.entry.won ? 'Campaign complete' : 'Game over',
        message: debrief(f, m.result) + '\n' + record(m.standing),
        primary: { label: 'New game →', act: newGame },
        choices: [],
        scores: m.standing,
      }
  }
}
function show(m: Shown) {
  screen = screenFor(m)
  document.querySelector('small')!.textContent = screen.kicker
  title.style.fontSize =
    m.kind === 'title' ? '' : m.kind === 'briefing' ? 'clamp(28px,6vw,64px)' : 'min(8vw,12vh)'
  title.textContent = screen.title
  message.hidden = !screen.message
  message.textContent = screen.message
  el('objective').textContent = screen.objective ?? ''
  el('start').textContent = screen.primary.label
  el('missions').hidden = !screen.choices.length
  const choices = screen.choices
  el('missions').replaceChildren(
    ...choices.flatMap((choice, i) => {
      const button = document.createElement('button')
      button.textContent = choice.label
      button.onclick = choice.act
      if (choices.length > 7 && choice.chapter && choice.chapter !== choices[i - 1]?.chapter) {
        const heading = document.createElement('div')
        heading.textContent = choice.chapter
        return [heading, button] as HTMLElement[]
      }
      return [button]
    }),
  )
  const scores = el('scores')
  scores.hidden = !screen.scores?.table.length
  scores.querySelector('tbody')!.replaceChildren(
    ...(screen.scores?.table ?? []).map((entry, i) => {
      const row = document.createElement('tr')
      row.classList.toggle('latest', i === screen?.scores?.place)
      for (const cell of [
        String(i + 1),
        String(entry.score),
        String(entry.missions),
        String(entry.rescued),
        entry.won ? 'Won' : 'Lost',
        entry.date,
      ]) {
        const td = document.createElement('td')
        td.textContent = cell
        row.append(td)
      }
      return row
    }),
  )
  el('start').focus()
}
function newGame() {
  const run = newRun(today())
  save(run)
  brief(run, run.furthest)
}
// Starts a fresh flight without the ticks left over from the last one.
// A restart abandons the flight in progress, so its unrepaired damage is billed here.
function load(run: Run, id: MissionId) {
  if (bill(run)) save(run)
  f = initial(id, loadout(run.active))
  remaining = 0
}
function brief(run: Run, id: MissionId) {
  load(run, id)
  backdrop()
  change({ kind: 'briefing', run })
}
function retry(run: Run) {
  load(run, f.mission.id)
  change({ kind: 'fly', run })
}
// Settles the flight the moment it ends, so a reload cannot undo a crash or a payout.
function land(run: Run) {
  const result = settle(run, outcome(f))
  let after: Debrief | Over
  if (result.status === 'running') {
    save(run)
    after = { kind: 'end', run, result }
  } else {
    const standing = endRun(store, run, result.status === 'won', today())
    after = { kind: 'over', result, standing }
  }
  change(f.armor === 0 ? { kind: 'crash', after } : after)
}
change(mode)
el('start').onclick = () => screen?.primary.act()

function pause() {
  if (mode.kind === 'fly') change({ kind: 'pause', run: mode.run })
}
// Mid-flight the hangar opens only on the home pad, and it holds the flight until closed.
function openHangar() {
  if (mode.kind !== 'fly') shop.show()
  else if (onHomePad(f)) {
    remaining = 0
    change({ kind: 'refit', run: mode.run })
    shop.show()
  }
}
el('hangar').onclick = openHangar
shop.dialog.addEventListener('close', () => {
  if (mode.kind === 'refit') change({ kind: 'fly', run: mode.run })
})
el('pause').onclick = pause
window.onblur = pause
document.onvisibilitychange = () => {
  if (document.hidden) pause()
}
const key = (e: KeyboardEvent) =>
  ({ ArrowLeft: 'a', ArrowRight: 'd', ArrowUp: 'w', ArrowDown: 's' })[e.key] || e.key.toLowerCase()
window.onkeydown = e => {
  if (e.repeat || shop.dialog.open) return
  const k = key(e),
    shortcut = !e.metaKey && !e.ctrlKey && !e.altKey
  if (k === 'm' && shortcut) {
    el('sound').click()
    return
  }
  if (mode.kind === 'title' || mode.kind === 'crash' || mode.kind === 'over') return
  const { run } = mode
  const focused = document.activeElement
  const otherButton = focused instanceof HTMLButtonElement && focused !== el('start')
  if (mode.kind === 'briefing' && shortcut && (k === 'escape' || (k === ' ' && !otherButton))) {
    e.preventDefault()
    change({ kind: 'fly', run })
    return
  }
  if (mode.kind === 'fly' && k === ' ') e.preventDefault()
  if (shortcut && k === 'p' && mode.kind === 'fly') pause()
  else if (shortcut && k === 'p' && mode.kind === 'pause') change({ kind: 'fly', run })
  else if (shortcut && k === 'r') retry(run)
  else if (shortcut && k === 'h' && mode.kind === 'fly') openHangar()
  else if (mode.kind === 'fly') press(k)
}
window.onkeyup = e => {
  keys.delete(key(e))
}
document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(b => {
  b.onpointerdown = e => {
    b.setPointerCapture(e.pointerId)
    press(b.dataset.key!)
  }
  b.onlostpointercapture = () => keys.delete(b.dataset.key!)
})
let last = 0,
  remaining = 0,
  spin = 0
const pressed = (k: string) => Number(keys.has(k))
// Runs the fixed-step simulation and reports whether the flight is still going.
function simulate(run: Run) {
  while (remaining >= dt) {
    const healthBefore = f.armor
    step(
      f,
      pressed('d') - pressed('a'),
      pressed('w') - pressed('s'),
      keys.has(' '),
      taps.has('f') || keys.has('f'),
      f.mission.setting === 'cave' && keys.has('v'),
      taps.has('b') || keys.has('b'),
    )
    taps.clear()
    if (f.armor < healthBefore) {
      recordDamage(run, f)
      save(run)
    }
    if (sound && !muted)
      for (const cue of f.cues) sound.play(cue, cue === 'rumble' ? intensity(f) : 0)
    remaining -= dt
    if (f.end) {
      land(run)
      return false
    }
  }
  return true
}
function updateInstruments() {
  sound?.fly(f.vx, f.vy)
  const clock = timer(f)
  el('tide').hidden = clock.hidden
  el('tide').textContent = clock.text
  el('tide').classList.toggle('urgent', clock.urgent)
  const boost = el('boost')
  boost.textContent = f.boost.ticks
    ? 'BOOSTING'
    : f.boost.cooldown
      ? 'Boost · ' + Math.ceil(f.boost.cooldown / 60) + 's'
      : 'Boost (B)'
  boost.classList.toggle('recharging', !!f.boost.cooldown)
  el('guide').textContent = guide(f)
  if (f.mission.fire?.required) {
    el('water').textContent = f.fire.fill === 60 ? 'Drop' : 'Water'
    const left = f.fire.fronts.filter(front => !front.out).length
    el('tank').textContent = left
      ? 'WATER ' + Math.round((100 * f.fire.fill) / 60) + '% · FIRES ' + left
      : 'PATH CLEAR'
  }
  const health = f.armor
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
  el('aboard').textContent = f.aboard + '/' + f.specs.capacity
  el('safe').textContent = f.saved + '/' + f.people.length
  el('hangar').hidden = !onHomePad(f)
}
function frame(now: number) {
  const elapsed = Math.min(0.1, (now - last) / 1000)
  last = now
  const intro = mode.kind === 'title',
    portrait = width < 22
  if (mode.kind === 'fly') {
    updateFps(now)
    remaining += elapsed
    if (simulate(mode.run)) updateInstruments()
  }
  if (intro || mode.kind === 'fly') spin += elapsed * 23
  const heli = f.specs.armed ? transport : civilian
  civilian.body.visible = transport.body.visible = false
  heli.rotor.rotation.y = spin
  heli.tail.rotation.z = -spin * 2
  const m = f.mission,
    cave = m.setting === 'cave'
  const zoom = intro ? Math.min(2.45, width * 0.077) : Math.min(1, width / 10)
  heli.body.scale.setScalar(zoom)
  heli.body.position.set(
    intro ? (portrait ? 0.06 : 0.305) * width : f.x,
    intro ? (portrait ? 1.7 : 4) + Math.sin(spin * 0.065) * 0.18 : f.y,
    m.dark === undefined ? 0 : 7,
  )
  heli.body.rotation.set(0, intro ? -0.42 : yaw(f.facing), intro ? -0.065 : f.bank, 'ZXY')
  heli.body.visible = f.armor > 0 && (!f.flash || Math.floor(f.flash * 12) % 2 === 0 || !!f.end)
  const civilDone = civilianWreck(f, elapsed)
  const militaryDone = militaryWreck(f, elapsed)
  if ((civilDone || militaryDone) && mode.kind === 'crash') change(mode.after)
  beam(f)
  smoke(f, mode.kind === 'fly' ? elapsed : 0)
  drawRocks(f)
  drawBattle(f, !intro)
  drawFire(f, spin / 23)
  const level = seaLevel(f)
  drawSurf(!intro && !cave && !m.military && !m.fire, level, spin / 23)
  base.position.y = quayHeight
  base.visible = !cave && !intro
  city.visible = !m.military
  airbase.visible = !!m.military
  shops.visible = m.setting !== 'cave' && m.shops
  beacon.visible = m.setting !== 'cave' && m.lighthouse
  birds.flock.visible = !cave
  lookout.visible = cave
  house.position.x = m.pickup.x
  cabin.visible = !!m.fire
  cabin.position.x = m.pickup.x
  house.visible = !intro && !cave && !m.military && !m.offshore && !m.fire
  rig.visible = m.offshore === 'rig'
  ship.visible = m.offshore === 'ship'
  rig.position.set(m.pickup.x, m.pickup.y, 0)
  rig.scale.x = m.rig?.side ?? 1
  ship.position.x = m.pickup.x
  if (m.setting === 'cave' && !tunnels.has(m.route)) {
    const tunnel = grotto(m.route)
    world.add(tunnel)
    tunnels.set(m.route, tunnel)
  }
  for (const [route, tunnel] of tunnels) tunnel.visible = m.setting === 'cave' && route === m.route
  shelter.visible = cave
  shelter.position.set(m.pickup.x, m.pickup.y, 0)
  drawDusk(f)
  const nightBeam = drawNight(f)
  const daylight =
    m.lighting === 'dusk' ? 2.4 - 1.6 * Math.min(1, Math.max(0, (f.x - 12) / 32)) : 2.4
  sun.intensity = m.lighting === 'night' ? 0.65 : daylight + (0.65 - daylight) * darkness(m, f.x)
  buoys.forEach((b, i) => {
    b.visible =
      !intro && !cave && !m.military && !m.fire && quayEdge + 11 * (i + 1) < shoreline(m.pickup.x)
    b.position.set(quayEdge + 11 * (i + 1), level + 0.12 * Math.sin(i + spin * 0.1), 0)
  })
  daisy.body.visible = false
  people.forEach((model, i) => {
    model.body.visible = false
    troopers[i].body.visible = false
    const p = m.client ? daisy : m.military ? troopers[i] : model
    const waiting = i >= f.exited + f.aboard
    const person = f.people[i]
    if (!person) return
    p.body.visible = !intro && (i < f.exited || (waiting && !blocked(f)))
    p.body.position.set(person.x, 0, 1.8 + i * 0.04)
    p.pose(person.stride, person.walking, waiting)
    p.body.position.y += waiting ? m.pickup.y : baseHeight(m)
  })
  // Keep both the cabin and the walkers in frame on narrow screens.
  const escort = f.exited > 0 && f.y === baseHeight(m) && Math.abs(f.x) <= 3.6
  const focus = escort ? Math.max(0, 8 + f.x - width / 2) : 0
  const lookAhead = cave
    ? Math.min(3, width * 0.1) * Math.max(0, 1 - f.x / 22)
    : escort
      ? 0
      : Math.min(width * 0.21, Math.max(0, 10 - width / 2)) * f.facing
  const shaftView = cave && m.shaft ? Math.max(0, Math.min(1, (f.x - 25) / 8, (55 - f.x) / 8)) : 0
  const cameraY = 6 + Math.max(0, f.y - 8) * 0.29 + Math.min(0, f.y) - shaftView * 2.6
  camera.position.set(intro ? 0 : f.x + lookAhead - Math.min(width * 0.28, focus), cameraY, 50)
  if (f.shake && !f.sealed) {
    const amplitude = (0.075 + 0.19 * intensity(f)) * Math.min(1, f.shake / 15)
    camera.position.x += amplitude * Math.sin(f.shake * 0.82)
    camera.position.y += amplitude * 0.75 * Math.sin(f.shake * 1.17)
  }
  if (!cave) birds.animate(spin / 23, camera.position.x, width)
  if (mode.kind === 'fly' || mode.kind === 'refit')
    updateDials(f, camera.position.x, width, nightBeam)
  renderer.render(world, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
