import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { Game } from '../shared/domain/game.ts'
import { Duo } from '../shared/domain/duo.ts'
import { defaults } from '../shared/domain/rules.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
import { encodeFrame } from '../shared/application/feedback-codec.ts'

// Behavior recorded on 1.9.1. Seeded houses, simulation, saves and room frames
// must stay identical through refactoring. Regenerate the fixture only for an
// intended rule change: GOLDEN=write node --test tests/golden.mjs
const file = new URL('./fixtures/golden-191.json', import.meta.url)
const write = process.env.GOLDEN === 'write'
const expected =
  !write && existsSync(file) ? JSON.parse(readFileSync(file)) : {}
const recorded = {}

// Key order is not part of the contract.
const sorted = (_key, value) =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)),
      )
    : value
const digest = (value) =>
  createHash('sha256')
    .update(JSON.stringify(value, sorted))
    .digest('hex')
    .slice(0, 16)
const save = (g) => JSON.parse(encode(g))
// Loading recalculates patrol routes, so their cached end is not restored.
const loaded = (data) => ({
  ...data,
  game: {
    ...data.game,
    owners: data.game.owners.map((o) => ({ ...o, destination: -1 })),
  },
})

const build = (mode, seed, round, theme, generator) =>
  new Game({
    difficulty: mode,
    seed,
    round,
    bank: 0,
    rules: defaults,
    previous: [],
    theme,
    generator,
  })

// Scripted players: a seeded walk with frequent actions, no wall clock.
function script(seed) {
  let state = seed >>> 0
  let x = 0
  let y = 0
  return (tick) => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0
    if (tick % 25 === 0) {
      const way = (state >>> 16) % 9
      x = (way % 3) - 1
      y = Math.floor(way / 3) - 1
    }
    return { x, y, action: (state >>> 20) % 40 === 0 }
  }
}
function compare(name, actual) {
  recorded[name] = actual
  if (!write) assert.deepEqual(actual, expected[name])
}

const houses = []
for (const theme of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10])
  for (const [mode, round, generator] of [
    [0, 1, 1],
    [1, 1, 2],
    [2, 1, 3],
    [3, 4, 3],
    [3, 12, 3],
    [4, 1, 3],
  ])
    houses.push([mode, 1000 + theme * 97 + round, round, theme, generator])
const valid = houses.filter(([, , , theme, generator]) => {
  if (generator === 1 && theme > 3) return false
  try {
    build(0, 1, 1, theme, 3)
    return true
  } catch {
    return false
  }
})

test('seeded houses keep their rooms, objects, residents and mechanisms', () => {
  compare(
    'houses',
    valid.map((args) => {
      const g = build(...args)
      return digest([
        save(g),
        g.floors.map((f) => [f.tiles, f.rooms, f.tvSpots]),
      ])
    }),
  )
})

test('scripted solo runs keep every simulation step', () => {
  compare(
    'solo',
    valid.map((args) => {
      const g = build(...args)
      const input = script(args[1])
      const trace = []
      const events = []
      g.sound = (name) => events.push(name)
      g.onReward = (...reward) => events.push(reward)
      for (let i = 0; i < 2400 && !g.result; i++) {
        const { x, y, action } = input(i)
        if (action) g.action()
        g.tick(1 / 60, x, y)
        if (i % 120 === 0) trace.push(digest(save(g)))
      }
      return digest([trace, events, g.result, g.points, save(g)])
    }),
  )
})

test('scripted rooms keep every frame in cooperation and Duel', () => {
  const runs = []
  for (const style of ['coop', 'duel'])
    for (const mode of [0, 1, 2, 4, ...(style === 'coop' ? [3] : [])]) {
      const lead = build(mode, 4200 + mode, 1, mode % 4, 3)
      const duo = new Duo(mode, defaults, lead, style)
      const inputs = [script(7 + mode), script(70 + mode)]
      const trace = []
      for (let i = 0; i < 2400 && !duo.players[0].result; i++) {
        duo.tick(
          1 / 60,
          inputs.map((next) => next(i)),
        )
        if (i % 60 === 0)
          trace.push(digest([0, 1].map((seat) => encodeFrame(duo.frame(seat)))))
      }
      trace.push(digest([0, 1].map((seat) => encodeFrame(duo.frame(seat, true)))))
      runs.push(digest(trace))
    }
  compare('rooms', runs)
})

test('saves written by 1.9.1 resume with the same simulation', () => {
  const samples = write
    ? [
        [1, 501, 1, 0, 3],
        [2, 502, 1, 4, 3],
        [3, 503, 12, 2, 3],
        [4, 504, 1, 5, 3],
      ].map((args) => {
        const g = build(...args)
        for (let i = 0; i < 300 && !g.result; i++) g.tick(1 / 60, 0, 0)
        return encode(g)
      })
    : expected.saves
  recorded.saves = samples
  compare(
    'resumed',
    samples.map((raw) => {
      const g = decode(raw)
      assert.deepEqual(save(g), loaded(JSON.parse(raw)))
      for (let i = 0; i < 600 && !g.result; i++) g.tick(1 / 60, 0, 0)
      return digest(save(g))
    }),
  )
})

test.after(() => {
  if (write) writeFileSync(file, JSON.stringify(recorded, null, 1) + '\n')
})
