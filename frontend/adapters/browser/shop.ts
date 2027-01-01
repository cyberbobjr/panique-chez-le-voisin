import { animals, awards, costumes, type Profile } from '../../../shared/domain/profile'
import { kinds } from '../../../shared/domain/neighbors'
import { preview } from './art'
import { showNeighbors } from './briefing'
import { t } from './i18n'

function shopLabel(
  selected: boolean,
  bought: boolean,
  choosingAnimal: boolean,
  price: number,
) {
  if (selected) {
    return '✓ ' + t(choosingAnimal ? 'shop.selected' : 'shop.equipped')
  }
  if (bought) return t(choosingAnimal ? 'shop.select' : 'shop.equip')
  return t('shop.buy') + ' · ' + price + ' 🪙'
}

export function setupShop(profile: Profile, changed: () => void) {
  const panel = document.querySelector<HTMLDialogElement>('#collection')!
  const tabs = [...panel.querySelectorAll<HTMLButtonElement>('[role=tab]')]
  const list = panel.querySelector<HTMLElement>('#goods')!
  const wallet = panel.querySelector<HTMLElement>('#wallet')!
  const neighbors = panel.querySelector<HTMLButtonElement>('#neighborsTab')!
  let stopPortraits: (() => void) | undefined
  panel.addEventListener('close', () => stopPortraits?.())

  function showAwards() {
    for (const [key, name, detail] of awards) {
      const row = document.createElement('div')
      const won = profile.unlocked.includes(key)
      row.className = won ? 'earned' : 'locked'
      const title = document.createElement('strong')
      title.textContent = (won ? '🏆 ' : '🔒 ') + t(name)
      const info = document.createElement('small')
      info.textContent = t(detail)
      row.append(title, info)
      list.append(row)
    }
  }

  function showItems(choosingAnimal: boolean) {
    const catalog = choosingAnimal ? animals : costumes
    const owned = choosingAnimal ? profile.animals : profile.owned
    const buttons: HTMLButtonElement[] = []
    function refresh() {
      wallet.textContent = profile.coins + ' 🪙'
      buttons.forEach((button, i) => {
        const item = catalog[i]
        const selected =
          (choosingAnimal ? profile.animal : profile.equipped) === i
        const bought = owned.includes(i)
        const label = shopLabel(selected, bought, choosingAnimal, item.price)
        button.textContent = label
        button.ariaLabel = t(item.name) + ', ' + label
        button.setAttribute('aria-pressed', String(selected))
        button.setAttribute(
          'aria-disabled',
          String(selected || (!bought && profile.coins < item.price)),
        )
        button.parentElement!.classList.toggle('selected', selected)
      })
    }
    for (const [i, item] of catalog.entries()) {
      const card = document.createElement('div')
      const canvas = document.createElement('canvas')
      canvas.width = 72
      canvas.height = 64
      canvas.setAttribute('aria-hidden', 'true')
      preview(
        canvas,
        choosingAnimal ? profile.equipped : i,
        choosingAnimal ? i : profile.animal,
      )
      const name = document.createElement('strong')
      name.textContent = t(item.name)
      const button = document.createElement('button')
      buttons.push(button)
      button.onclick = () => {
        if (button.getAttribute('aria-disabled') === 'true') return
        if (!(choosingAnimal ? profile.chooseAnimal(i) : profile.equip(i)))
          return
        changed()
        refresh()
      }
      card.append(canvas, name, button)
      list.append(card)
    }
    refresh()
  }

  function select(tab: HTMLButtonElement) {
    tabs.forEach((b) => {
      b.setAttribute('aria-selected', String(b === tab))
      b.tabIndex = b === tab ? 0 : -1
    })
    list.setAttribute('aria-labelledby', tab.id)
    stopPortraits?.()
    stopPortraits = undefined
    list.replaceChildren()
    const badges = tab.id === 'awardsTab'
    list.classList.toggle('awards', badges)
    list.classList.toggle('album', tab === neighbors)
    if (tab === neighbors)
      stopPortraits = showNeighbors(list, kinds, profile.album)
    else if (badges) showAwards()
    else showItems(tab.id === 'animalsTab')
    list.scrollTop = 0
    tab.focus()
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => select(tab)
    tab.onkeydown = (event) => {
      const next = new Map([
        ['ArrowLeft', (i + tabs.length - 1) % tabs.length],
        ['ArrowRight', (i + 1) % tabs.length],
        ['Home', 0],
        ['End', tabs.length - 1],
      ]).get(event.key)
      if (next === undefined) return
      event.preventDefault()
      select(tabs[next])
    }
  })
  document.querySelector<HTMLButtonElement>('#shop')!.onclick = () => {
    const met = kinds.filter((kind) => profile.album[kind].met > 0).length
    neighbors.textContent = t('album.title') + ' ' + met + '/' + kinds.length
    tabs[2].textContent =
      t('shop.awards') + ' ' + profile.unlocked.length + '/' + awards.length
    panel.showModal()
    select(tabs[0])
  }
  panel.querySelector<HTMLButtonElement>('#done')!.onclick = () => panel.close()
}
