import { playable } from '../shared/domain/houses.ts'
import { events } from '../shared/domain/catalog.generated.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Game, pos, paths, start, distance } from '../shared/domain/game.ts'
import { Duo, still } from '../shared/domain/duo.ts'
import { Session } from '../frontend/application/session.ts'
import { decode, encode } from '../frontend/application/snapshot.ts'
import { advanceEvents, eventKinds } from '../shared/domain/events.ts'
import {
  bounds,
  chooseTheme,
  presets,
  rotateTheme,
  settings,
} from '../shared/domain/settings.ts'
import { defaults, validRules } from '../shared/domain/rules.ts'
import { standard } from '../shared/domain/neighbors.ts'
import { awards } from '../shared/domain/profile.ts'

function store() {
  const values = new Map()
  return {
    read: (k) => values.get(k),
    write: (k, v) => {
      values.set(k, v)
      return true
    },
  }
}
function fixture(kind, theme = 0) {
  const houses = structuredClone(presets)
  houses[3].events = eventKinds.map((k) => Number(k === kind))
  const neighbors = structuredClone(standard)
  neighbors.weights[1].fill(0)
  neighbors.weights[1][0] = 100
  const g = new Game({
    difficulty: 4,
    seed: 123,
    round: 1,
    bank: 0,
    rules: { ...defaults, houses, neighbors },
    previous: [],
    theme,
  })
  g.started = true
  return g
}
function active(g) {
  advanceEvents([g], settings(g).delay + settings(g).warning)
  assert.equal(g.calendar.phase, 'active')
}
test('legacy schemas, original 1.7 house and damaged checkpoint are never overwritten on read', () => {
  const text = readFileSync(
    new URL('./fixtures/house11-v170.json', import.meta.url),
    'utf8',
  )
  const s = store()
  s.write('panique-run-v1', text)
  const g = new Session(s).saved
  const old = JSON.parse(text).game
  assert.equal(g.generator, 1)
  assert.equal(g.started, true)
  assert.deepEqual(g.mechanisms.flat(), [])
  assert.equal(g.calendar.phase, 'off')
  assert.deepEqual(g.neighborhood, old.neighborhood)
  assert.deepEqual(
    g.owners.map((o) => [o.kind, o.enemy]),
    old.owners.map((o) => [o.kind, o.enemy]),
  )
  for (const [z, f] of g.floors.entries()) {
    const data = old.floors[z]
    assert.deepEqual([...f.items], data.items)
    assert.deepEqual(f.fun, data.fun)
    assert.deepEqual(f.vents, data.vents)
    assert.deepEqual(f.tiles, new Game({ difficulty: 3, seed: 7890, round: 11 }).floors[z].tiles)
  }
  assert.equal(s.read('panique-run-v1'), text)
  assert.deepEqual(decode(encode(g)).mechanisms, g.mechanisms)
  s.write('panique-run-v1', '{')
  const broken = new Session(s)
  assert.equal(broken.checkpoint(broken.start(4)), false)
  const challenge = broken.start(3)
  challenge.score = challenge.total
  challenge.result = 'result.victory'
  assert.equal(broken.finish(challenge).saved, false)
  assert.deepEqual([broken.saved.round, broken.saved.bank], [2, 20])
  assert.equal(s.read('panique-run-v1'), '{')
})
test('bounds, thresholds, no automatic repeat and manual preference, configuration frozen per game', async () => {
  const rules = {
    ...defaults,
    houses: structuredClone(presets),
    surprises: { seconds: 96, owners: 2, chasePercent: 88 },
  }
  assert(validRules(rules))
  assert(validRules(defaults))
  for (const [k, [min, max]] of Object.entries(bounds))
    for (const v of [min - 1, max + 1, null, '3', min + 0.5]) {
      const r = structuredClone(rules)
      r.houses[2][k] = v
      assert(!validRules(r), k)
    }
  for (const change of [
    (h) => h[0].events.fill(1),
    (h) => h[2].weights.fill(0),
    (h) => (h[6].from = 2),
    (h) => h[7].events.push(1),
    (h) => (h[0].extra = 0),
    (h) => (h[2].weights[5] = -1),
    (h) => (h[3].events[0] = 2),
  ]) {
    const r = structuredClone(rules)
    change(r.houses)
    assert(!validRules(r))
  }
  const themes = new Set()
  for (let i = 0; i < 6; i++) themes.add(rotateTheme(rules, i, 0, 3))
  assert.equal(themes.size, 6)
  for (let seed = 0; seed < 100; seed++)
    assert.notEqual(chooseTheme(rules, 1, 6, seed, 3), 3)
  rules.houses[3].weights = [0, 0, 0, 0, 0, 5]
  assert.equal(chooseTheme(rules, 4, 0, 9), 0)
  assert.equal(chooseTheme(rules, 4, 6, 9), 5)
  const s = new Session(store())
  s.profile.theme = 6
  await s.configuration.refresh({ rules: async () => rules })
  const g = s.start(4)
  assert.deepEqual(
    [g.theme, g.duration, g.owners.length, g.difficulty],
    [5, 96, 2, 1],
  )
  await s.configuration.refresh({ rules: async () => defaults })
  assert.equal(g.duration, 96)
  assert.equal(s.start(4).duration, 180)
  for (const mode of [0, 1, 2])
    assert.equal(s.start(mode).calendar.phase, 'off')
})
for (const kind of eventKinds)
  test(
    kind +
      ' · warning, exact duration and saved phase on both sides of each transition',
    () => {
      let g = fixture(kind)
      g.night = true
      const { delay, warning, duration, rest } = settings(g)
      const stages = [
        [delay, 'calm'],
        [warning, 'warning'],
        [
          events[kind].duration === 'duration'
            ? duration
            : events[kind].duration,
          'active',
        ],
        [rest, 'calm'],
      ]
      for (const [length, phase] of stages) {
        assert.equal(g.calendar.phase, phase)
        if (phase === 'active') {
          assert.equal(g.calendar.kind, kind)
          assert.equal(g.owners.length, 1)
          if (events[kind].effect === 'dog') {
            assert(g.neighborhood.dog && g.neighborhood.treat >= 0)
            assert(distance(g.neighborhood.dog.p, g.p) > 6)
            g.p = pos(g.neighborhood.treat)
            g.advancePlayer(0.01, 0, 0)
            assert(g.kit.treat)
            g.p = { ...g.neighborhood.dog.p }
            g.action()
            assert.equal(g.neighborhood.dog.phase, 'eat')
          }
          if (events[kind].effect === 'clean')
            for (const list of g.mechanisms)
              assert(list.filter((m) => m.temporary).length >= 2)
          if (events[kind].reward) {
            assert.equal(g.calendar.items.length, 10)
            for (const { z, n } of g.calendar.items) {
              const f = g.floors[z]
              assert(!f.items.has(n) && paths(f.tiles, start)[n] >= 0)
              assert(!g.mechanisms[z].some((m) => m.cells.includes(n)))
            }
          }
        }
        advanceEvents([g], length - 0.01)
        assert.equal(g.calendar.phase, phase)
        const b = decode(encode(g))
        assert.deepEqual(b.calendar, g.calendar)
        assert.deepEqual(b.neighborhood, g.neighborhood)
        assert.deepEqual(b.mechanisms, g.mechanisms)
        for (const game of [b, g]) advanceEvents([game], 0.01)
        assert.deepEqual(b.calendar, g.calendar)
        assert.notEqual(b.calendar.phase, phase)
        assert.equal(b.night, true)
        if (phase === 'active') {
          assert.equal(b.neighborhood.dog, null)
          assert.equal(b.calendar.items.length, 0)
          assert(!b.mechanisms.flat().some((m) => m.temporary))
        }
        g = decode(encode(b))
      }
    },
  )
