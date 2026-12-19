import { landingLimits, type Flight } from './game'

function dial(panel: HTMLElement, label: string, max: number) {
  const box = document.createElement('div')
  box.className = 'dial'
  box.innerHTML = `
  <div>${label}</div>
  <svg viewBox="0 0 120 62" aria-hidden="true">
   <path d="M10 56 A50 50 0 0 1 110 56" fill="none" stroke="#b65c53" stroke-width="7"/>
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
  let lastLimit = -1
  return (value: number, safe: number) => {
    if (safe !== lastLimit) {
      lastLimit = safe
      arc.setAttribute('stroke-dasharray', Math.PI * 50 * scale(safe) + ' 200')
      limit.textContent = 'LAND ≤ ' + safe * 10
    }
    needle.setAttribute('transform', 'rotate(' + (180 * scale(value) - 90) + ' 60 56)')
    const reading = (value * 10).toFixed(1)
    if (output.value !== reading) output.value = reading
    box.classList.toggle('unsafe', value > safe)
  }
}
export function instruments(panel: HTMLElement) {
  const horizontal = dial(panel, 'SPEED', 10)
  const vertical = dial(panel, 'DESCENT', 7)
  return (f: Flight) => {
    horizontal(Math.abs(f.vx), landingLimits.drift)
    vertical(Math.max(0, -f.vy), landingLimits.descent)
  }
}
