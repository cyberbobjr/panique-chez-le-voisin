import test from 'node:test'
import assert from 'node:assert/strict'
import { encode, decode } from '../frontend/application/snapshot.ts'
import { Game } from '../shared/domain/game.ts'
import { Duo, still } from '../shared/domain/duo.ts'
import { defaults } from '../shared/domain/rules.ts'
import { GameResult } from '../shared/domain/feedback.ts'

test('second player of a cooperation shares the lead house by reference', () => {
  const lead = new Game({ difficulty: 1, seed: 5 })
  const { players: [a, b] } = new Duo(1, defaults, lead)
  assert.equal(b.floors, a.floors)
  assert.equal(b.owners, a.owners)
  assert.equal(b.mechanisms, a.mechanisms)
  assert.equal(b.calendar, a.calendar)
  assert.equal(b.neighborhood, a.neighborhood)
  assert.equal(b.feats, a.feats)
  assert.equal(b.items, a.items)
})

test('second player starts its random stream where the house generation left it', () => {
  const fresh = new Game({ difficulty: 1, seed: 9 })
  const { players: [a, b] } = new Duo(1, defaults, new Game({ difficulty: 1, seed: 9 }))
  assert.equal(b.randomState, fresh.randomState)
  assert.equal(a.randomState, fresh.randomState)
})

test('cooperation partners count one score and one clock', () => {
  const duo = new Duo(0, defaults, new Game({ difficulty: 0, seed: 5 }))
  const [a, b] = duo.players
  a.score = 3
  assert.equal(b.score, 3)
  const before = a.time
  duo.tick(0.5, [still(), still()])
  assert.equal(b.time, a.time)
  assert.ok(Math.abs(a.time - (before - 0.5)) < 1e-9)
})

test('score and clock survive a save and restore', () => {
  const g = new Game({ difficulty: 0, seed: 31 })
  g.score = 4
  g.time = 90
  const restored = decode(encode(g))
  assert.equal(restored.score, 4)
  assert.equal(restored.time, 90)
})

test('solo clock runs out into a timeout result', () => {
  const g = new Game({ difficulty: 0, seed: 31 })
  g.time = 0.1
  g.tick(0.2)
  assert.equal(g.time, 0)
  assert.equal(g.result, GameResult.timeout)
})
