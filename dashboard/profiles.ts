import { t } from './translations.ts'
import type { Usage } from '../frontend/application/ports.ts'
type Profile = { id: string; alias: string; expiry: string; suspended: number }
type Stat = Usage & { player_id: string; total: number }
type Page = { profiles: Profile[]; stats: Stat[]; total: number; role: string }
const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const endpoint = '/pilotage/data?view=players'
const labels = {
  delete: 'Supprimer',
  suspend: 'Suspendre',
  restore: 'Rétablir',
}
const effects = {
  delete:
    'La réservation et les statistiques individuelles seront effacées définitivement. Les sauvegardes locales seront conservées.',
  suspend:
    'Le pseudo reste réservé. Les modifications et les statistiques individuelles sont suspendues.',
  restore: 'Les modifications et les statistiques individuelles reprennent.',
}
type Action = keyof typeof labels
export function setupProfiles(refresh: () => void) {
  const search = get<HTMLInputElement>('query'),
    interval = get<HTMLSelectElement>('interval')
  interval.ariaLabel = t('Période')
  const rows = get('playerRows'),
    status = get('playerStatus')
  const modal = get<HTMLDialogElement>('confirmAction')
  let page = 0,
    request = 0,
    changing = false
  function confirm(profile: Profile, action: Action) {
    if (changing) return
    get('question').textContent =
      t(labels[action]) + ' · ' + profile.alias + ' ?'
    get('consequence').textContent = t(effects[action])
    get('yes').textContent = t(labels[action])
    get('yes').onclick = async () => {
      modal.close()
      changing = true
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: profile.id,
            alias: profile.alias,
            action,
          }),
        })
        if (!response.ok) {
          status.textContent = t(
            response.status === 409
              ? 'Version dépassée. Actualise la page.'
              : 'Accès ou serveur indisponible.',
          )
          status.scrollIntoView({ block: 'nearest' })
          return
        }
        await load()
      } catch {
        status.textContent = t('Accès ou serveur indisponible.')
      } finally {
        changing = false
      }
    }
    get('no').onclick = () => modal.close()
    modal.showModal()
  }
  function card(profile: Profile, data: Page) {
    const details = document.createElement('details'),
      summary = document.createElement('summary')
    const stats = data.stats.filter((s) => s.player_id === profile.id)
    const total = (event: string, mode?: number) =>
      stats.reduce(
        (n, s) =>
          n +
          (s.event === event && (mode === undefined || s.mode === mode)
            ? s.total
            : 0),
        0,
      )
    summary.append(profile.alias)
    for (const text of [
      t(profile.suspended ? 'Suspendu' : 'Actif'),
      t('Départs') + ' ' + total('start'),
      t('Victoires') + ' ' + total('win'),
    ]) {
      const span = document.createElement('span')
      span.textContent = text
      summary.append(span)
    }
    const scroll = document.createElement('div')
    scroll.className = 'scroll'
    const table = document
      .querySelector<HTMLTableElement>('#games')!
      .cloneNode(true) as HTMLTableElement
    table.removeAttribute('id')
    const body = table.tBodies[0]
    body.replaceChildren()
    const modes = ['Facile', 'Normal', 'Difficile', 'Défi']
    for (let i = 0; i < 10; i++) {
      const row = body.insertRow()
      row.insertCell().textContent = (i >= 4 && i !== 8 ? '② ' : '') + t(i >= 8 ? 'Surprises' : modes[i % 4])
      for (const event of ['start', 'resume', 'win', 'caught', 'timeout'])
        row.insertCell().textContent = String(total(event, i))
    }
    scroll.append(table)
    const actions = document.createElement('div')
    actions.className = 'line'
    actions.append(t('Expiration') + ' · ' + profile.expiry + ' UTC')
    if (data.role === 'admin') {
      for (const action of [
        profile.suspended ? 'restore' : 'suspend',
        'delete',
      ] as const) {
        const button = document.createElement('button')
        button.textContent = t(labels[action])
        if (action === 'delete') button.className = 'remove'
        button.onclick = () => confirm(profile, action)
        actions.append(button)
      }
    }
    details.append(summary, scroll, actions)
    rows.append(details)
  }
  async function load(): Promise<void> {
    const seq = ++request
    rows.replaceChildren()
    status.textContent = '…'
    get('range').textContent = ''
    const prev = get<HTMLButtonElement>('prev'),
      next = get<HTMLButtonElement>('next')
    prev.disabled = next.disabled = true
    try {
      const params = new URLSearchParams({
        page: String(page),
        q: search.value.trim(),
        days: interval.value,
      })
      const res = await fetch(endpoint + '&' + params, { cache: 'no-store' })
      if (!res.ok) throw Error()
      const data: Page = await res.json()
      if (seq !== request) return
      if (page > 0 && !data.profiles.length) {
        page = 0
        return load()
      }
      status.textContent = data.total ? '' : t('Aucun pseudo.')
      for (const profile of data.profiles) card(profile, data)
      const end = page * 20 + data.profiles.length
      get('range').textContent = data.total
        ? page * 20 + 1 + '–' + end + ' / ' + data.total
        : '0'
      prev.disabled = !page
      next.disabled = end >= data.total
    } catch {
      if (seq === request)
        status.textContent = t('Accès ou serveur indisponible.')
    }
  }
  function toggle(players: boolean) {
    get('general').hidden = players
    get('players').hidden = !players
    get('generalTab').setAttribute('aria-pressed', String(!players))
    get('playersTab').setAttribute('aria-pressed', String(players))
    if (players) void load()
  }
  get('generalTab').onclick = () => toggle(false)
  get('playersTab').onclick = () => toggle(true)
  get('refresh').onclick = () => (get('players').hidden ? refresh() : load())
  get('lookup').onsubmit = (e) => {
    e.preventDefault()
    page = 0
    void load()
  }
  interval.onchange = () => load()
  get('prev').onclick = () => {
    page--
    void load()
  }
  get('next').onclick = () => {
    page++
    void load()
  }
}
