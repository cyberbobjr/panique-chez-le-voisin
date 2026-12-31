import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { host, markers, firewallRule } from '../scripts/traffic-policy.mjs'
import { cachedTraffic, summarize, trafficQuery } from '../scripts/traffic.mjs'

test('le filtrage reste limité au jeu et les chemins statiques ne consomment pas de Functions', () => {
  const routes = JSON.parse(readFileSync('public/_routes.json', 'utf8')).include
  assert.deepEqual(routes.filter((k) => k.startsWith('/api/')).sort(), [
    '/api/availability',
    '/api/player',
    '/api/room',
    '/api/rules',
    '/api/usage',
  ])
  assert.ok(!routes.some((k) => k.includes('*')))
  const error = readFileSync('public/404.html', 'utf8')
  assert.ok(Buffer.byteLength(error) < 2048)
  assert.doesNotMatch(error, /src=|fetch\(|https?:/)
  assert.ok(
    firewallRule.expression.startsWith(
      '(http.host eq "raton.promptima.app" and (',
    ),
  )
  assert.equal(firewallRule.action, 'block')
  for (const path of [
    ...routes,
    '/',
    '/sw.js',
    '/manifest.webmanifest',
    '/assets/index-test.js',
    '/raton-192.png',
  ])
    assert.ok(!markers.some((x) => path.includes(x)))
  for (const marker of markers)
    assert.ok(
      firewallRule.expression.includes(
        'lower(http.request.uri.path) contains "' + marker + '"',
      ),
    )
})

test('mesures limitées au domaine du jeu, à la période UTC et aux compteurs agrégés', () => {
  const now = new Date('2026-12-31T12:15:00Z')
  const query = trafficQuery(7, now)
  assert.equal(query.split('clientRequestHTTPHost:"' + host + '"').length, 4)
  assert.ok(query.includes('2026-12-25T00:00:00.000Z'))
  assert.ok(!query.includes('clientIP'))
  assert.throws(() => trafficQuery(365, now))
  const row = (count, code) => ({
    count,
    dimensions: { coloCode: code },
    sum: { edgeResponseBytes: 2300 },
  })
  const result = summarize(
    {
      data: {
        viewer: {
          zones: [
            {
              requests: [row(250, 'DFW'), row(51, 'MRS')],
              probes: [row(231, 'DFW')],
              blocked: [{ count: 17 }],
            },
          ],
        },
      },
    },
    now,
  )
  assert.equal(result.requests, 301)
  assert.equal(result.probes, 231)
  assert.equal(result.bytes, 4600)
  assert.equal(result.blocked, 17)
  assert.deepEqual(result.centers[1], { code: 'MRS', requests: 51, probes: 0 })
  assert.throws(() => summarize({ errors: [{}] }, now))
})

test('cache local séparé par période, sans mise en cache des erreurs', async () => {
  let n = 0
  const load = cachedTraffic(async (days) => {
    n++
    if (n === 1) throw Error()
    return days
  })
  await assert.rejects(load(1))
  assert.deepEqual(await Promise.all([load(1), load(1), load(7)]), [1, 1, 7])
  assert.equal(n, 3)
  await assert.rejects(load(90))
})
