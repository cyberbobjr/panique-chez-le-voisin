import { residents, devices } from './catalog.generated.ts'
import type { Game } from '../../../shared/domain/game'
import { tracker, type Kind } from '../../../shared/domain/neighbors'
import { themeChoices, type Profile } from '../../../shared/domain/profile'
import { GameMode } from '../../../shared/domain/modes'
import { portrait } from './art'
import { houseBadge, mechanismBadge } from './house-art'
import { t } from './i18n'

export function neighborName(kind: Kind) {
  return t(residents[kind].name)
}

// Reuse the same portraits and advice in the album and before a house starts.
export function showNeighbors(
  list: HTMLElement,
  cast: readonly Kind[],
  album?: Profile['album'],
) {
  const portraits: { canvas: HTMLCanvasElement; kind: Kind }[] = []
  list.replaceChildren()
  for (const kind of cast) {
    const stats = album?.[kind]
    const entry = document.createElement('div')
    entry.className = 'neighbor'
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 88
    canvas.setAttribute('aria-hidden', 'true')
    const name = document.createElement('h3')
    const info = document.createElement('div')
    info.append(name)
    entry.append(canvas, info)
    list.append(entry)
    if (stats && !stats.met) {
      entry.classList.add('mystery')
      name.textContent = t('album.unknown')
      portrait(canvas, kind, 0, true)
      continue
    }
    entry.dataset.kind = kind
    entry.dataset.style = residents[kind].style
    portraits.push({ canvas, kind })
    name.textContent = neighborName(kind)
    const { trait, tip } = residents[kind]
    const advice = document.createElement('p')
    advice.textContent = t(tip)
    info.append(t(trait), advice)
    if (stats) {
      const counts = document.createElement('small')
      counts.textContent = t('album.stats', stats.met, stats.won)
      info.append(counts)
    }
  }
  list.scrollTop = 0
  function draw() {
    const time = performance.now() / 1000
    for (const { canvas, kind } of portraits) portrait(canvas, kind, time)
  }
  draw()
  if (
    !portraits.length ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  const timer = window.setInterval(draw, 100)
  return () => clearInterval(timer)
}

const panel = document.querySelector<HTMLDialogElement>('#briefing')!
const begin = panel.querySelector<HTMLButtonElement>('#beginHouse')!
const leave = panel.querySelector<HTMLButtonElement>('#leaveHouse')!
let stop: (() => void) | undefined

export function closeBriefing() {
  stop?.()
  stop = undefined
  begin.onclick = leave.onclick = panel.oncancel = null
  panel.close()
}

export function waitingBriefing() {
  begin.disabled = true
  begin.textContent = t('room.waiting')
}

export function showBriefing(
  g: Game,
  start: () => void,
  duo: boolean,
  cancel: () => void,
  objective = '',
) {
  stop?.()
  const rules = panel.querySelector<HTMLElement>('#teamRules')!
  rules.hidden = !objective
  rules.textContent = objective
  const cast: Kind[] = g.owners.map((owner) => owner.kind)
  if (g.neighborhood.dog) cast.push(tracker.id)
  const heading = [
    t(g.secret ? 'house.secret' : 'house.title') + ' ' + (g.round || 1),
  ]
  if (g.round) heading.unshift(t('mode.challenge'))
  if (g.mode === GameMode.Surprises) heading.unshift(t('mode.surprises'))
  if (duo) heading.unshift(t('room.play'))
  panel.querySelector('#houseTitle')!.textContent = heading.join(' · ')
  panel.querySelector('#briefTitle')!.textContent = t(themeChoices[g.theme])
    .split(' ')
    .slice(1)
    .join(' ')
  panel.querySelector('#houseEvents')!.textContent =
    g.calendar.phase === 'off' ? '' : '🎈 ' + t('event.upcoming')
  houseBadge(panel.querySelector<HTMLCanvasElement>('#houseBadge')!, g.theme)
  const present = new Set<keyof typeof devices | 'sleepDog'>()
  for (const floor of g.mechanisms)
    for (const item of floor) present.add(item.kind)
  if (g.neighborhood.dog?.phase === 'sleep') present.add('sleepDog')
  const list = panel.querySelector('#houseGuide')!
  list.replaceChildren()
  for (const kind of present) {
    const row = document.createElement('li')
    row.dataset.mechanism = kind
    const icon = document.createElement('canvas')
    icon.width = icon.height = 56
    icon.setAttribute('aria-hidden', 'true')
    mechanismBadge(icon, kind === 'sleepDog' ? 'sleep' : devices[kind].style)
    row.append(icon, t(`mech.${kind}`))
    list.append(row)
  }
  panel.querySelector('#castTitle')!.textContent = t('briefing.cast')
  stop = showNeighbors(panel.querySelector<HTMLElement>('#houseCast')!, cast)
  begin.disabled = false
  begin.textContent = t('briefing.start')
  begin.onclick = start
  leave.textContent = t('button.menu')
  leave.onclick = cancel
  panel.oncancel = (event) => {
    event.preventDefault()
    leave.click()
  }
  if (!panel.open) panel.showModal()
  begin.focus()
  panel.querySelector('#briefBody')!.scrollTop = 0
}
