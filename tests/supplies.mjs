import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, pos, distance } from '../frontend/domain/game.ts'
import { Power } from '../frontend/domain/supplies.ts'
import { advanceEvents } from '../frontend/domain/events.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'

const { speed, disguise, magnet, clock, feather } = Power
const powers = [
  [disguise, speed, clock],
  [disguise, clock],
  [speed, clock, disguise],
  [magnet, clock],
  [speed, magnet, disguise],
  [clock, magnet],
]

test('themed power-ups and traps preserve objectives, cast and mechanisms', () => {
  for (const [theme, pool] of powers.entries())
    for (const mode of [0, 1, 2, 3, 4]) {
      const args = [mode, 31, 11, 0, undefined, [], theme]
      const game = new Game(...args)
      const original = new Game(...args, 2)
      assert.deepEqual(original.mechanisms, game.mechanisms)
      assert.deepEqual(original.neighborhood, game.neighborhood)
      for (const g of [game, original])
        assert.deepEqual(decode(encode(g)).floors, g.floors)
      for (const [z, floor] of game.floors.entries()) {
        const bonuses = [...floor.items.values()].filter(
          (item) => item !== 'coin',
        )
        const count = Math.min(pool.length, 3 - game.difficulty)
        const wanted = Array.from(
          { length: count },
          (_, i) => pool[(z + i) % pool.length],
        )
        assert.deepEqual(bonuses, [feather, ...wanted])
        assert(floor.webs.size <= ([0, 2].includes(theme) ? 1 : 0))
        for (const n of floor.webs)
          for (const [m, item] of floor.items)
            if (item !== 'coin') assert(distance(pos(m), pos(n)) > 1.5)
      }
    }
})

test('a save cannot exceed its reward budget on one floor or across the house', () => {
  for (const generator of [2, 3]) {
    const g = new Game(3, 31, 11, 0, undefined, [], 5, generator)
    Object.assign(g.calendar, {
      kind: 'rain',
      phase: 'warning',
      left: 1,
      serial: 1,
      duration: 15,
    })
    advanceEvents([g], 1)
    const limit = generator === 2 ? 6 : 3
    assert.equal(decode(encode(g)).calendar.items.length, limit * 3)
    g.calendar.earned = limit * 3 + 1
    assert.throws(() => decode(encode(g)))
    g.calendar.earned = limit * 3
    assert.throws(() => decode(encode(g)))
    g.calendar.items[0].taken = true
    g.calendar.collected = 1
    g.calendar.earned = 1
    assert.equal(decode(encode(g)).calendar.earned, 1)
    g.calendar.items[0].taken = false
    g.calendar.collected = 0
    g.calendar.earned = 0
    const target = g.calendar.items.at(-1)
    target.z = 0
    target.n = g.floor.up
    assert.throws(() => decode(encode(g)))
  }
})

test('temporary rewards keep their spacing and leave three reachable on a dense floor', () => {
  for (const kind of ['party', 'rain'])
    for (let theme = 0; theme < 6; theme++)
      for (const mode of [3, 4]) {
        const g = new Game(mode, 31, 11, 0, undefined, [], theme)
        Object.assign(g.calendar, {
          kind,
          phase: 'warning',
          left: 1,
          serial: 1,
          duration: kind === 'rain' ? 15 : 12,
        })
        advanceEvents([g], 1)
        for (const [z] of g.floors.entries()) {
          const items = g.calendar.items.filter((item) => item.z === z)
          const limit = [5, 4, 5, 4, 5, 4][theme] - Number(mode === 3)
          assert.equal(items.length, limit)
          for (const [i, a] of items.entries())
            for (const b of items.slice(i + 1))
              assert(distance(pos(a.n), pos(b.n)) >= 2)
        }
        assert.deepEqual(decode(encode(g)).calendar, g.calendar)
      }
})
