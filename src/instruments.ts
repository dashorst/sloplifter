import type { NightBeam } from './nightLight'
import { terrainHeight } from './section'
import { routeMap } from './routeMap'
import { landingDamage, type LandingLimits, type Flight } from './game'

function dial(panel: HTMLElement, label: string, max: number) {
  const box = document.createElement('div')
  box.className = 'dial ' + label.toLowerCase()
  box.innerHTML = `
  <div>${label}</div>
  <svg viewBox="0 0 120 62" aria-hidden="true">
   <path d="M10 56 A50 50 0 0 1 110 56" fill="none" stroke="#ef544b" stroke-width="7"/>
   <path class="orange" d="M10 56 A50 50 0 0 1 110 56" fill="none" stroke="#ff9d29" stroke-width="7"/>
   <path class="safe" d="M10 56 A50 50 0 0 1 110 56" fill="none" stroke="#56edac" stroke-width="7"/>
   ${Array.from({ length: 11 }, (_, i) => `<path d="M60 12v${i % 5 ? 4 : 7}" stroke="#c5d9de" stroke-width="1.5" transform="rotate(${i * 18 - 90} 60 56)"/>`).join('')}
   <path class="needle" d="M57 56 L60 11 L63 56 Z" fill="#ffcd45"/>
   <circle cx="60" cy="56" r="4" fill="#ffcd45"/>
  </svg>
  <div><output>0</output> m/s</div>
  <div class="limit"></div>`
  panel.append(box)
  const arc = box.querySelector('.safe')!
  const needle = box.querySelector('.needle')!
  const output = box.querySelector('output')!
  const limit = box.querySelector('.limit')!
  // Expand the low-speed end so precise touchdown adjustments are visible.
  const scale = (value: number) => Math.sqrt(Math.min(value / max, 1))
  const orange = box.querySelector('.orange')!
  let previous: LandingLimits | undefined
  return (value: number, limits: LandingLimits) => {
    if (previous !== limits) {
      arc.setAttribute('stroke-dasharray', Math.PI * 50 * scale(limits.safe) + ' 200')
      orange.setAttribute('stroke-dasharray', Math.PI * 50 * scale(limits.orange) + ' 200')
      previous = limits
    }
    const damage = landingDamage(value, limits)
    const caption = damage ? '−' + damage + ' HP' : 'LAND ≤ ' + Math.round(limits.safe * 100) / 10
    if (limit.textContent !== caption) limit.textContent = caption
    needle.setAttribute('transform', 'rotate(' + (180 * scale(value) - 90) + ' 60 56)')
    const reading = (value * 10).toFixed(1)
    if (output.value !== reading) output.value = reading
    box.classList.toggle('unsafe', damage > 0)
    box.classList.toggle('red', damage === 3)
  }
}
export function instruments(panel: HTMLElement) {
  const horizontal = dial(panel, 'SPEED', 10)
  const vertical = dial(panel, 'DESCENT', 7)
  const altitude = panel.querySelector<HTMLOutputElement>('#altitude')!
  const chart = routeMap(panel.querySelector('canvas')!)
  return (f: Flight, center: number, width: number, beam?: NightBeam[]) => {
    const meters = Math.max(0, (f.y - terrainHeight(f, f.x)) * 10).toFixed(1)
    if (altitude.value !== meters) altitude.value = meters
    chart(f, center, width, beam)
    horizontal(Math.abs(f.vx), f.specs.landing.drift)
    vertical(Math.max(0, -f.vy), f.specs.landing.descent)
  }
}
