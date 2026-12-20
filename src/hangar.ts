import { afterRepairs, repairCost, type Run } from './campaign'
import type { Flight } from './game'
import { blocker, refit, repair } from './refit'
import { aircraft, compatible, equipment, canPurchase, loadout, equip, slotOf } from './upgrades'

// Sells and fits parts for the current run, and refits docked(), the flight standing
// on the home pad, if there is one. changed() must store the run and call refresh().
export function hangar(
  current: () => Run | undefined,
  docked: () => Flight | undefined,
  military: () => boolean,
  changed: () => void,
) {
  const dialog = document.querySelector('dialog')!
  const open = document.querySelector<HTMLButtonElement>('#hangar')!
  const mend = dialog.querySelector<HTMLButtonElement>('#repair')!
  const list = dialog.querySelector('ul')!
  const summary = dialog.querySelector('output')!
  const search = dialog.querySelector('input')!
  const [category, ownership] = Array.from(dialog.querySelectorAll('select'))
  const [prev, next] = Array.from(dialog.querySelectorAll<HTMLButtonElement>('.pages button'))
  const status = dialog.querySelector('.pages span')!
  const size = 8
  let page = 0
  for (const name of new Set(equipment.map(item => item.category)))
    category.add(new Option(name, name))
  const catalog = equipment.map(item => ({
    item,
    text: [item.name, item.category, item.detail, slotOf(item.id)].join(' ').toLowerCase(),
  }))
  function render(run: Run, f: Flight | undefined) {
    const owned = new Set(run.owned),
      active = new Set(run.active)
    const query = search.value.trim().toLowerCase()
    const matches = catalog.filter(({ item, text }) => {
      if (!compatible(item.id, military())) return false
      if (category.value && item.category !== category.value) return false
      if (ownership.value === 'Installed' && !active.has(item.id)) return false
      if (ownership.value === 'Owned' && !owned.has(item.id)) return false
      if (ownership.value === 'Available' && owned.has(item.id)) return false
      return text.includes(query)
    })
    const pages = Math.ceil(matches.length / size)
    page = Math.max(0, Math.min(page, pages - 1))
    prev.disabled = page === 0
    next.disabled = page + 1 >= pages
    status.textContent = matches.length
      ? matches.length + ' upgrades' + (pages > 1 ? ' · Page ' + (page + 1) + ' of ' + pages : '')
      : 'No matching upgrades'
    const rows = matches.slice(page * size, (page + 1) * size).map(({ item }, index) => {
      const row = document.createElement('li')
      row.tabIndex = -1
      const description = document.createElement('div')
      const name = document.createElement('h3')
      name.textContent = item.name
      const slot = slotOf(item.id)
      const reason = f && blocker(f, run.active, item.id)
      description.append(name, item.detail)
      for (const text of [slot && slot + ' · Install one at a time', reason]) {
        if (!text) continue
        const note = document.createElement('div')
        note.textContent = text
        description.append(note)
      }
      const button = document.createElement('button')
      button.textContent = active.has(item.id)
        ? 'Remove'
        : owned.has(item.id)
          ? 'Install'
          : 'Buy · ' + item.price + ' cr'
      button.disabled =
        !!reason || (!owned.has(item.id) && !canPurchase(afterRepairs(run), item.id))
      button.onclick = () => {
        if (f) refit(run, f, item.id)
        else equip(run, item.id)
        changed()
        focusRow(index)
      }
      row.append(description, button)
      return row
    })
    list.replaceChildren(...rows)
  }
  function focusRow(index: number) {
    const row = list.children[Math.min(index, list.children.length - 1)] as HTMLElement | undefined
    if (!row) {
      search.focus()
      return
    }
    row.focus({ preventScroll: true })
    row.scrollIntoView({ block: 'nearest' })
  }
  function browse(index: number) {
    page = index
    refresh()
    list.scrollTop = 0
  }
  search.oninput = category.onchange = ownership.onchange = () => browse(0)
  prev.onclick = () => browse(page - 1)
  next.onclick = () => browse(page + 1)
  dialog.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    const target = e.target as HTMLElement
    const key = e.key.toLowerCase()
    if (target === search) {
      if ((key === 'arrowdown' || key === 'enter') && list.children.length) {
        e.preventDefault()
        focusRow(0)
      }
      return
    }
    if (target instanceof HTMLSelectElement) return
    const row = target.closest('li')
    const index = row ? Array.prototype.indexOf.call(list.children, row) : -1
    if (row && (key === 'enter' || key === ' ')) {
      e.preventDefault()
      if (!e.repeat) row.querySelector('button')!.click()
      return
    }
    const up = key === 'w' || key === 'arrowup',
      down = key === 's' || key === 'arrowdown'
    const left = key === 'a' || key === 'arrowleft',
      right = key === 'd' || key === 'arrowright'
    if (!up && !down && !left && !right) return
    e.preventDefault()
    if (left || right) {
      if (!(left ? prev : next).disabled) browse(page + (left ? -1 : 1))
      focusRow(Math.max(0, index))
      return
    }
    if (index < 0) {
      focusRow(0)
      return
    }
    const dest = index + (up ? -1 : 1)
    if (dest < 0) {
      if (!prev.disabled) {
        browse(page - 1)
        focusRow(size - 1)
      }
    } else if (dest >= list.children.length) {
      if (!next.disabled) {
        browse(page + 1)
        focusRow(0)
      }
    } else focusRow(dest)
  }
  function refresh(stored?: boolean) {
    if (stored !== undefined) dialog.querySelector('aside')!.hidden = stored
    const run = current()
    if (!run) return
    open.textContent = 'Hangar · ' + run.credits + ' cr'
    if (!dialog.open) return
    const f = docked()
    const stats = f?.specs ?? aircraft(loadout(run.active), military())
    summary.textContent =
      run.credits +
      ' credits   /   ' +
      stats.capacity +
      (stats.capacity === 1 ? ' seat' : ' seats') +
      '   /   ' +
      (f ? f.armor + '/' : '') +
      stats.maxHealth +
      ' health' +
      (stats.armed ? ' · Gun + bombs' : ' · Unarmed')
    mend.hidden = !f || f.armor === f.specs.maxHealth
    if (f) mend.textContent = 'Repair · ' + repairCost(f.specs.maxHealth, f.armor) + ' cr'
    render(run, f)
  }
  mend.onclick = () => {
    const run = current(),
      f = docked()
    if (!run || !f) return
    repair(run, f)
    changed()
    focusRow(0)
  }
  function show() {
    dialog.showModal()
    refresh()
    focusRow(0)
  }
  return { dialog, refresh, show }
}
