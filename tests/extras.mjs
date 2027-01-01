import { cycle } from '../shared/domain/houses.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Action } from '../shared/domain/actions.ts'
import {
  Game,
  cell,
  pos,
  paths,
  start,
  distance,
} from '../shared/domain/game.ts'
import { Profile, awards } from '../shared/domain/profile.ts'

test('all special objects have different reachable cells; vents cross rooms', () => {
  for (let i = 0; i < 120; i++) {
    const game = new Game({ difficulty: i % 4, seed: i * 751 })
    for (const f of game.floors) {
      const all = [
        ...f.items.keys(),
        ...f.vents,
        f.chest,
        f.key,
        f.banana,
        ...f.webs,
      ]
      assert.equal(new Set(all).size, all.length)
      const reachable = paths(f.tiles, start)
      assert.ok(all.every((n) => reachable[n] >= 0))
      assert.notEqual(f.rooms[f.vents[0]], f.rooms[f.vents[1]])
      assert.notEqual(f.rooms[f.key], f.rooms[f.chest])
    }
  }
})
test('conduits go both ways without moving the neighbours', () => {
  const g = new Game({ difficulty: 3, seed: 10, round: 11 })
  const [a, b] = g.floor.vents
  const before = g.owners.map((o) => ({ ...o.enemy }))
  g.p = pos(a)
  assert.equal(g.interaction(), Action.useVent)
  g.action()
  assert.deepEqual(g.p, pos(b))
  g.action()
  assert.deepEqual(g.p, pos(a))
  assert.deepEqual(
    g.owners.map((o) => o.enemy),
    before,
  )
})
test('keys are floor-specific and each safe credits five wallet coins just once', () => {
  const g = new Game({ difficulty: 1, seed: 21 }),
    profile = new Profile()
  g.onReward = profile.reward.bind(profile)
  g.grace = 20
  g.p = pos(g.floor.chest)
  g.tick(0.01)
  assert.equal(profile.coins, 0)
  g.p = pos(g.floor.key)
  g.tick(0.01)
  g.z = 1
  g.p = pos(g.floor.chest)
  g.tick(0.01)
  assert.ok(!g.floor.unlocked)
  g.z = 0
  g.p = pos(g.floor.chest)
  g.tick(0.01)
  g.tick(0.01)
  assert.equal(profile.coins, 5)
  assert.equal(g.score, 0)
  assert.ok(profile.unlocked.includes('chest'))
})
test('banana protects against contact while the owner slips and can only be used once', () => {
  const g = new Game({ difficulty: 0, seed: 20 })
  g.grace = 0.2
  g.p = pos(g.floor.banana)
  g.tick(0.01)
  assert.equal(g.bananas, 1)
  g.p = pos(start)
  g.floor.tiles[start + 1] =
    g.floor.tiles[start - 1] =
    g.floor.tiles[start - 27] =
      0
  assert.equal(g.interaction(), Action.dropPeel)
  g.action()
  assert.equal(g.bananas, 0)
  const owner = g.owners[0]
  owner.enemy = { ...g.p }
  owner.hunt = 2
  g.grace = 0
  g.tick(0.01)
  assert.equal(g.result, '')
  assert.equal(g.floor.peels.size, 0)
  assert.ok(owner.slip > 2)
  const p = { ...owner.enemy }
  g.tick(0.1)
  assert.deepEqual(owner.enemy, p)
  for (let i = 0; i < 155; i++) g.tick(1 / 60)
  assert.equal(g.result, 'result.caught')
})
test('a web slows once and wears off', () => {
  const g = new Game({ difficulty: 0, seed: 51 })
  const web = [...g.floor.webs][0]
  g.grace = 10
  g.p = pos(web)
  g.tick(0.01)
  assert.equal(g.slow, 2)
  assert.ok(!g.floor.webs.has(web))
  g.p = pos(start)
  g.floor.tiles[start + 1] = 0
  g.tick(0.1, 1, 0)
  assert.ok(distance(pos(start), g.p) < 0.2)
  for (let i = 0; i < 120; i++) g.tick(1 / 60)
  assert.ok(g.slow <= 0)
})
test('night changes line of sight and challenge rotates themes', () => {
  const g = new Game({ difficulty: 3, seed: 61 })
  const o = g.owners[0]
  o.enemy = pos(start - 3)
  o.angle = 0.44
  g.floor.tiles.fill(0, start - 3, start + 1)
  g.tick(0.01)
  assert.ok(o.notice > 0)
  g.night = true
  g.tick(0.01)
  assert.equal(o.notice, 0)
  g.theme = 3
  g.costume = 2
  g.result = 'result.victory'
  const next = g.nextHouse()
  assert.equal(
    next.theme,
    cycle[(cycle.findIndex((h) => h.choice === 3) + 1) % cycle.length].choice,
  )
  assert.equal(next.night, true)
  assert.equal(next.costume, 2)
})
test('cosmetics never charge twice and awards and preferences survive a reload', () => {
  const p = new Profile()
  assert.equal(p.equip(1), false)
  assert.ok(p.reward('coin', 1))
  assert.equal(p.reward('coin', 9), '')
  assert.equal(p.equip(1), true)
  assert.equal(p.coins, 0)
  p.theme = 2
  p.night = true
  const saved = new Profile(JSON.stringify(p))
  assert.deepEqual(saved, p)
  assert.ok(saved.equip(0) && saved.equip(1))
  assert.equal(saved.coins, 0)
  assert(awards.length >= 35)
  assert.deepEqual(
    awards.slice(0, 20).map(([id]) => id),
    [
      'coin',
      'hide',
      'vent',
      'slip',
      'chest',
      'night',
      'clear',
      'challenge',
      'sneak',
      'escape',
      'joker',
      'secret',
      'tiptoe',
      'noTracks',
      'outRun',
      'unseen',
      'worksite',
      'goodDog',
      'district',
      'pair',
    ],
  )
})
