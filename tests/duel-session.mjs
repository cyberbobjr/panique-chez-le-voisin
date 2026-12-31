import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../frontend/application/session.ts'
import { setLanguage, t, languages } from '../frontend/adapters/browser/i18n.ts'
import { readFileSync } from 'node:fs'

test('Duel receipts survive reload and repeated settlements independently of solo and co-op', () => {
  const match = crypto.randomUUID()
  const original = JSON.stringify({
    coins: 25,
    owned: [0, 3],
    equipped: 3,
    unlocked: ['coin'],
  })
  const data = new Map([
    ['panique-collection-v1', original],
    ['panique-run-v1', 'unreadable'],
    ['panique9', '[8,12]'],
  ])
  const store = {
    read: (key) => data.get(key),
    write(key, value) {
      data.set(key, value)
      return true
    },
  }
  const first = new Session(store)
  assert.equal(first.payDuel(match, 0, 3), true)
  assert.equal(first.payDuel(match, 0, 2), false)
  const next = new Session(store)
  assert.equal(next.payDuel(match, 0, 3), false)
  assert.equal(next.payDuel(match, 0, 5), true)
  assert.equal(next.payDuel(match, 0, 5), false)
  assert.equal(next.payDuel(match, 1, 1), true)
  assert.equal(next.payDuel(crypto.randomUUID(), 0, 2), true)
  assert.equal(next.payDuel(match, 0, Infinity), false)
  assert.equal(next.payDuel('', 1, 2), false)
  assert.equal(next.profile.coins, 33)
  assert.deepEqual(next.records(9, false), [8, 12])
  assert.deepEqual(next.profile.owned, [0, 3])
  assert.equal(next.profile.equipped, 3)
  assert.deepEqual(next.profile.unlocked, ['coin'])
  assert.equal(data.get('panique-run-v1'), 'unreadable')
})

test('all Duel strings are present, including placeholders and results', () => {
  const source = readFileSync('frontend/adapters/browser/i18n.ts', 'utf8')
  const rows = source.split('\n').filter((line) => line.startsWith('@duel.'))
  assert.ok(rows.length >= 20)
  for (const row of rows) {
    const [key, ...translations] = row.slice(1).split('|')
    for (const [i, lang] of languages.entries()) {
      setLanguage(lang)
      assert.equal(t(key), translations[i])
      assert.notEqual(t(key), key)
    }
  }
})

test('Duel rewards retry failed writes, preserve newer purchases and protect unreadable profiles', () => {
  const match = crypto.randomUUID()
  let raw = JSON.stringify({ coins: 50 })
  let writable = true
  const store = {
    read: (key) => (key === 'panique-collection-v1' ? raw : null),
    write: (key, value) => {
      if (writable) raw = value
      return writable
    },
  }
  const shop = new Session(store),
    game = new Session(store)
  assert.ok(shop.profile.equip(3))
  assert.ok(shop.saveProfile())
  const expected = shop.profile.coins + 4
  writable = false
  assert.equal(game.payDuel(match, 0, 4), null)
  writable = true
  assert.equal(game.payDuel(match, 0, 4), true)
  assert.equal(new Session(store).profile.coins, expected)
  assert.equal(game.profile.equipped, 3)
  assert.equal(game.payDuel(match, 0, 4), false)
  for (const broken of ['{', 'null', '[]', '{"owned":false}']) {
    raw = broken
    const invalid = new Session(store)
    assert.equal(invalid.payDuel(match, 0, 5), null)
    assert.equal(invalid.saveProfile(), false)
    assert.equal(raw, broken)
  }
})
test('solo checkpoints do not depend on the multiplayer protocol or settings', () => {
  const data = new Map()
  const s = new Session({
    read: (k) => data.get(k),
    write: (k, v) => !!data.set(k, v),
  })
  s.configuration.current = {
    ...s.configuration.current,
    duel: { seconds: 60, respawn: 3, immunity: 1, reconnect: 20 },
  }
  s.checkpoint(s.start(4))
  assert.equal(
    'duel' in JSON.parse(data.get('panique-run-v1')).game.rules,
    false,
  )
})

test('a stale preference and many quick rematches cannot erase or repay a live receipt', () => {
  const match = crypto.randomUUID()
  const data = new Map()
  const store = { read: (k) => data.get(k), write: (k, v) => !!data.set(k, v) }
  const other = new Session(store),
    game = new Session(store)
  assert.equal(game.payDuel(match, 1, 7), true)
  other.profile.theme = 3
  assert.equal(other.saveProfile(), false)
  assert.equal(new Session(store).profile.coins, 7)
  for (let i = 0; i < 35; i++)
    assert.equal(game.payDuel(crypto.randomUUID(), 1, 1), true)
  const restored = new Session(store)
  assert.equal(restored.payDuel(match, 1, 7), false)
  assert.equal(restored.profile.coins, 42)
})
