import test from 'node:test'
import assert from 'node:assert/strict'
import { Action } from '../shared/domain/actions.ts'
import {
  Game,
  cell,
  pos,
  paths,
  start,
  W,
  H,
  icons,
  distance,
} from '../shared/domain/game.ts'

function advance(game, frames, x = 0, y = 0) {
  for (let f = 0; f < frames; f++) game.tick(1 / 60, x, y)
}

test('random houses are reproducible and every collectible and stair is accessible', () => {
  for (let i = 0; i < 300; i++) {
    const g = new Game({ difficulty: i % 3, seed: i * 71377 })
    assert.equal(g.floors.length, (i % 3) + 1)
    if (i < 10) assert.deepEqual(g.floors, new Game({ difficulty: i % 3, seed: i * 71377 }).floors)
    for (const [z, f] of g.floors.entries()) {
      const access = paths(f.tiles, start)
      if (z) assert.equal(f.down, g.floors[z - 1].up)
      for (const n of [start, cell(2, 2), f.up, f.down, ...f.items.keys()]) {
        assert.equal(f.tiles[n], 0)
        assert.notEqual(access[n], -1)
      }
      assert.equal([...f.items.values()].filter((x) => x === 'coin').length, 20)
      assert.equal(f.items.size, 24 - (i % 3))
      const legacy = new Game({
        difficulty: i % 3,
        seed: i * 71377,
        round: 1,
        bank: 0,
        previous: [],
        theme: 0,
        generator: 1,
      })
      assert.equal(legacy.floors[z].items.size, 27 - 2 * (i % 3))
      assert.equal([...f.items.values()].filter((v) => v === '🪶').length, 1)
      assert.ok(f.tiles.some((v) => [5, 6, 7].includes(v)))
    }
  }
})
test('stairs preserve coins and connect all three floors', () => {
  const g = new Game({ difficulty: 2, seed: 42 })
  for (let z = 0; z < 3; z++) {
    const coin = [...g.floor.items].find(([, v]) => v === 'coin')[0]
    g.p = pos(coin)
    g.tick(0.01)
    assert.ok(!g.floor.items.has(coin))
    if (z !== 2) {
      g.p = pos(g.floor.up)
      assert.equal(g.interaction(), Action.goUp)
      g.action()
      assert.equal(g.z, z + 1)
    }
  }
  assert.equal(g.score, 3)
  for (let z = 2; z > 0; z--) {
    g.p = pos(g.floor.down)
    assert.equal(g.interaction(), Action.goDown)
    g.action()
    assert.equal(g.z, z - 1)
  }
  assert.equal(
    [...g.floor.items.values()].filter((v) => v === 'coin').length,
    19,
  )
})
test('clock, magnet, speed, invisibility and their expiry', () => {
  const g = new Game({ difficulty: 0, seed: 7 })
  g.floor.items.clear()
  for (const icon of icons.slice(0, 5)) {
    g.floor.items.set(start, icon)
    g.tick(0.01)
  }
  assert.ok(g.time > 194.9 && g.time < 195)
  assert.ok(g.speed > 4.9 && g.ghost > 4.9 && g.magnet > 9.9)
  g.floor.items.clear()
  g.floor.items.set(start + 2, 'coin')
  g.owners[0].enemy = { ...g.p }
  g.tick(0.01)
  assert.equal(g.result, '')
  assert.equal(g.score, 1)
  g.owners[0].enemy = pos(cell(2, 2))
  advance(g, 305)
  assert.ok(g.speed < 0 && g.ghost < 0 && g.magnet > 0)
  advance(g, 300)
  assert.ok(g.magnet < 0)
})
test('last coin wins and freezes the simulation', () => {
  const g = new Game({ difficulty: 0, seed: 13 })
  g.score = 19
  g.floor.items.set(start, 'coin')
  g.tick(0.01)
  assert.equal(g.result, 'result.victory')
  const time = g.time
  advance(g, 60)
  assert.equal(g.time, time)
})
test('timeout and capture preserve score', () => {
  const g = new Game({ difficulty: 1, seed: 1 })
  g.score = 8
  g.time = 0.1
  advance(g, 7)
  assert.equal(g.result, 'result.timeout')
  assert.equal(g.score, 8)
  const h = new Game({ difficulty: 0, seed: 1 })
  h.owners[0].enemy = { ...h.p }
  h.score = 3
  h.tick(0.01)
  assert.equal(h.result, 'result.caught')
  assert.equal(h.score, 3)
})
test('solid walls stop both movement and vision', () => {
  const g = new Game({ difficulty: 0, seed: 23 })
  g.owners[0].enemy = pos(start - 3)
  g.floor.tiles[start - 2] = 1
  g.floor.tiles[start - 1] = 0
  g.floor.items.clear()
  advance(g, 45, -1)
  assert.ok(g.p.x >= 12.24)
  assert.ok(g.owners[0].hunt <= 0)
})
test('visible target triggers warning then pursuit and capture', () => {
  const g = new Game({ difficulty: 0, seed: 12 })
  g.owners[0].enemy = pos(start - 3)
  g.floor.tiles.fill(0, start - 3, start + 1)
  advance(g, 10)
  assert.ok(g.owners[0].notice > 0 && g.owners[0].hunt <= 0)
  advance(g, 40)
  assert.ok(g.owners[0].hunt > 0)
  advance(g, 100)
  assert.equal(g.result, 'result.caught')
})
test('hiding protects the player and action lets them out', () => {
  const g = new Game({ difficulty: 0, seed: 99 })
  g.floor.tiles[start + 1] = 6
  g.action()
  assert.ok(g.hidden)
  g.owners[0].enemy = { ...g.p }
  advance(g, 4, 1, 0)
  assert.equal(g.result, '')
  assert.equal(distance(g.p, pos(start)), 0)
  g.action()
  assert.ok(!g.hidden)
})
test('neighbour uses stairs and never walks through furniture', () => {
  for (let seed = 0; seed < 12; seed++) {
    const g = new Game({ difficulty: 1, seed })
    g.p = pos(g.floor.up)
    g.action()
    g.ghost = 100
    for (let f = 0; f < 2400 && g.owners[0].ez !== g.z; f++) {
      g.tick(1 / 60)
      assert.equal(
        g.floors[g.owners[0].ez].tiles[
          cell(g.owners[0].enemy.x, g.owners[0].enemy.y)
        ],
        0,
      )
    }
    assert.equal(g.owners[0].ez, 1)
  }
})

