import type { Game } from '../../domain/game'
import type { Kind } from '../../domain/neighbors'
import { themes, type Profile } from '../../domain/profile'
import { portrait } from './art'
import { houseBadge, mechanismBadge } from './house-art'
import { t } from './i18n'

const guide: Record<Kind, [name: string, trait: string, tip: string]> = {
  classic: [
    'Le voisin',
    'Il te poursuit dès qu’il te voit.',
    'File derrière un mur !',
  ],
  sleeper: [
    'Le dormeur',
    'Un bruit suffit à le réveiller.',
    'Marche doucement pendant sa sieste.',
  ],
  detective: [
    'Le détective',
    'Il suit tes empreintes.',
    'Cache-toi le temps qu’elles disparaissent.',
  ],
  athlete: [
    'Le sportif',
    'Il fonce puis reprend son souffle.',
    'Profite de sa pause pour filer !',
  ],
  grandma: [
    'La mamie',
    'Elle vérifie les cachettes.',
    'Au signal, sors vite de ta cachette !',
  ],
  handyman: [
    'Le bricoleur',
    'Il désamorce tes pièges.',
    'Ramasse des pièces pendant qu’il travaille.',
  ],
  dog: [
    'Le chien pisteur',
    'Il te flaire et aboie pour prévenir les voisins.',
    'Donne-lui une friandise pour le distraire !',
  ],
}

export function neighborName(kind: Kind) {
  return t(guide[kind][0])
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
      name.textContent = t('À découvrir')
      portrait(canvas, kind, 0, true)
      continue
    }
    entry.dataset.kind = kind
    portraits.push({ canvas, kind })
    name.textContent = neighborName(kind)
    const [, trait, tip] = guide[kind]
    const advice = document.createElement('p')
    advice.textContent = t(tip)
    info.append(t(trait), advice)
    if (stats) {
      const counts = document.createElement('small')
      counts.textContent = t(
        'Rencontres {0} · Victoires {1}',
        stats.met,
        stats.won,
      )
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
  begin.textContent = t('En attente de ton ami…')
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
  if (g.neighborhood.dog) cast.push('dog')
  const heading = [t(g.secret ? 'Maison secrète' : 'Maison') + ' ' + (g.round || 1)]
  if (g.round) heading.unshift(t('Défi'))
  if (g.mode === 4) heading.unshift(t('Surprises'))
  if (duo) heading.unshift(t('Jouer à deux'))
  panel.querySelector('#houseTitle')!.textContent = heading.join(' · ')
  panel.querySelector('#briefTitle')!.textContent = t(themes[g.theme]).split(' ').slice(1).join(' ')
  panel.querySelector('#houseEvents')!.textContent =
    g.calendar.phase === 'off' ? '' : '🎈 ' + t('Des surprises en chemin !')
  houseBadge(panel.querySelector<HTMLCanvasElement>('#houseBadge')!, g.theme)
  const present = new Set<string>()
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
    mechanismBadge(icon, kind === 'sleepDog' ? 'sleep' : kind)
    row.append(icon, t('mech.' + kind))
    list.append(row)
  }
  panel.querySelector('#castTitle')!.textContent = t('Qui habite ici ?')
  stop = showNeighbors(panel.querySelector<HTMLElement>('#houseCast')!, cast)
  begin.disabled = false
  begin.textContent = t('Commencer')
  begin.onclick = start
  leave.textContent = t('Menu')
  leave.onclick = cancel
  panel.oncancel = (event) => {
    event.preventDefault()
    leave.click()
  }
  if (!panel.open) panel.showModal()
  begin.focus()
  panel.querySelector('#briefBody')!.scrollTop = 0
}
