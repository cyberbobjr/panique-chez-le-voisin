import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GameMode,
  rowModes,
  traitsOf,
} from '../shared/domain/modes.ts'
import {
  decodeUsage,
  encodeUsage,
  usageCodes,
} from '../shared/application/usage.ts'
import { isUsage } from '../server/application/service.ts'

const solo = (mode) => ({ style: 'solo', mode })
const coop = (mode) => ({ style: 'coop', mode })

test('game modes keep the numbers stored in saves, frames and the API', () => {
  assert.deepEqual(GameMode, {
    Easy: 0,
    Normal: 1,
    Hard: 2,
    Challenge: 3,
    Surprises: 4,
  })
})

test('only Easy, Normal, Hard and Surprises can be played as a duel', () => {
  const duel = Object.values(GameMode).filter((m) => traitsOf(m).duel)
  assert.deepEqual(duel, [0, 1, 2, 4])
})

test('only Challenge and Surprises run neighbourhood events', () => {
  const events = Object.values(GameMode).filter((m) => traitsOf(m).events)
  assert.deepEqual(events, [3, 4])
})

test('co-op runs record a score for Surprises only', () => {
  const duoRecords = Object.values(GameMode).filter(
    (m) => traitsOf(m).duoRecords,
  )
  assert.deepEqual(duoRecords, [4])
})

test('each mode keeps its floor count and duel coins shown in the lobby', () => {
  assert.deepEqual(
    Object.values(GameMode).map((m) => traitsOf(m).floors),
    [1, 2, 3, 4, 2],
  )
  assert.deepEqual(
    [0, 1, 2, 4].map((m) => traitsOf(m).duelCoins),
    [20, 40, 60, 40],
  )
})

test('the house table rows and theme weights keep their historical mapping', () => {
  assert.deepEqual(
    Object.values(GameMode).map((m) => traitsOf(m).houseRow),
    [0, 1, 2, 3, 3],
  )
  assert.deepEqual(
    Object.values(GameMode).map((m) => traitsOf(m).themeRow),
    [0, 1, 2, 4, 3],
  )
})

test('the dashboard rows list Easy, Normal, Hard and Surprises in order', () => {
  assert.deepEqual(rowModes, [
    GameMode.Easy,
    GameMode.Normal,
    GameMode.Hard,
    GameMode.Surprises,
  ])
})

test('traitsOf returns nothing for values that are not game modes', () => {
  for (const value of [-1, 5, 1.5, '1', null, undefined, NaN])
    assert.equal(traitsOf(value), undefined)
})

test('usage codes 0 to 9 name the solo, co-op and Surprises modes', () => {
  assert.deepEqual(usageCodes, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  const named = usageCodes.map((code) => decodeUsage(code))
  assert.deepEqual(named, [
    solo(0),
    solo(1),
    solo(2),
    solo(3),
    coop(0),
    coop(1),
    coop(2),
    coop(3),
    solo(4),
    coop(4),
  ])
})

test('every solo and co-op mode encodes to the usage code it is reported with', () => {
  assert.equal(encodeUsage('solo', GameMode.Easy), 0)
  assert.equal(encodeUsage('solo', GameMode.Challenge), 3)
  assert.equal(encodeUsage('solo', GameMode.Surprises), 8)
  assert.equal(encodeUsage('coop', GameMode.Easy), 4)
  assert.equal(encodeUsage('coop', GameMode.Challenge), 7)
  assert.equal(encodeUsage('coop', GameMode.Surprises), 9)
})

test('encodeUsage and decodeUsage round-trip every code from 0 to 9', () => {
  for (const code of usageCodes) {
    const { style, mode } = decodeUsage(code)
    assert.equal(encodeUsage(style, mode), code)
  }
})

test('decodeUsage rejects codes outside 0 to 9 and values that are not integers', () => {
  for (const value of [-1, 10, 1.5, '3', null, undefined, NaN])
    assert.equal(decodeUsage(value), null)
})

test('isUsage accepts a guest flag only on co-op usage codes', () => {
  const event = 'start'
  for (const mode of [0, 1, 2, 3, 4, 5, 6, 7, 9])
    assert.equal(
      isUsage({ mode, event, guest: true }),
      decodeUsage(mode)?.style === 'coop',
    )
  for (const mode of [0, 1, 2, 3, 8])
    assert.equal(isUsage({ mode, event, guest: true }), false)
})

test('isUsage rejects codes outside 0 to 9 and unknown events', () => {
  assert.equal(isUsage({ mode: 10, event: 'start' }), false)
  assert.equal(isUsage({ mode: 9, event: 'duel' }), false)
  assert.equal(isUsage({ mode: 8, event: 'win' }), true)
})
