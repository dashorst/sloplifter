import { equipment, loadout, persist, equip, restore } from './upgrades'

export function hangar(onChange: () => void) {
  const profile = restore()
  const dialog = document.querySelector('dialog')!
  const open = document.querySelector<HTMLButtonElement>('#hangar')!
  const list = dialog.querySelector('ul')!
  const summary = dialog.querySelector('output')!
  function refresh() {
    const stats = loadout(profile.active)
    open.textContent = 'Hangar · ' + profile.credits + ' cr'
    summary.textContent =
      profile.credits +
      ' credits   /   ' +
      stats.capacity +
      ' seats   /   ' +
      stats.maxHealth +
      ' health'
    for (const [i, item] of equipment.entries()) {
      const button = list.children[i].querySelector('button')!
      const owned = profile.owned.includes(item.id)
      button.textContent = profile.active.includes(item.id)
        ? 'Remove'
        : owned
          ? 'Install'
          : 'Buy · ' + item.price + ' cr'
      button.disabled = !owned && item.price > profile.credits
    }
  }
  function save() {
    dialog.querySelector('aside')!.hidden = persist(profile)
    refresh()
  }
  for (const item of equipment) {
    const row = document.createElement('li')
    const description = document.createElement('div')
    const name = document.createElement('h3')
    name.textContent = item.name
    description.append(name, item.detail)
    const button = document.createElement('button')
    button.onclick = () => {
      equip(profile, item.id)
      save()
      onChange()
    }
    row.append(description, button)
    list.append(row)
  }
  refresh()
  open.onclick = () => dialog.showModal()
  return {
    dialog,
    specs: () => loadout(profile.active),
    adjustCredits(amount: number) {
      if (!amount) return
      profile.credits += amount
      save()
    },
  }
}
