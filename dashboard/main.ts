import {
  defaults,
  validRules,
  validDuelSettings,
  modeFor,
} from '../frontend/domain/rules.ts'
import type { Stage } from '../frontend/domain/rules.ts'
import type { Usage } from '../frontend/application/ports.ts'
import { cloudflareLinks } from '../admin/cloudflare.ts'
import { showTraffic } from './traffic.ts'
import { setupProfiles } from './profiles.ts'
import { neighborControls } from './neighbors.ts'
import { houseControls } from './houses.ts'
import { duelControls } from './duel.ts'
import { validSettings } from '../frontend/domain/settings.ts'
import { validBalance } from '../frontend/domain/neighbors.ts'
import { t } from './translations.ts'

type Stats = Usage & { day: string; total: number }
type Dashboard = {
  revision: number
  rules: typeof defaults
  role: 'admin' | 'reader'
  stats: Stats[]
  profiles: number
  history: { revision: number; updated: string }[]
}
const get = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!
const status = get('#status'),
  form = get<HTMLFormElement>('form'),
  rows = get('#rows'),
  speed = get<HTMLInputElement>('#speed'),
  fieldset = get<HTMLFieldSetElement>('fieldset')
if (location.origin === 'http://127.0.0.1:8793')
  get('header small').textContent = 'PANIQUE · D1 · raton-rafgab-preprod'
if (location.origin === 'http://127.0.0.1:8794') {
  get('header small').textContent = 'PANIQUE · PRODUCTION · raton.promptima.app'
  get('header small').style.color = '#ffda69'
  get<HTMLAnchorElement>('header a').href = 'https://raton.promptima.app/'
  get<HTMLImageElement>('header img').hidden = true
}
let data: Dashboard
let dirty = false
const inform = (key: string) => {
  status.textContent = t(key)
  status.scrollIntoView({ block: 'nearest' })
}
for (const el of document.querySelectorAll<HTMLElement>('[data-t],h1'))
  el.textContent = t(el.textContent!.trim().replace(/\s+/g, ' '))
