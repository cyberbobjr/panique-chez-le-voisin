import { originalLayout } from '../shared/domain/layout.ts'
import { standard } from '../shared/domain/neighbors.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Game, pos, start } from '../shared/domain/game.ts'
import { rotateTheme, presets } from '../shared/domain/settings.ts'
import { defaults } from '../shared/domain/rules.ts'
import { eventLimit } from '../shared/domain/supplies.ts'

// Recreate the 1.9.0 settings vectors even after new columns are appended.
const neighbors = structuredClone(standard)
for (const row of [neighbors.from, ...neighbors.weights]) row.length = 7
const houses = structuredClone(presets)
for (const row of houses) {
  row.weights.length = 6
  row.events.length = 5
}
const originalRules = { ...defaults, neighbors, houses }
function sample(mode, seed, round, theme, previous, generator) {
  const g = new Game({
    difficulty: mode,
    seed,
    round,
    bank: 0,
    rules: originalRules,
    previous,
    theme,
    generator,
    limits: originalLayout,
  })
  return {
    residents: g.residents,
    next: rotateTheme(originalRules, theme, seed, round),
    devices: g.mechanisms.map((list) =>
      list.map((m) => [m.kind, m.cells, m.angle]),
    ),
    floors: g.floors.map((f) => ({
      powers: [...f.items].filter(([, token]) => token !== 'coin'),
      traps: [f.banana, f.fun.soap, ...f.webs],
      props: [
        f.fun.tv,
        f.fun.alarm,
        f.fun.toy,
        f.fun.box,
        f.fun.gold,
        f.fun.door,
      ],
    })),
    limits: [1, 2, 3].map((d) => eventLimit(generator, theme, d)),
  }
}

const cases = [
  [0, 123, 1, 0, [], 1],
  [1, 654, 1, 1, ['classic'], 2],
  [2, 31, 1, 2, ['dog'], 3],
  [4, 444, 1, 3, ['grandma'], 3],
  [3, 5, 1, 4, [], 3],
  [3, 678, 3, 5, ['classic'], 3],
  [3, 20, 5, 0, [], 3],
  [3, 888, 8, 1, ['sleeper'], 3],
  [3, 20, 11, 3, ['athlete', 'classic'], 3],
  [3, 71, 15, 2, ['detective', 'dog'], 3],
]
const actual = cases.map((args) => sample(...args))
test('1.9.0 seeded residents, rotation, ordered placements, tokens and event limits', () => {
  const expected = JSON.parse(
    readFileSync(new URL('./fixtures/catalog-190.json', import.meta.url)),
  )
  assert.deepEqual(actual, expected)
})

test('1.9.0 pickup and trap effects', () => {
  const g = new Game({ difficulty: 0, seed: 123 })
  const time = g.time
  for (const token of ['⚡', '🕶️', '🧲', '⏰', '🪶']) g.receive(token)
  assert.deepEqual(
    [g.speed, g.ghost, g.magnet, g.time - time, g.silence],
    [5, 5, 10, 15, 10],
  )
  const o = g.owners[0]
  o.enemy = pos(start - 1)
  g.floor.peels.add(start - 1)
  g.floor.webs.add(start)
  g.tick(1 / 60)
  assert.deepEqual([g.slow, o.slip, g.feats.traps], [2, 2.5, 1])
  assert(!g.floor.peels.has(start - 1) && !g.floor.webs.has(start))
})
