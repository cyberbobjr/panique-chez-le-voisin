import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import * as catalog from '../shared/domain/catalog.generated.ts'
import * as art from '../frontend/adapters/browser/catalog.generated.ts'
import { kinds, standard } from '../shared/domain/neighbors.ts'
import { presets, rotateTheme } from '../shared/domain/settings.ts'
import { defaults, validRules } from '../shared/domain/rules.ts'
import { layout } from '../shared/domain/layout.ts'
import { Game } from '../shared/domain/game.ts'
import { decode, encode } from '../frontend/application/snapshot.ts'

test('every authoring file has a stable slot, simulation data and complete adapter resources', async () => {
  const ids = new Map()
  const dictionaries = Object.keys(art.languageNames).map((lang) => ({
    lang,
    catalog: JSON.parse(readFileSync('content/i18n/' + lang + '.json', 'utf8'))
      .catalog,
  }))
  for (const group of readdirSync('content', { withFileTypes: true }).filter(
    (d) => d.isDirectory(),
  )) {
    for (const file of readdirSync('content/' + group.name).filter((f) =>
      f.endsWith('.ts'),
    )) {
      const { id, slot, game, text, translations } = (
        await import('../content/' + group.name + '/' + file)
      ).default
      const entry = Object.entries(catalog).find(
        ([, table]) =>
          table[id]?.slot === slot &&
          Object.keys(game).every((k) => Object.hasOwn(table[id], k)),
      )
      assert(entry, file)
      const [key, table] = entry
      assert.equal(Object.keys(table)[slot], id)
      assert(!ids.has(key + '.' + id))
      ids.set(key + '.' + id, true)
      for (const [field, ref] of Object.entries(text)) {
        assert.equal(art[key][id][field], ref)
        assert.deepEqual(
          art.dictionary[ref],
          dictionaries.map(
            ({ lang, catalog }) => catalog[ref] ?? translations?.[ref]?.[lang],
          ),
        )
      }
    }
  }
  assert.equal(
    ids.size,
    Object.values(catalog).reduce((n, g) => n + Object.keys(g).length, 0),
  )
  const src = readFileSync('shared/domain/catalog.generated.ts', 'utf8')
  assert(!/\b(dictionary|style|art|icon|text|palette|color)\b/.test(src))
})

test('stable settings columns and strict snapshot validation', () => {
  assert.deepEqual(kinds.slice(0, 7), [
    'classic',
    'sleeper',
    'detective',
    'athlete',
    'grandma',
    'handyman',
    'dog',
  ])
  assert.deepEqual(Object.keys(catalog.houses).slice(0, 6), [
    'villa',
    'robots',
    'castle',
    'aquarium',
    'bakery',
    'toys',
  ])
  assert.deepEqual(Object.keys(catalog.events).slice(0, 5), [
    'blackout',
    'rain',
    'dog',
    'clean',
    'party',
  ])
  const rules = structuredClone({
    ...defaults,
    neighbors: standard,
    houses: presets,
  })
  assert(validRules(rules))
  for (const row of rules.houses) row.weights = row.weights.slice(0, 6)
  assert.deepEqual(
    [0, 1, 4, 5, 2, 3].map((last) => rotateTheme(rules, last, 23, 11)),
    [1, 4, 5, 2, 3, 0],
  )
  rules.neighbors.weights[1].fill(0)
  assert(!validRules(rules))
  assert.equal(standard.weights[1][0], 20)
  const saved = JSON.parse(encode(new Game({ difficulty: 0, seed: 31 })))
  for (const key of Object.keys(layout)) {
    for (const limit of [0, 1.5, layout[key] + 1]) {
      const bad = { ...saved, layout: { ...layout, [key]: limit } }
      assert.throws(() => decode(JSON.stringify(bad)))
    }
  }
  for (const theme of [6, -1, 999, '0'])
    assert.throws(() =>
      decode(JSON.stringify({ ...saved, game: { ...saved.game, theme } })),
    )
  for (const [kind, phase] of [
    ['classic', 'sleep'],
    ['sleeper', 'track'],
    ['detective', 'sprint'],
    ['dog', 'idle'],
  ]) {
    const o = saved.game.owners[0]
    o.kind = kind
    o.special.phase = phase
    assert.throws(() => decode(JSON.stringify(saved)))
  }
})