speed.ariaLabel = t('Vitesse de poursuite')
function statistics() {
  void showTraffic(get<HTMLSelectElement>('#days').value)
  const cutoff = new Date(
    Date.now() - (Number(get<HTMLSelectElement>('#days').value) - 1) * 86400000,
  )
    .toISOString()
    .slice(0, 10)
  const stats = data.stats.filter((r) => r.day >= cutoff)
  const sum = (event: Usage['event'], mode?: number) =>
    stats.reduce(
      (n, r) =>
        n +
        (r.event === event && (mode === undefined || mode === r.mode)
          ? r.total
          : 0),
      0,
    )
  const tiles = get('#tiles')
  tiles.replaceChildren()
  for (const [label, total] of Object.entries({
    Départs: sum('start'),
    Reprises: sum('resume'),
    Victoires: sum('win'),
    'Pseudos actifs': data.profiles,
  })) {
    const box = document.createElement('div'),
      n = document.createElement('strong')
    n.textContent = String(total)
    box.append(t(label), n)
    tiles.append(box)
  }
  const table = get<HTMLTableSectionElement>('#games tbody')
  table.replaceChildren()
  const modes = ['Facile', 'Normal', 'Difficile', 'Défi']
  ;[...modes, ...modes, 'Surprises','Surprises'].forEach((name, mode) => {
    const row = table.insertRow()
    row.insertCell().textContent = (mode >= 4 && mode !== 8 ? '② ' : '') + t(name)
    for (const event of [
      'start',
      'resume',
      'win',
      'caught',
      'timeout',
    ] as const)
      row.insertCell().textContent = String(sum(event, mode))
  })
}
get('#days').onchange = statistics
function add(stage: Stage) {
  const row = document.createElement('div')
  row.className = 'stage'
  function number(title: string, value: number, min: number, max: number) {
    const label = document.createElement('label')
    const input = document.createElement('input')
    Object.assign(input, { type: 'number', required: true, min, max, value })
    label.append(t(title), input)
    row.append(label)
    return input
  }
  const start = number('Dès la maison', stage.from, 1, 9999)
  start.readOnly = !rows.children.length
  number('Propriétaires', stage.owners, 1, 8)
  number('Durée (s)', stage.seconds, 15, 1800)
  const remove = document.createElement('button')
  remove.textContent = '✕'
  remove.ariaLabel = t('Retirer le palier')
  remove.type = 'button'
  remove.disabled = start.readOnly
  remove.onclick = () => {
    row.remove()
    dirty = true
  }
  row.append(remove)
  rows.append(row)
}
function stages() {
  return [...rows.children].map((row) => {
    const [from, owners, seconds] = [...row.querySelectorAll('input')].map(
      (i) => i.valueAsNumber,
    )
    return { from, owners, seconds }
  })
}
get('#add').onclick = () => {
  const list = stages(),
    last = list[list.length - 1]
  if (list.length >= 100 || last.from >= 9999) return inform('Limite atteinte.')
  add({ ...last, from: last.from + 1 })
  dirty = true
  rows.lastElementChild!.querySelector('input')!.focus()
}
speed.oninput = () => (get('output').textContent = speed.value + ' %')
form.oninput = () => (dirty = true)
const controls = ['Facile', 'Normal', 'Difficile', 'Surprises'].map((name) => {
  const row = get<HTMLTableSectionElement>('#balance tbody').insertRow()
  row.insertCell().textContent = t(name)
  function field(key: string, min: number, max: number) {
    const input = document.createElement('input')
    Object.assign(input, { type: 'number', min, max, required: true })
    input.ariaLabel = t(name) + ' · ' + t(key)
    row.insertCell().append(input)
    return input
  }
  return {
    owners: field('Propriétaires', 1, 8),
    seconds: field('Durée (s)', 15, 1800),
    chasePercent: field('Poursuite (%)', 25, 200),
  }
})
const neighbors = neighborControls()
const houses = houseControls()
const duel = duelControls()
function render(rules: typeof defaults) {
  duel.render(rules)
  houses.render(rules.houses)
  neighbors.render(rules.neighbors)
  controls.forEach((row, i) => {
    const mode = modeFor(rules, i === 3 ? 4 : i)
    row.owners.valueAsNumber = mode.owners
    row.seconds.valueAsNumber = mode.seconds
    row.chasePercent.valueAsNumber = mode.chasePercent
  })
  speed.value = String(rules.chasePercent)
  speed.dispatchEvent(new Event('input'))
  rows.replaceChildren()
  rules.stages.forEach(add)
}
get('#default').onclick = () => {
  render(defaults)
  dirty = true
}
async function load() {
  if (dirty && !confirm(t('Abandonner les changements ?'))) return
  fieldset.disabled = true
  try {
    const res = await fetch('/pilotage/data', { cache: 'no-store' })
    if (!res.ok) throw Error()
    data = await res.json()
    render(data.rules)
    statistics()
    const log = get('#log')
    log.replaceChildren()
    for (const item of data.history) {
      const p = document.createElement('div')
      p.textContent = '#' + item.revision + ' · ' + item.updated + ' UTC'
      log.append(p)
    }
    if (!data.history.length) log.textContent = t('Valeurs d’origine')
    dirty = false
    fieldset.disabled = data.role !== 'admin'
    get('#content').hidden = false
    status.textContent =
      t(fieldset.disabled ? 'Lecture seule' : 'Réglages actifs') +
      ' · #' +
      data.revision
  } catch {
    inform('Accès ou serveur indisponible.')
  }
}
cloudflareLinks()
setupProfiles(load)
form.onsubmit = async (e) => {
  e.preventDefault()
  const modes = controls.map((row) => ({
    owners: row.owners.valueAsNumber,
    seconds: row.seconds.valueAsNumber,
    chasePercent: row.chasePercent.valueAsNumber,
  }))
  const rules = {
    chasePercent: speed.valueAsNumber,
    stages: stages(),
    modes: modes.slice(0,3),
    surprises: modes[3],
    duel: duel.read(),
    houses: houses.read(),
    neighbors: neighbors.read(),
  }
  if (!validDuelSettings(rules.duel)) return inform('duel.invalid')
  if (!validSettings(rules.houses)) return inform('Vérifie les poids des maisons et les paliers.')
  if (!validBalance(rules.neighbors))
    return inform('Active au moins un voisin par mode dès la première maison.')
  if (!validRules(rules))
    return inform('Les maisons doivent être en ordre croissant.')
  if (!confirm(t('Appliquer aux nouvelles parties ?'))) return
  fieldset.disabled = true
  try {
    const response = await fetch('/pilotage/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: data.revision, rules }),
    })
    if (response.status === 409) {
      inform('Version dépassée. Actualise la page.')
      return
    }
    if (!response.ok) throw Error()
    dirty = false
    await load()
    status.scrollIntoView({ block: 'nearest' })
  } catch {
    inform('Accès ou serveur indisponible.')
  } finally {
    fieldset.disabled = data.role !== 'admin'
  }
}
void load()
