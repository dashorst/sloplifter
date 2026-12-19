import { harbor, gulls } from './harbor'
import { quayEdge, shoreline } from './coast'
import { wreckage } from './wreck'
import { intensity } from './quake'
import { gallery, passage } from './cave'
import { instruments } from './instruments'
import { hangar } from './hangar'
import { reward, repairCost } from './upgrades'
import { baseHeight, quayHeight, seaLevel } from './tide'
import { missions, missionActions, numberOf, missionIds, type MissionId } from './missions'
import { banner, guide, summary, timer } from './hud'
import { grotto, rockfalls, lastLight, nightGallery } from './grotto'
import { createSound } from './audio'
import { yaw } from './obstacles'
import { battlefield, damageSmoke, surf, searchlight } from './effects'
import './style.css'
import * as T from 'three'
import { initial, step, dt } from './game'
import { helicopter, island, person, buoy, storefront, lighthouseModel } from './models'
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
const city = harbor(),
  birds = gulls()
const shops = storefront()
const beacon = lighthouseModel()
base.add(city, shops, beacon)
world.add(birds.flock)

const lookout = island(true, false, true),
  tunnel = grotto(passage),
  shelter = island(false, true)
const twilight = grotto(gallery),
  drawDusk = lastLight(world)
world.add(tunnel, twilight, shelter, lookout)
const buoys = Array.from({ length: 4 }, () => buoy())
world.add(...buoys)
const people = Array.from(
  { length: Math.max(...missionIds.map(id => missions[id].passengers)) },
  () => person(),
)
const daisy = person(true)
world.add(daisy.body)
const wreck = wreckage(world, heli)
world.add(heli.body, base, house, ...people.map(p => p.body))
let f = initial(missionIds[0]),
  mode = 'intro',
  muted = false
