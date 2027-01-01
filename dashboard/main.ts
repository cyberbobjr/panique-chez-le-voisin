import {
  defaults,
  validRules,
  validDuelSettings,
  modeFor,
} from '../shared/domain/rules.ts'
import type { Stage } from '../shared/domain/rules.ts'
import {
  countUsage,
  usageCodes,
  usageEvents,
  type Usage,
  type UsageCount,
} from '../shared/application/usage.ts'
import { rowModes } from '../shared/domain/modes.ts'
import { cloudflareLinks, type CloudflareConfigs } from './cloudflare-links.ts'
import { showTraffic } from './traffic.ts'
// Replaced at build time: null in the deployable page, local configs when RATON_LOCAL_LINKS=1.
declare const __CLOUDFLARE_CONFIGS__: CloudflareConfigs | null
import { setupProfiles } from './profiles.ts'
import { neighborControls } from './neighbors.ts'
import { houseControls } from './houses.ts'
import { duelControls } from './duel.ts'
import { validSettings } from '../shared/domain/settings.ts'
import { validBalance } from '../shared/domain/neighbors.ts'
import {
  t,
  dashboardKey,
  translatePage,
  usageTitle,
  modeTitle,
  type DashboardKey,
} from './translations.ts'

type Stats = Usage & UsageCount & { day: string }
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
const inform = (key: DashboardKey) => {
  status.textContent = t(key)
  status.scrollIntoView({ block: 'nearest' })
}
translatePage('admin.title')
speed.ariaLabel = t('stages.speed')
function statistics() {
  void showTraffic(get<HTMLSelectElement>('#days').value)
  const cutoff = new Date(
    Date.now() - (Number(get<HTMLSelectElement>('#days').value) - 1) * 86400000,
  )
    .toISOString()
    .slice(0, 10)
  const stats = data.stats.filter((r) => r.day >= cutoff)
  const sum = (event: UsageCount['event'], mode?: number) =>
    countUsage(stats, event, mode)
  const tiles = get('#tiles')
  tiles.replaceChildren()
  for (const [label, total] of Object.entries({
    'stats.starts': sum('start'),
    'stats.resumes': sum('resume'),
    'stats.wins': sum('win'),
    'stats.active': data.profiles,
  })) {
    const box = document.createElement('div'),
      n = document.createElement('strong')
    n.textContent = String(total)
    box.append(t(dashboardKey(label)), n)
    tiles.append(box)
  }
  const table = get<HTMLTableSectionElement>('#games tbody')
  table.replaceChildren()
  for (const code of usageCodes) {
    const row = table.insertRow()
    row.insertCell().textContent = usageTitle(code)
    for (const event of usageEvents)
      row.insertCell().textContent = String(sum(event, code))
  }
}
get('#days').onchange = statistics
function add(stage: Stage) {
  const row = document.createElement('div')
  row.className = 'stage'
  function number(
    title: DashboardKey,
    value: number,
    min: number,
    max: number,
  ) {
    const label = document.createElement('label')
    const input = document.createElement('input')
    Object.assign(input, { type: 'number', required: true, min, max, value })
    label.append(t(title), input)
    row.append(label)
    return input
  }
  const start = number('stages.from', stage.from, 1, 9999)
  start.readOnly = !rows.children.length
  number('stages.owners', stage.owners, 1, 8)
  number('stages.duration', stage.seconds, 15, 1800)
  const remove = document.createElement('button')
  remove.textContent = '✕'
  remove.ariaLabel = t('stages.remove')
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
  if (list.length >= 100 || last.from >= 9999) return inform('admin.limit')
  add({ ...last, from: last.from + 1 })
  dirty = true
  rows.lastElementChild!.querySelector('input')!.focus()
}
speed.oninput = () => (get('output').textContent = speed.value + ' %')
form.oninput = () => (dirty = true)
const controls = rowModes.map((mode) => {
  const name = modeTitle(mode)
  const row = get<HTMLTableSectionElement>('#balance tbody').insertRow()
  row.insertCell().textContent = name
  function field(key: DashboardKey, min: number, max: number) {
    const input = document.createElement('input')
    Object.assign(input, { type: 'number', min, max, required: true })
    input.ariaLabel = name + ' · ' + t(key)
    row.insertCell().append(input)
    return input
  }
  return {
    owners: field('stages.owners', 1, 8),
    seconds: field('stages.duration', 15, 1800),
    chasePercent: field('balance.chase', 25, 200),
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
    const mode = modeFor(rules, rowModes[i])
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
  if (dirty && !confirm(t('admin.discard'))) return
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
    if (!data.history.length) log.textContent = t('admin.defaults')
    dirty = false
    fieldset.disabled = data.role !== 'admin'
    get('#content').hidden = false
    status.textContent =
      t(fieldset.disabled ? 'admin.readOnly' : 'admin.live') +
      ' · #' +
      data.revision
  } catch {
    inform('admin.unavailable')
  }
}
cloudflareLinks(__CLOUDFLARE_CONFIGS__)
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
    modes: modes.slice(0, 3),
    surprises: modes[3],
    duel: duel.read(),
    houses: houses.read(),
    neighbors: neighbors.read(),
  }
  if (!validDuelSettings(rules.duel)) return inform('duel.invalid')
  if (!validSettings(rules.houses)) return inform('houses.invalid')
  if (!validBalance(rules.neighbors)) return inform('balance.invalid')
  if (!validRules(rules)) return inform('stages.order')
  if (!confirm(t('admin.apply'))) return
  fieldset.disabled = true
  try {
    const response = await fetch('/pilotage/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: data.revision, rules }),
    })
    if (response.status === 409) {
      inform('admin.stale')
      return
    }
    if (!response.ok) throw Error()
    dirty = false
    await load()
    status.scrollIntoView({ block: 'nearest' })
  } catch {
    inform('admin.unavailable')
  } finally {
    fieldset.disabled = data.role !== 'admin'
  }
}
void load()