test('challenge carries points through unlimited houses, loss stops progression', () => {
  let game = new Game({ difficulty: 3, seed: 56 })
  for (let i = 1; i <= 16; i++) {
    assert.equal(game.round, i)
    assert.equal(game.floors.length, Math.min(3, 1 + Math.floor((i - 1) / 2)))
    assert.equal(game.time, 180)
    assert.equal(game.score, 0)
    assert.throws(() => game.nextHouse())
    const first = game.alertness
    for (const [z, floor] of game.floors.entries()) {
      game.z = z
      game.grace = 20
      for (const [n, v] of [...floor.items])
        if (v === 'coin') {
          assert.equal(game.result, '')
          game.p = pos(n)
          game.tick(0.01)
        }
    }
    assert.ok(game.cleared)
    const points = game.points
    const peak = game.alertness
    game = game.nextHouse()
    assert.equal(game.points, points)
    assert.ok(game.alertness > first && game.alertness > peak)
  }
  game.time = 0.01
  game.tick(0.02)
  assert.equal(game.result, 'result.timeout')
  assert.throws(() => game.nextHouse())
})
function listening() {
  const g = new Game({ difficulty: 0, seed: 20 })
  g.floor.items.clear()
  g.floor.tiles.fill(0, start - 5, start + 4)
  g.owners[0].enemy = pos(start - 2)
  g.owners[0].angle = Math.PI
  g.owners[0].target = start - 5
  return g
}
test('only real, loud movement attracts the neighbour to the last sound', () => {
  const g = listening()
  const sounds = []
  g.sound = (name) => sounds.push(name)
  advance(g, 17, -1, 0)
  assert.ok(sounds.includes('step'))
  assert.ok(g.owners[0].heard > 0)
  assert.equal(g.owners[0].target, start - 1)
  const quiet = listening()
  advance(quiet, 60, -0.34)
  assert.equal(quiet.owners[0].heard > 0, false)
  const still = listening()
  still.floor.tiles[start + 1] = 1
  advance(still, 50, 1)
  assert.equal(still.moving, false)
  assert.ok(still.pulse <= 0)
  const far = listening()
  far.owners[0].enemy = pos(start - 4)
  advance(far, 17, -1)
  assert.ok(far.owners[0].heard <= 0)
  const later = listening()
  later.elapsed = 179
  later.owners[0].enemy = pos(start - 4)
  advance(later, 17, -1)
  assert.ok(later.owners[0].heard > 0)
})
test('feather silences even boosted steps without hiding the player', () => {
  const g = listening(),
    sounds = []
  g.sound = (name) => sounds.push(name)
  g.floor.items.set(start, '🪶')
  g.tick(0.01)
  assert.equal(g.silence, 10)
  g.speed = 5
  advance(g, 13, 1)
  assert.ok(!sounds.includes('step') && g.owners[0].heard <= 0)
  g.owners[0].enemy = pos(start)
  g.owners[0].angle = 0
  g.tick(0.01)
  assert.ok(g.owners[0].notice > 0)
  g.grace = 15
  advance(g, 600)
  assert.ok(g.silence <= 0)
  g.grace = 0
  advance(g, 19, 1)
  assert.ok(sounds.includes('step'))
})
test('room layouts keep doorways open and furniture against walls', () => {
  for (let i = 0; i < 100; i++) {
    const { tiles, rooms } = new Game({ difficulty: 0, seed: i * 2183 }).floor
    for (const [n, v] of tiles.entries()) {
      if (!rooms[n] && !v)
        for (const d of [1, -1, W, -W]) assert.ok(Math.abs(tiles[n + d]) < 2)
      if (v > 1 && v !== 10)
        assert.ok([1, -1, W, -W].some((d) => tiles[n + d] === 1))
      if (v < 0) assert.equal(tiles[n - 1], -v)
      if (v === 4 || v === 13) assert.equal(rooms[n], 4)
    }
  }
})