test('permanent dog is preserved and a temporary tracker never doubles it', () => {
  const g = new Game({
    difficulty: 3,
    seed: 31,
    round: 11,
    bank: 460,
    rules: defaults,
    previous: [],
    theme: 0,
  })
  assert.deepEqual(g.neighborhood, new Game({ difficulty: 3, seed: 31, round: 11, bank: 460 }).neighborhood)
  const dog = g.neighborhood.dog
  assert.equal(dog.phase, 'sleep')
  for (let i = 0; i < 500; i++) {
    advanceEvents([g], 1)
    assert.notEqual(g.calendar.kind, 'dog')
    assert.equal(g.neighborhood.dog, dog)
  }
})
for (const [kind, id] of [
  ['rain', 'pockets'],
  ['party', 'birthday'],
])
  test(
    kind +
      ' · shared simultaneous contacts, one wallet payment even after stale resume',
    () => {
      const g = fixture(kind)
      active(g)
      const duo = new Duo(4, g.rules, g)
      const db = store(),
        s = new Session(db)
      for (let i = 0; i < 3; i++) {
        for (const p of duo.players) p.p = pos(g.calendar.items[i].n)
        duo.tick(0.01, [still(), still()])
        assert.equal(g.calendar.earned, i + 1)
        assert.equal(g.score, 0)
        assert.equal(g.neighborhood.awards.includes(id), i === 2)
        assert(s.payEvent(g))
        assert(!s.payEvent(duo.players[1]))
        const copy = decode(encode(g))
        const after = new Session(db)
        assert(!after.payEvent(copy))
        assert.equal(after.profile.coins, i + 1)
        assert.equal(copy.calendar.items[i].taken, true)
      }
      assert.deepEqual(duo.frame(1).self.calendar, g.calendar)
      assert.deepEqual(g.neighborhood.awards, [id])
    },
  )
