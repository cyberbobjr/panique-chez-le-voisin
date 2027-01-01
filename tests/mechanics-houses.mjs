import { devices } from '../shared/domain/catalog.generated.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  Game,
  W,
  cell,
  start,
  pos,
  distance,
  paths,
} from '../shared/domain/game.ts'
import { advanceMechanisms } from '../shared/domain/mechanics.ts'
import { blocked } from '../shared/domain/barriers.ts'
import { settings } from '../shared/domain/settings.ts'

const expected = [
  ['vacuum', 'creak'],
  ['gate', 'belt', 'sensor'],
  ['bridge', 'passage', 'armor'],
  ['wet', 'jet', 'tunnel'],
  ['flour', 'chocolate'],
  ['train', 'spring', 'car'],
]

test('1,020 houses with all crossings shut, then through a full cycle, across every theme, mode and Challenge tier', () => {
  let dogs = 0
  for (let i = 0; i < 1020; i++) {
    const theme = i % 6,
      mode = Math.floor(i / 6) % 5
    const seed = i * 65537,
      round = 1 + (Math.floor(i / 30) % 17)
    const args = { difficulty: mode, seed, round, bank: 0, theme }
    const g = new Game(args)
    const where =
      'seed ' +
      seed +
      ', mode ' +
      mode +
      ', theme ' +
      theme +
      ', round ' +
      round
    const rerolled = new Game(args)
    assert.deepEqual(g.mechanisms, rerolled.mechanisms, where)
    assert.deepEqual(g.neighborhood, rerolled.neighborhood, where)
    assert.deepEqual(g.floors, rerolled.floors, where)
    if (i < 60) {
      const legacy = new Game({ ...args, generator: 1 })
      const original = new Game({ ...args, generator: 2 })
      assert.deepEqual(original.floors, legacy.floors, where)
      for (const [z, f] of g.floors.entries()) {
        const { items, webs, ...plan } = f
        const { items: oldItems, webs: oldWebs, ...oldPlan } = legacy.floors[z]
        assert.deepEqual(plan, oldPlan, where)
        const required = ([, item]) => item === 'coin' || item === '🪶'
        assert.deepEqual(
          [...items].filter(required),
          [...oldItems].filter(required),
          where,
        )
        assert(
          [...webs].every((n) => oldWebs.has(n)),
          where,
        )
      }
      assert.deepEqual(g.owners, legacy.owners, where)
      assert.deepEqual(legacy.mechanisms.flat(), [], where)
      assert.equal(legacy.calendar.phase, 'off')
    }
    assert.equal(g.owners.length, mode === 3 && round >= 11 ? 2 : 1, where)
    assert.equal(g.secret, mode === 3 && round % 5 === 0, where)
    assert.equal(g.total, 20 * g.floors.length)
    assert.equal(
      g.calendar.phase,
      mode === 4 || (mode === 3 && round >= 3) ? 'calm' : 'off',
      where,
    )
    if (g.neighborhood.dog) {
      dogs++
      assert.equal(g.neighborhood.dog.phase, theme ? 'patrol' : 'sleep', where)
    }
    const barriers = []
    for (const [z, f] of g.floors.entries()) {
      if (z) assert.equal(f.down, g.floors[z - 1].up, where)
      const list = g.mechanisms[z],
        plan = f.tiles.slice(),
        a = f.fun
      assert.deepEqual(
        new Set(list.map((m) => devices[m.kind].effect)),
        new Set(expected[theme]),
        where,
      )
      const used = new Set([
        ...f.items.keys(),
        ...f.vents,
        ...f.webs,
        ...f.tvSpots,
        f.key,
        f.banana,
        f.chest,
        a.door,
        a.mate,
        a.tv,
        a.alarm,
        a.gold,
        a.box,
        a.soap,
        a.toy,
      ])
      const dog = g.neighborhood.dog
      if (!z && dog) {
        used.add(g.neighborhood.treat)
        used.add(cell(dog.p.x, dog.p.y))
      }
      for (const m of list) {
        for (const n of m.cells) {
          assert.equal(f.tiles[n], 0, where)
          assert(!used.has(n), where)
          used.add(n)
          for (const entrance of [start, start - W, f.up, f.down])
            assert(
              distance(pos(entrance), pos(n)) >
                (devices[m.kind].effect === 'sensor' ? settings(g).range : 2),
              where,
            )
        }
        if (['train', 'gate', 'bridge'].includes(devices[m.kind].effect)) {
          for (const n of devices[m.kind].effect === 'train' ? [m.n] : m.cells)
            plan[n] = 1
          barriers.push({ m, z, phases: new Set() })
        }
      }
      const route = paths(plan, start)
      assert(
        plan.every((v, n) => v || route[n] !== -1),
        where,
      )
      for (const n of [f.up, f.down, ...f.items.keys()])
        assert(route[n] >= 0, where)
    }
    for (let k = 0; k < settings(g).cycle * 10 + 1; k++) {
      advanceMechanisms([g], 0.1)
      for (const { m, z, phases } of barriers) {
        phases.add(m.phase)
        assert.equal(blocked(g, z, m.n), m.phase === 'active', where)
      }
    }
    for (const { phases } of barriers)
      assert.deepEqual(
        [...phases],
        ['idle', 'warning', 'active', 'recovery'],
        where,
      )
    for (const [z, list] of g.mechanisms.entries())
      for (const m of list)
        assert.equal(g.floors[z].tiles[cell(m.p.x, m.p.y)], 0, where)
  }
  assert(dogs > 0)
})
