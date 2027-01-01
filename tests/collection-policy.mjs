import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../frontend/application/session.ts'
import { RecordRepository } from '../frontend/application/record-repository.ts'
import { Game } from '../shared/domain/game.ts'

const collection = 'panique-collection-v1'

function storage(entries = []) {
  const data = new Map(entries)
  const store = {
    data,
    writable: true,
    read: (k) => data.get(k) ?? null,
    write(k, v) {
      if (!store.writable) return false
      if (v === null) data.delete(k)
      else data.set(k, v)
      return true
    },
  }
  return store
}

function earning(earned) {
  const g = new Game({ difficulty: 0, seed: 7, round: 2, bank: 0 })
  g.calendar.earned = earned
  return g
}

test('a stale tab credits an event once on top of purchases made in another tab', () => {
  const store = storage([[collection, JSON.stringify({ coins: 500 })]])
  const stale = new Session(store)
  const shop = new Session(store)
  assert.ok(shop.profile.equip(3))
  shop.profile.reward('coin', 0)
  assert.ok(shop.saveProfile())
  const expected = shop.profile.coins + 4
  assert.equal(stale.payEvent(earning(4)), true)
  assert.equal(stale.payEvent(earning(4)), false)
  assert.equal(stale.profile.coins, expected)
  const stored = new Session(store).profile
  assert.equal(stored.coins, expected)
  assert.deepEqual(stored.owned, [0, 3])
  assert.equal(stored.equipped, 3)
  assert.deepEqual(stored.unlocked, ['coin'])
})

test('a damaged stored collection is never overwritten by a credit or save', () => {
  for (const broken of ['{', '[]', '{"owned":false}']) {
    const store = storage([[collection, broken]])
    const session = new Session(store)
    assert.equal(session.payEvent(earning(2)), null)
    assert.equal(session.saveProfile(), false)
    assert.equal(store.read(collection), broken)
  }
})

test('a failed event write stays in memory until the next write stores it once', () => {
  const store = storage()
  const session = new Session(store)
  store.writable = false
  assert.equal(session.payEvent(earning(3)), null)
  assert.equal(session.profile.coins, 3)
  store.writable = true
  assert.equal(session.payEvent(earning(3)), false)
  assert.ok(session.saveProfile())
  assert.equal(new Session(store).profile.coins, 3)
})

test('record repository keeps the best score per mode and night and separates duo records', () => {
  const store = storage()
  const records = new RecordRepository(store)
  assert.deepEqual(records.read(3, false), [0, 0])
  assert.deepEqual(records.remember(3, false, 12), {
    record: true,
    stored: true,
  })
  assert.deepEqual(records.remember(3, false, 7), {
    record: false,
    stored: true,
  })
  assert.deepEqual(records.read(3, false), [7, 12])
  assert.deepEqual(records.read(3, true), [0, 0])
  assert.deepEqual(records.read(9, false), [0, 0])
})

test('a damaged record counts as no record and the next finished run rewrites it', () => {
  const store = storage([['panique2', '[1]']])
  const records = new RecordRepository(store)
  assert.deepEqual(records.read(2, false), [0, 0])
  records.remember(2, false, 4)
  assert.deepEqual(records.read(2, false), [4, 4])
})

test('the last house theme is remembered across sessions and defaults to none', () => {
  const store = storage()
  assert.equal(new RecordRepository(store).lastTheme, -1)
  new RecordRepository(store).rememberTheme(4)
  assert.equal(new RecordRepository(store).lastTheme, 4)
})