const shop = hangar(() => {
  if (mode === 'briefing') {
    f = initial(f.mission.id, shop.specs())
    change('briefing')
  }
})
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
  if (!muted && mode === 'fly') sound ??= createSound(new AudioContext())
  sound?.setMode(!muted && mode !== 'pause', mode === 'fly')
}
el('sound').onclick = () => {
  muted = !muted
  el('sound').textContent = muted ? 'Sound off' : 'Sound on'
  volume()
}
const keys = new Set<string>()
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
function change(next: string) {
  mode = next
  keys.clear()
  volume()
  const flying = mode === 'fly'
  if (flying) {
    sampleStart = undefined
    frames = 0
    fps.textContent = '— FPS'
  }
  el('instruments').hidden = !flying
  canvas.dataset.mode = next
  panel.hidden = flying || next === 'crash'
  document.querySelector('footer')!.hidden = next !== 'pause'
  const briefingOpen = next === 'briefing'
  panel.classList.toggle('briefing', briefingOpen)
  el('hangar').hidden = flying || next === 'pause' || next === 'crash'
  el('health').hidden = briefingOpen || next === 'end'
  el('objective').hidden = !briefingOpen
  el('tide').hidden = !flying || timer(f).hidden
  el('missions').hidden = next !== 'end'
  document.querySelector('small')!.textContent =
    numberOf(f.mission.id) + ' / ' + f.mission.name.toUpperCase()
  el('front').hidden = f.mission.setting !== 'cave'
  el('pause').hidden = document.querySelector('section')!.hidden = !flying
  if (next === 'crash') return
  if (!flying) {
    panel.classList.add('overlay')
    message.hidden = false
    if (briefingOpen) {
      const info = f.mission
      document.querySelector('small')!.textContent = 'MISSION BRIEFING / ' + numberOf(info.id)
      title.style.fontSize = 'clamp(28px,6vw,64px)'
      title.textContent = info.name
      message.textContent = info.story
      el('objective').textContent = info.objective
      el('start').textContent = 'Fly now →'
      el('start').focus()
      return
    }
    title.style.fontSize = 'min(8vw,12vh)'
    title.textContent = f.end.split(' · ')[0] || 'Paused'
    message.hidden = !f.end
    if (f.end) {
      const losses = f.mission.passengers - f.people.length
      const result = reward(f.saved, f.end === 'Mission complete', losses)
      const earned = shop.award(f.mission.id, result)
      const payout =
        '+' +
        earned +
        ' credits' +
        (earned < result ? ' · ' + (result - earned) + ' already paid' : '')
      const repairs = repairCost(f.specs.maxHealth, f.armor)
      message.textContent =
        summary(f) + '   /   ' + payout + (repairs ? ' · Repairs −' + repairs + ' cr' : '')
    }
    const actions = missionActions(f.mission.id, f.end)
    el('start').textContent = actions.primary.label
    if (f.end) {
      showMissions()
      el('start').focus()
    }
  }
}
function showMissions() {
  const { alternatives } = missionActions(f.mission.id, f.end)
  el('missions').replaceChildren(
    ...alternatives.map(action => {
      const button = document.createElement('button')
      button.textContent = action.label
      button.onclick = () => start(action.id)
      return button
    }),
  )
}
showMissions()
function start(id: MissionId = f.mission.id) {
  if (mode !== 'pause' && mode !== 'briefing') {
    const replay = mode === 'end' && f.end === 'Mission complete'
    const changed = id !== f.mission.id
    f = initial(id, shop.specs())
    if (changed) backdrop()
    if (mode === 'intro' || changed || replay) {
      change('briefing')
      return
    }
  }
  change('fly')
}
el('start').onclick = () => start(missionActions(f.mission.id, f.end).primary.id)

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
  if (mode === 'crash') return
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
    updateFps(now)
    remaining += elapsed
    while (remaining >= dt) {
      const healthBefore = f.armor
      step(
        f,
        pressed('d') - pressed('a'),
        pressed('w') - pressed('s'),
        keys.has(' '),
        keys.has('f'),
        f.mission.setting === 'cave' && keys.has('v'),
      )
      // Reserve the repair bill as damage occurs so restarting or reloading cannot erase it.
      if (f.armor < healthBefore) shop.adjustCredits(-repairCost(healthBefore, f.armor))
      if (sound && !muted)
        for (const cue of f.cues) sound.play(cue, cue === 'rumble' ? intensity(f) : 0)
      remaining -= dt
      if (f.end) {
        change(f.armor === 0 ? 'crash' : 'end')
        break
      }
    }

    sound?.fly(f.vx, f.vy)
    const clock = timer(f)
    el('tide').hidden = mode !== 'fly' || clock.hidden
    el('tide').textContent = clock.text
    el('tide').classList.toggle('urgent', clock.urgent)
    el('guide').textContent = guide(f)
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
  }
  if (intro || mode === 'fly') spin += elapsed * 23
  heli.rotor.rotation.y = spin
  heli.tail.rotation.z = -spin * 2
  const m = f.mission,
    cave = m.setting === 'cave'
  const zoom = intro ? Math.min(2.45, width * 0.077) : Math.min(1, width / 10)
  heli.body.scale.setScalar(zoom)
  heli.body.position.set(
    intro ? (portrait ? 0.06 : 0.305) * width : f.x,
    intro ? (portrait ? 1.7 : 4) + Math.sin(spin * 0.065) * 0.18 : f.y,
    m.lighting === 'night' ? 7 : 0,
  )
  heli.body.rotation.set(0, intro ? -0.42 : yaw(f.facing), intro ? -0.065 : f.bank, 'ZXY')
  heli.body.visible = f.armor > 0 && (!f.flash || Math.floor(f.flash * 12) % 2 === 0 || !!f.end)
  if (wreck(f, elapsed) && mode === 'crash') change('end')
  beam(f)
  smoke(f, mode === 'fly' ? elapsed : 0)
  drawRocks(f)
  drawBattle(f, !intro)
  const level = seaLevel(f)
  drawSurf(!intro && !cave, level, spin / 23)
  base.position.y = quayHeight
  base.visible = !cave && !intro
  shops.visible = m.setting !== 'cave' && m.shops
  beacon.visible = m.setting !== 'cave' && m.lighthouse
  birds.flock.visible = !cave
  lookout.visible = cave
  house.position.x = m.pickup.x
  house.visible = !intro && !cave
  tunnel.visible = m.setting === 'cave' && m.route === passage
  twilight.visible = m.setting === 'cave' && m.route === gallery
  shelter.visible = cave
  shelter.position.set(m.pickup.x, m.pickup.y, 0)
  drawDusk(f)
  const nightBeam = drawNight(f)
  sun.intensity =
    m.lighting === 'night'
      ? 0.65
      : m.lighting === 'dusk'
        ? 2.4 - 1.6 * Math.min(1, Math.max(0, (f.x - 12) / 32))
        : 2.4
  buoys.forEach((b, i) => {
    b.visible = !intro && !cave && quayEdge + 11 * (i + 1) < shoreline(m.pickup.x)
    b.position.set(quayEdge + 11 * (i + 1), level + 0.12 * Math.sin(i + spin * 0.1), 0)
  })
  daisy.body.visible = false
  people.forEach((model, i) => {
    model.body.visible = false
    const p = m.client ? daisy : model
    const waiting = i >= f.exited + f.aboard
    const person = f.people[i]
    if (!person) return
    p.body.visible = !intro && (i < f.exited || waiting)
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
  if (mode === 'fly') updateDials(f, camera.position.x, width, nightBeam)
  renderer.render(world, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
