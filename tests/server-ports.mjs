import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { handle } from '../server/api.ts'
import { defaults } from '../frontend/domain/rules.ts'

const origin = 'https://local.example'
function request(path, method = 'GET', body) {
  return new Request(origin + path, {
    method,
    headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('HTTP and application layers stay independent of D1 and SQL', () => {
  for (const file of ['api', 'application/service', 'application/ports']) {
    const source = readFileSync('server/' + file + '.ts', 'utf8')
    assert.doesNotMatch(
      source,
      /@cloudflare|D1Database|\.prepare\(|\.batch\(|\b(SELECT|INSERT INTO|UPDATE settings|DELETE FROM)\b|from .*adapters\//,
    )
  }
})

test('in-memory ports preserve revision, validation and access boundaries', async () => {
  const calls = []
  const ports = {
    online: true,
    authorize: async () => ({ role: 'reader', actor: 'demo' }),
    settings: {
      read: async () => ({ revision: 3, rules: null }),
      publish: async (...args) => {
        calls.push(args)
        return false
      },
    },
    usage: { record: async (...args) => calls.push(args) },
    profiles: {
      list: async (q) => {
        calls.push(q)
        return { profiles: [], stats: [], total: 0 }
      },
    },
  }
  const route = (...args) => handle(request(...args), ports)
  assert.deepEqual(await (await route('/api/rules')).json(), defaults)
  const update = () =>
    route('/pilotage/data', 'PUT', { revision: 3, rules: defaults })
  assert.equal((await update()).status, 403)
  assert.equal(
    (await route('/pilotage/data?view=players&days=999')).status,
    400,
  )
  assert.equal(
    (await route('/api/usage', 'POST', { mode: 8, guest: true, event: 'win' }))
      .status,
    400,
  )
  assert.deepEqual(calls, [])
  ports.authorize = async () => ({ role: 'admin', actor: 'demo' })
  assert.equal((await update()).status, 409)
  assert.deepEqual(calls.pop(), [defaults, 3, 'demo'])
  assert.equal((await route('/pilotage/data?view=players&q=Test')).status, 200)
  assert.deepEqual(calls.pop(), { search: 'Test', days: 7, page: 0 })
  assert.equal(
    (await route('/api/usage', 'POST', { mode: 9, event: 'win' })).status,
    200,
  )
  assert.deepEqual(calls.pop(), [{ mode: 9, event: 'win' }, null])
  ports.settings.read = async () => ({ revision: 4, rules: {} })
  assert.equal((await route('/api/rules')).status, 503)
})