test('finish in darkness, all distinct wins, Surprises and chocolate, no replay after reload', () => {
  const db = store()
  let s = new Session(db)
  for (const { choice: theme } of playable) {
    const g = fixture('blackout', theme)
    g.result = 'result.victory'
    assert(!s.houseRewards(g).includes('surprise'))
    assert(!s.houseRewards(g).includes('stars'))
    g.result = ''
    active(g)
    g.motion.chocolate = theme === 4
    g.score = g.total - 1
    g.p = pos([...g.floor.items].find(([, v]) => v === 'coin')[0])
    g.tick(1 / 60)
    assert.equal(g.calendar.phase, 'off')
    const ids = s.houseRewards(g)
    assert.equal(ids.includes('explorer'), theme === playable.at(-1).choice)
    assert.equal(ids.includes('chocolate'), theme === 4)
    if (!theme) assert.deepEqual(ids, ['stars', 'surprise'])
    for (const id of ids) s.profile.reward(id, 0)
    s.saveProfile()
    s = new Session(db)
    assert.deepEqual(s.houseRewards(g), [])
  }
  assert.deepEqual(
    s.profile.visited,
    playable.map((h) => h.choice),
  )
  for (const [id, title] of awards.slice(20)) {
    const fresh = new Session(store())
    assert.equal(fresh.profile.reward(id, 0), title)
    fresh.saveProfile()
    assert.equal(new Session(fresh.store).profile.reward(id, 0), '')
  }
})
test('rain can be ignored to win, solo and duo day/night records never overlap Normal', () => {
  const s = new Session(store()),
    g = fixture('rain')
  active(g)
  g.score = g.total - 1
  g.p = pos([...g.floor.items].find(([, v]) => v === 'coin')[0])
  g.tick(1 / 60)
  assert.equal(g.result, 'result.victory')
  assert.equal(g.calendar.earned, 0)
  s.finish(g)
  assert.deepEqual(s.records(4, false), [40, 40])
  assert.deepEqual(s.records(4, true), [0, 0])
  assert.deepEqual(s.records(1, false), [0, 0])
  g.night = true
  s.finishDuo(g)
  assert.deepEqual(s.records(9, true), [40, 40])
  assert.deepEqual(s.records(9, false), [0, 0])
})
test('malformed hazards and invalid event state rejected', () => {
  const bad = JSON.parse(encode(new Game({ difficulty: 1, seed: 234 })))
  Object.assign(bad.game.calendar, { earned: 3, serial: 1, lived: true })
  assert.throws(() => decode(JSON.stringify(bad)))
  const g = fixture('party', 5)
  active(g)
  for (const mutate of [
    (s) => (s.generator = 4),
    (s) => (s.mode = 1),
    (s) => (s.motion.jump = 0.4),
    (s) => (s.mechanisms[0][0].cells[0] = 0),
    (s) => (s.calendar.left = -1),
    (s) => (s.calendar.earned = 999),
    (s) => s.calendar.items.push(s.calendar.items[0]),
  ]) {
    const x = JSON.parse(encode(g))
    mutate(x.game)
    assert.throws(() => decode(JSON.stringify(x)))
  }
})

test('duo sends a complete preview, then only the mechanisms on each visible floor', () => {
  const g = fixture('clean', 5)
  const duo = new Duo(4, g.rules, g)
  assert.deepEqual(duo.frame(0, true).self.mechanisms, g.mechanisms)
  duo.players[1].z = 1
  for (const i of [0, 1]) {
    const frame = duo.frame(i)
    assert.deepEqual(frame.self.mechanisms[i], g.mechanisms[i])
    assert.deepEqual(frame.self.mechanisms[1 - i], [])
  }
})

test('a pending solo receipt survives sixteen paid duo houses and reports failed writes', () => {
  const db = store(),
    s = new Session(db),
    g = fixture('rain')
  active(g)
  g.p = pos(g.calendar.items[0].n)
  g.tick(1 / 60)
  assert(s.payEvent(g))
  s.checkpoint(g)
  for (let seed = 1; seed <= 16; seed++) {
    const game = new Game({ difficulty: 4, seed })
    game.calendar.earned = 1
    assert(s.payEvent(game))
  }
  const resumed = new Session(db)
  assert.equal(resumed.profile.coins, 17)
  assert.equal(resumed.payEvent(resumed.saved), false)
  const blocked = new Session({ read: () => null, write: () => false })
  assert.equal(blocked.payEvent(g), null)
  assert.equal(blocked.profile.coins, 1)
})
test('crossing into a bonus during the last playable tick counts in solo and duo', () => {
  for (const multi of [true, false]) {
    const g = fixture('rain', 4)
    active(g)
    const target = g.calendar.items.find(
      (item) => !item.z && !g.floor.tiles[item.n - 1],
    )
    g.p = pos(target.n)
    g.p.x -= 0.51
    g.calendar.left = 0.025
    if (multi)
      new Duo(4, g.rules, g).tick(1 / 60, [{ ...still(), x: 1 }, still()])
    else g.tick(1 / 60, 1, 0)
    assert.equal(target.taken, true)
    assert.equal(g.calendar.earned, 1)
  }
})
