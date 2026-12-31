import assert from 'node:assert/strict'
import test from 'node:test'
import { Session } from '../frontend/application/session.ts'
import { standard } from '../frontend/domain/neighbors.ts'
import { defaults, duelSettings, validRules } from '../frontend/domain/rules.ts'
import { presets } from '../frontend/domain/settings.ts'
import { handle } from '../server/api.ts'

const original = { seconds: 180, respawn: 5, immunity: 3, reconnect: 60 }
const custom = { seconds: 45, respawn: 2, immunity: 4, reconnect: 15 }
const classic = { owners: 2, seconds: 90, chasePercent: 120 }
const previous = {
  ...defaults,
  modes: [classic, classic, classic],
  surprises: classic,
  neighbors: standard,
  houses: presets,
}

test('pre-Duel settings use the approved timings without rewriting the cache or an active run', async () => {
  for (const rules of [defaults, previous]) {
    assert.ok(validRules(rules))
    assert.deepEqual(duelSettings(rules), original)
    assert.equal(Object.hasOwn(rules, 'duel'), false)
  }
  const cache = new Map([['panique-rules-v1', JSON.stringify(previous)]])
  const store = {
    read: (key) => cache.get(key),
    write: (key, value) => Boolean(cache.set(key, value)),
  }
  const session = new Session(store)
  assert.equal(cache.get('panique-rules-v1'), JSON.stringify(previous))
  const game = session.start(4)
  session.checkpoint(game)
  const saved = cache.get('panique-run-v1')
  const refresh = (duel) =>
    session.configuration.refresh({ rules: async () => ({ ...previous, duel }) })
  assert.equal(await refresh(custom), true)
  assert.equal(await refresh({ ...custom, immunity: -1 }), false)
  const restored = new Session(store)
  assert.deepEqual(restored.configuration.current, { ...previous, duel: custom })
  assert.deepEqual(duelSettings(restored.configuration.current), custom)
  assert.deepEqual(duelSettings(restored.saved.rules), original)
  assert.equal(restored.saved.time, classic.seconds)
  assert.equal(restored.start(4).time, classic.seconds)
  assert.equal(cache.get('panique-run-v1'), saved)
})

test('Duel requires exactly four bounded whole seconds and time left after protection', () => {
  const accepts = (duel) => validRules({ ...previous, duel })
  for (const duel of [null, [], {}, true, '180', { ...original, owners: 2 }])
    assert.equal(accepts(duel), false)
  for (const [key, min, max] of [
    ['seconds', 15, 1800],
    ['respawn', 1, 30],
    ['immunity', 1, 30],
    ['reconnect', 1, 60],
  ]) {
    const partial = { ...original }
    delete partial[key]
    assert.equal(accepts(partial), false)
    for (const n of [min, max]) assert.ok(accepts({ ...original, [key]: n }))
    for (const n of [min - 1, max + 1, min + 0.1, String(min), NaN, Infinity])
      assert.equal(accepts({ ...original, [key]: n }), false)
  }
  for (const immunity of [4, 5, 6])
    assert.equal(
      accepts({ ...original, seconds: 15, respawn: 10, immunity }),
      immunity < 5,
    )
})

test('Duel settings honor access, validation, audit identity and revision conflicts', async () => {
  const origin = 'https://local.example'
  const writes = []
  let role = 'reader'
  const ports = {
    authorize: async () => ({ role, actor: 'test-operator' }),
    settings: {
      publish: async (rules, revision, actor) => {
        if (revision !== 7) return false
        writes.push({ rules, actor })
        return true
      },
    },
  }
  const update = async (duel, revision = 7) => {
    const request = new Request(origin + '/pilotage/data', {
      method: 'PUT',
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ rules: { ...previous, duel }, revision }),
    })
    return (await handle(request, ports)).status
  }
  assert.equal(await update(custom), 403)
  role = 'admin'
  assert.equal(await update({ ...custom, reconnect: 61 }), 400)
  assert.equal(await update({ ...custom, respawn: 25, immunity: 20 }), 400)
  assert.equal(await update(custom, 6), 409)
  assert.deepEqual(writes, [])
  assert.equal(await update(custom), 200)
  assert.deepEqual(writes, [
    { rules: { ...previous, duel: custom }, actor: 'test-operator' },
  ])
})
