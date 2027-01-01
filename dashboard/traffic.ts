import { t } from './translations.ts'

type Traffic = {
  updated: string
  requests: number
  probes: number
  blocked: number
  bytes: number
  centers: { code: string; requests: number; probes: number }[]
}
const get = (id: string) => document.getElementById(id)!
let sequence = 0
export async function showTraffic(days: string) {
  if (location.origin !== 'http://127.0.0.1:8794') return
  const serial = ++sequence
  get('network').hidden = false
  get('centers').hidden = true
  const time = get('networkTime')
  time.textContent = '…'
  const figures = document.querySelectorAll('#networkCards strong')
  figures.forEach((x) => (x.textContent = '…'))
  const lang = document.documentElement.lang
  const format = new Intl.NumberFormat(lang)
  try {
    const response = await fetch('/pilotage/traffic?days=' + days, {
      cache: 'no-store',
      signal: AbortSignal.timeout(22000),
    })
    if (!response.ok) throw Error()
    const info: Traffic = await response.json()
    if (serial !== sequence) return
    for (const key of ['requests', 'probes', 'blocked'] as const)
      get(key).textContent = format.format(info[key])
    const mb = info.bytes / 1e6
    get('volume').textContent = new Intl.NumberFormat(lang, {
      style: 'unit',
      unit: mb >= 1000 ? 'gigabyte' : 'megabyte',
      maximumFractionDigits: 2,
    }).format(mb >= 1000 ? mb / 1000 : mb)
    time.textContent = info.updated.slice(0, 16).replace('T', ' ') + ' UTC'
    const body = get('centersBody') as HTMLTableSectionElement
    body.replaceChildren()
    for (const center of info.centers) {
      const row = body.insertRow()
      row.insertCell().textContent = center.code
      row.insertCell().textContent = format.format(center.requests)
      row.insertCell().textContent = format.format(center.probes)
    }
    get('centers').hidden = !info.centers.length
  } catch {
    if (serial !== sequence) return
    figures.forEach((x) => (x.textContent = '—'))
    time.textContent = t('traffic.unavailable')
  }
}
