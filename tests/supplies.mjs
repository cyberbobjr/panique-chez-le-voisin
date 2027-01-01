import { originalLayout } from '../shared/domain/layout.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, pos, distance, start } from '../shared/domain/game.ts'
import { Power, powerFor, powerIds } from '../shared/domain/supplies.ts'
import { advanceEvents } from '../shared/domain/events.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
import {
  timerBars,
  powerIcon,
} from '../frontend/adapters/browser/power-icons.ts'
import { Duo, still } from '../shared/domain/duo.ts'
import { defaults } from '../shared/domain/rules.ts'
import { collect } from '../shared/domain/pickups.ts'
import {
  languages,
  setLanguage,
  t,
  help,
} from '../frontend/adapters/browser/i18n.ts'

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
      const args = { difficulty: mode, seed: 31, round: 11, bank: 0, theme }
      const game = new Game({ ...args, generator: 3, limits: originalLayout })
      const original = new Game({ ...args, generator: 2 })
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
    const g = new Game({
      difficulty: 3,
      seed: 31,
      round: 11,
      bank: 0,
      previous: [],
      theme: 5,
      generator,
    })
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
        const g = new Game({
          difficulty: mode,
          seed: 31,
          round: 11,
          bank: 0,
          previous: [],
          theme,
        })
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

test('legacy tokens, timer refresh, immediate accumulation and mid-effect reload', () => {
  const g = new Game({ difficulty: 1, seed: 51 })
  assert.deepEqual(powerIds.slice(0, 5), ['⚡', '🕶️', '🧲', '⏰', '🪶'])
  for (const token of powerIds) {
    const entry = powerFor(token)
    assert.equal(Power[entry.id], token)
    assert(powerIcon(token))
  }
  assert.throws(() => g.receive('unknown'))
  const time = g.time
  for (const token of [speed, disguise, magnet, clock, feather])
    g.receive(token)
  g.advanceTimers(2)
  for (const token of [speed, disguise, magnet, clock, feather])
    g.receive(token)
  const copy = decode(encode(g))
  assert.equal(copy.time, time + 30)
  assert.deepEqual(
    timerBars(copy).map((b) => [b.icon, b.left, b.maximum]),
    [
      [speed, 5, 5],
      [disguise, 5, 5],
      [magnet, 10, 10],
      [feather, 10, 10],
    ],
  )
  copy.advanceTimers(5)
  assert.deepEqual(
    timerBars(copy).map((b) => b.icon),
    [magnet, feather],
  )
  copy.advanceTimers(5)
  assert.deepEqual(timerBars(copy), [])
  const bad = JSON.parse(encode(g))
  bad.game.powerSources = { speed: 'unknown' }
  assert.throws(() => decode(JSON.stringify(bad)))
  bad.game.powerSources = { speed: 'clock' }
  assert.throws(() => decode(JSON.stringify(bad)))
})

test('co-op same tick credits the clock once and only the collector gets a timer or web', () => {
  for (const item of [clock, magnet, speed, feather, disguise, 'web']) {
    const duo = new Duo(0, defaults, new Game({ difficulty: 0, seed: 31 }))
    const [a, b] = duo.players
    b.p = { ...a.p }
    if (item === 'web') a.floor.webs.add(start)
    else a.floor.items.set(start, item)
    const before = a.time
    duo.tick(0.1, [still(), still()])
    assert.equal(a.time, b.time)
    assert.equal(a.time, before - 0.1 + (item === clock ? 15 : 0))
    assert.equal(timerBars(b).length, 0)
    assert.equal(timerBars(a).length, item === clock || item === 'web' ? 0 : 1)
    assert.equal(a.slow > 0, item === 'web')
    assert(b.slow <= 0)
    assert.deepEqual(duo.frame(1).floor.items, duo.frame(0).floor.items)
    assert(!a.floor.items.has(start) && !a.floor.webs.has(start))
  }
})

test('magnet extends only the coin radius and locale never changes identification', () => {
  const g = new Game({ difficulty: 0, seed: 31 })
  g.receive(magnet)
  g.floor.items = new Map([
    [start + 1, clock],
    [start - 2, 'coin'],
  ])
  g.floor.webs.add(start + 1)
  collect(g)
  assert.equal(g.score, 1)
  assert.equal(g.floor.items.get(start + 1), clock)
  assert(g.floor.webs.has(start + 1))
  const raw = encode(new Game({ difficulty: 4, seed: 51 }))
  for (const language of languages) {
    setLanguage(language)
    assert.equal(encode(new Game({ difficulty: 4, seed: 51 })), raw)
    assert.equal(t('power.clock'), '+15 s')
    const description = t(help.find((key) => key === 'help.powers'))
    assert.match(description, /\+15 s/)
    assert.match(description, /10 s/)
    assert(!description.includes('{'))
  }
  setLanguage('fr')
})
