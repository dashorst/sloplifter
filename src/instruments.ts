import { terrainHeight } from './tide'
import { routeMap } from './routeMap'
import { landingDamage, landingLimits, type Flight } from './game'

function dial(panel: HTMLElement, label: string, max: number, limits: typeof landingLimits.drift) {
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
  arc.setAttribute('stroke-dasharray', Math.PI * 50 * scale(limits.safe) + ' 200')
  box
    .querySelector('.orange')!
    .setAttribute('stroke-dasharray', Math.PI * 50 * scale(limits.orange) + ' 200')
  return (value: number) => {
    const damage = landingDamage(value, limits)
    const caption = damage ? '−' + damage + ' HP' : 'LAND ≤ ' + limits.safe * 10
    if (limit.textContent !== caption) limit.textContent = caption
    needle.setAttribute('transform', 'rotate(' + (180 * scale(value) - 90) + ' 60 56)')
    const reading = (value * 10).toFixed(1)
    if (output.value !== reading) output.value = reading
    box.classList.toggle('unsafe', damage > 0)
    box.classList.toggle('red', damage === 3)
  }
}
export function instruments(panel: HTMLElement) {
  const horizontal = dial(panel, 'SPEED', 10, landingLimits.drift)
  const vertical = dial(panel, 'DESCENT', 7, landingLimits.descent)
  const altitude = panel.querySelector<HTMLOutputElement>('#altitude')!
  const chart = routeMap(panel.querySelector('canvas')!)
  return (f: Flight, center: number, width: number) => {
    const meters = Math.max(0, (f.y - terrainHeight(f, f.x)) * 10).toFixed(1)
    if (altitude.value !== meters) altitude.value = meters
    chart(f, center, width)
    horizontal(Math.abs(f.vx))
    vertical(Math.max(0, -f.vy))
  }
}
