import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Game } from '../shared/domain/game.ts'
import { defaults } from '../shared/domain/rules.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
import { migrate } from '../frontend/application/snapshot-migrations.ts'

const fixture = (name) =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')
const fresh = (options = { difficulty: 4, seed: 51 }) =>
  JSON.parse(encode(new Game(options)))

// Game fields written by 1.9.1 at schema 5, in its order.
const game1910Fields = [
  'started', 'wonRecorded', 'feats', 'neighborhood', 'kit', 'night', 'theme',
  'mode', 'generator', 'mechanisms', 'motion', 'calendar', 'animal', 'costume',
  'bananas', 'slow', 'bonusCoins', 'owners', 'hidingSpot', 'difficulty', 'seed',
  'floors', 'z', 'p', 'score', 'rules', 'time', 'speed', 'ghost', 'magnet',
  'silence', 'flash', 'message', 'hidden', 'facing', 'moving', 'quiet', 'pulse',
  'round', 'bank', 'stride', 'elapsed', 'result', 'grace', 'randomState',
]

test('written save keeps the fields 1.9.1 wrote at schema 5', () => {
  const save = fresh()
  assert.equal(save.schema, 5)
  assert.deepEqual(Object.keys(save.game), game1910Fields)
})

test('schema 1 save gains the default rules 1.9.1 used', () => {
  const save = fresh()
  const old = { schema: 1, game: { ...save.game } }
  delete old.game.rules
  delete old.game.animal
  delete old.game.feats
  delete old.game.kit
  delete old.game.started
  delete old.game.wonRecorded
  delete old.game.neighborhood
  delete old.game.mode
  delete old.game.generator
  delete old.game.mechanisms
  delete old.game.motion
  delete old.game.calendar
  const { origin, file } = migrate(old)
  assert.equal(origin, 1)
  assert.equal(file.schema, 5)
  assert.deepEqual(file.game.rules, defaults)
  assert.equal(file.game.animal, 0)
})

test('schema 2 fixture starts with empty feats and kit after migration', () => {
  const { origin, file } = migrate(JSON.parse(fixture('house10-v15.json')))
  assert.equal(origin, 2)
  assert.deepEqual(file.game.feats, {
    hides: 0, escapes: 0, traps: 0, tricks: 0, treasures: 0, mission: 0,
  })
  assert.deepEqual(file.game.kit, { box: false, toy: false, soap: false, treat: false })
})

test('schema 3 fixture resets owners to classic residents with no neighborhood', () => {
  const { origin, file } = migrate(JSON.parse(fixture('house11-v161.json')))
  assert.equal(origin, 3)
  assert.equal(file.game.started, false)
  assert.equal(file.game.wonRecorded, false)
  assert.equal(file.game.kit.treat, false)
  assert.equal(file.game.neighborhood.dog, null)
  assert.ok(file.game.owners.every((owner) => owner.kind === 'classic'))
  assert.ok(file.game.owners.every((owner) => owner.special.phase === 'idle'))
})

test('schema 4 fixture takes its mode from the round and the difficulty', () => {
  const raw = JSON.parse(fixture('house11-v170.json'))
  const { origin, file } = migrate(raw)
  assert.equal(origin, 4)
  assert.equal(file.game.mode, raw.game.round ? 3 : raw.game.difficulty)
  assert.equal(file.game.generator, 1)
})

test('schema 3 save with a missing owner entry is rejected before the house is built', () => {
  const raw = JSON.parse(fixture('house11-v161.json'))
  raw.game.owners[0] = null
  assert.throws(() => migrate(raw), /Invalid save/)
})

test('save without an animal gets the raccoon and keeps the chosen one', () => {
  const save = fresh()
  delete save.game.animal
  assert.equal(migrate(save).file.game.animal, 0)
  assert.equal(migrate(fresh()).file.game.animal, 0)
})

test('schema numbers outside 1 to 5 are rejected', () => {
  const save = fresh()
  for (const schema of [0, 6, -1, 1.5, '5', null, undefined]) {
    assert.throws(() => decode(JSON.stringify({ ...save, schema })), /Invalid save/)
  }
  assert.throws(() => decode(JSON.stringify({ game: save.game })), /Invalid save/)
})

test('round trip keeps the saved bytes for a running house', () => {
  const g = new Game({ difficulty: 3, seed: 10, round: 4, bank: 50 })
  const raw = encode(g)
  assert.equal(encode(decode(raw)), raw)
})

test('older fixtures decode to a schema 5 save that encodes stably', () => {
  for (const name of ['house10-v15.json', 'house11-v161.json', 'house11-v170.json']) {
    const first = encode(decode(fixture(name)))
    assert.equal(JSON.parse(first).schema, 5, name)
    assert.equal(encode(decode(first)), first, name)
  }
})
