import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { host, markers } from './traffic-policy.mjs'
import settings from '../cloudflare.local.json' with { type: 'json' }

const zone = settings.zoneId
// The domain was put in service on 30 December. Shorter windows reduce adaptive sampling.
const firstDay = Date.parse('2026-12-30T00:00:00Z')
export function trafficQuery(days, now, start) {
  if (![1, 7, 30].includes(days)) throw Error('period')
  const from = new Date(now)
  from.setUTCHours(0, 0, 0, 0)
  from.setUTCDate(from.getUTCDate() - days + 1)
  if (start) from.setTime(start)
  const base = `datetime_geq:"${from.toISOString()}", datetime_lt:"${now.toISOString()}",clientRequestHTTPHost:"${host}",requestSource:"eyeball"`
  const paths = markers
    .map((s) => '{clientRequestPath_like:"%' + s + '%"}')
    .join(',')
  return `{ viewer { zones(filter:{zoneTag:"${zone}"}) {
    requests:httpRequestsAdaptiveGroups(limit:500,orderBy:[count_DESC],filter:{${base}}){count dimensions{coloCode} sum{edgeResponseBytes}}
    probes:httpRequestsAdaptiveGroups(limit:500,orderBy:[count_DESC],filter:{${base},OR:[${paths}]}){count dimensions{coloCode}}
    blocked:httpRequestsAdaptiveGroups(limit:1,filter:{${base},securityAction:"block"}){count}
  } } }`
}
function readRows(data) {
  const summary = data?.data?.viewer?.zones?.[0]
  if (
    data?.errors?.length ||
    !summary ||
    !['requests', 'probes', 'blocked'].every((k) => Array.isArray(summary[k]))
  )
    throw Error('analytics')
  return summary
}
export function summarize(data, now) {
  const sources = (Array.isArray(data) ? data : [data]).map(readRows)
  function group(key) {
    const totals = new Map()
    for (const source of sources)
      for (const { count, dimensions } of source[key]) {
        const code = dimensions.coloCode
        totals.set(code, (totals.get(code) ?? 0) + count)
      }
    return totals
  }
  const requests = sources.flatMap((s) => s.requests)
  const probes = sources.flatMap((s) => s.probes)
  const blocked = sources.flatMap((s) => s.blocked)
  const amounts = group('probes')
  const total = (list) => list.reduce((n, r) => n + r.count, 0)
  return {
    updated: now.toISOString(),
    requests: total(requests),
    probes: total(probes),
    blocked: total(blocked),
    bytes: requests.reduce((n, r) => n + r.sum.edgeResponseBytes, 0),
    centers: [...group('requests')]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([code, count]) => ({
        code,
        requests: count,
        probes: amounts.get(code) ?? 0,
      })),
  }
}

export async function readTraffic(days) {
  const now = new Date()
  const day = 86400000
  const start = Math.max(
    firstDay,
    (Math.floor(now.getTime() / day) - days + 1) * day,
  )
  const windows = []
  for (let end = now.getTime(); end > start;) {
    const from = Math.max(start, (Math.floor((end - 1) / day) - 6) * day)
    windows.push(trafficQuery(days, new Date(end), from))
    end = from
  }
  // Keep the Wrangler credential in this Node process. Never send it to the Worker or the browser.
  const { stdout } = await promisify(execFile)(
    'node_modules/.bin/wrangler',
    ['auth', 'token', '--json'],
    { timeout: 10000 },
  )
  const { token } = JSON.parse(stdout)
  if (!token) throw Error('auth')
  const results = await Promise.all(
    windows.map(async (query) => {
      const response = await fetch(
        'https://api.cloudflare.com/client/v4/graphql',
        {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(10000),
          headers: {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ query }),
        },
      )
      if (!response.ok) throw Error('analytics')
      return response.json()
    }),
  )
  return summarize(results, now)
}
export function cachedTraffic(load = readTraffic) {
  const values = new Map()
  return async (days) => {
    if (![1, 7, 30].includes(days)) throw Error('period')
    const now = Date.now(),
      entry = values.get(days)
    if (
      entry &&
      now - entry.at < 120000 &&
      Math.floor(entry.at / 86400000) === Math.floor(now / 86400000)
    )
      return entry.value
    const value = load(days)
    values.set(days, { at: now, value })
    try {
      return await value
    } catch (e) {
      if (values.get(days)?.value === value) values.delete(days)
      throw e
    }
  }
}