test('only challenge houses after 10 have a second owner', () => {
  for (const d of [0, 1, 2]) assert.equal(new Game({ difficulty: d, seed: 30, round: 11 }).owners.length, 1)
  const ten = new Game({ difficulty: 3, seed: 30, round: 10 })
  assert.equal(ten.owners.length, 1)
  ten.result = 'result.victory'
  const eleven = ten.nextHouse()
  assert.equal(eleven.owners.length, 2)
  assert.equal(new Game({ difficulty: 3, seed: 30, round: 99 }).owners.length, 2)
  const [a, b] = eleven.owners
  assert.notEqual(a.enemy.x, b.enemy.x)
  advance(eleven, 4)
  assert.notEqual(a.route, b.route)
  assert.notEqual(a.target, b.target)
})
test('each owner sees, hears and catches independently', () => {
  for (const index of [0, 1]) {
    const g = new Game({ difficulty: 3, seed: 77, round: 11 })
    const owner = g.owners[index],
      other = g.owners[1 - index]
    g.floor.tiles.fill(0, start - 4, start + 3)
    g.floor.items.clear()
    owner.enemy = pos(start - 3)
    owner.angle = Math.PI
    owner.target = start - 4
    advance(g, 17, -1, 0)
    assert.ok(owner.heard > 0 && other.heard <= 0)
    owner.angle = 0
    advance(g, 21)
    assert.ok(owner.hunt > 0 && other.hunt <= 0)
    owner.enemy = { ...g.p }
    g.tick(0.01)
    assert.equal(g.result, 'result.caught')
  }
})
test('WC and sinks protect against both owners until the player exits', () => {
  for (const fixture of [12, 16]) {
    const g = new Game({ difficulty: 3, seed: 47, round: 11 })
    const spot = g.floor.tiles.findIndex(
      (v, i) => v === fixture && g.floor.rooms[i] === 8,
    )
    assert.ok(spot >= 0)
    const entrance = [1, -1, W, -W]
      .map((d) => spot + d)
      .find((k) => !g.floor.tiles[k])
    g.p = pos(entrance)
    assert.equal(g.interaction(), Action.hide)
    g.action()
    assert.deepEqual(g.focus, pos(spot))
    for (const o of g.owners) o.enemy = { ...g.p }
    advance(g, 10, 1)
    assert.equal(g.result, '')
    assert.equal(g.interaction(), Action.leaveHiding)
    g.action()
    assert.deepEqual(g.focus, pos(entrance))
    assert.ok(!g.hidden)
  }
})
test('second owner can prevent hiding during a chase', () => {
  const g = new Game({ difficulty: 3, seed: 87, round: 11 })
  g.floor.tiles[start + 1] = 12
  const other = g.owners[1]
  other.enemy = { ...g.p }
  other.hunt = 2
  g.action()
  assert.equal(g.hidden, false)
})

test('sight rays stop at wall edges or at the range limit', () => {
  const g = new Game({ difficulty: 0, seed: 42 })
  const tiles = g.floors[0].tiles
  tiles.fill(0)
  const o = { ez: 0, enemy: { x: 4.5, y: 4.5 } }
  tiles[4 * W + 6] = tiles[2 * W + 4] = tiles[6 * W + 6] = 1
  assert.equal(g.rayDistance(o, 1, 0, 5), 1.5)
  assert.equal(g.rayDistance(o, 0, -1, 5), 1.5)
  assert.equal(g.rayDistance(o, 1, 0, 1), 1)
  assert.ok(
    Math.abs(
      g.rayDistance(o, Math.SQRT1_2, Math.SQRT1_2, 5) - 1.5 * Math.SQRT2,
    ) < 1e-8,
  )
})
