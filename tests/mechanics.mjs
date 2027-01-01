import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Action } from '../shared/domain/actions.ts'
import { Game, W, cell, pos, distance, start } from '../shared/domain/game.ts'
import { Duo, still } from '../shared/domain/duo.ts'
import { standard } from '../shared/domain/neighbors.ts'
import { settings } from '../shared/domain/settings.ts'
import { defaults } from '../shared/domain/rules.ts'
import { advanceMechanisms } from '../shared/domain/mechanics.ts'
import { blocked } from '../shared/domain/barriers.ts'
import { sensorRange } from '../shared/domain/device-signal.ts'
import { sheltered } from '../shared/domain/device-geometry.ts'
import { trainCars } from '../shared/domain/device-motion.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'

function house(theme, cast) {
  const neighbors = structuredClone(standard)
  if (cast) neighbors.weights[1] = neighbors.from.map((_, i) => cast[i] ?? 0)
  return new Game({
    difficulty: 1,
    seed: 42,
    round: 1,
    bank: 0,
    rules: { ...defaults, neighbors },
    previous: [],
    theme,
  })
}
const mechanism = (g, kind) => g.mechanisms[g.z].find((m) => m.kind === kind)
const earned = (g, name) =>
  g.neighborhood.awards.filter((id) => id === name).length
const resume = (g) => decode(encode(g))
const at = (p) => cell(p.x, p.y)

function walk(g, d, frames, speed = 1) {
  for (let i = 0; i < frames; i++)
    g.advancePlayer(
      1 / 60,
      Math.abs(d) === 1 ? d * speed : 0,
      Math.abs(d) === W ? (d / W) * speed : 0,
    )
}
const along = (m) =>
  Math.abs(Math.cos(m.angle)) > 0.5
    ? Math.sign(Math.cos(m.angle))
    : W * Math.sign(Math.sin(m.angle))

test('moving toys and vacuums turn on contact and cannot immobilize a player in a doorway', () => {
  // Seed 42 has a one-cell turnaround beside the doorway.
  for (const [theme, kind, seed] of [
    [5, 'car', 42],
    [5, 'car', 3],
    [0, 'vacuum', 3],
  ]) {
    const g = new Game({
      difficulty: 1,
      seed,
      round: 1,
      bank: 0,
      rules: defaults,
      previous: [],
      theme,
    }),
      m = mechanism(g, kind),
      d = along(m)
    const door = m.cells.findIndex((n) => !g.floor.rooms[n])
    assert(door > 0)
    g.p = pos(m.cells[door])
    m.p = pos(m.cells[door - 1])
    for (let i = 0; i < 60 && !m.pulse; i++) advanceMechanisms([g], 1 / 60)
    assert.equal(along(m), -d)
    assert.equal(g.motion.bump, 0.18)
    const h = resume(g)
    for (let i = 0; i < 20; i++) {
      advanceMechanisms([g], 1 / 60)
      advanceMechanisms([h], 1 / 60)
    }
    assert.deepEqual(g.mechanisms, h.mechanisms)
    assert(distance(g.p, m.p) > 0.7)
    walk(g, d, 20)
    assert.equal(g.motion.bump, 0)
    assert.notEqual(at(g.p), m.cells[door])
  }
})

test('creaking floor alerts once per run and wakes nearby sleepers, walking and feather do not', () => {
  for (const mode of ['run', 'quiet', 'feather']) {
    const g = house(0, [0, 100, 0, 0, 0, 0, 100]),
      o = g.owners[0]
    const m = mechanism(g, 'creak'),
      d = along(m),
      dog = g.neighborhood.dog
    assert.equal(dog.phase, 'sleep')
    o.special.phase = 'sleep'
    o.special.left = 5
    dog.p = o.enemy = pos(m.n + d)
    g.p = pos(m.n - d)
    const sounds = []
    g.sound = (name) => sounds.push(name)
    if (mode === 'feather') g.silence = 10
    const speed = mode === 'quiet' ? 0.34 : 1
    walk(g, d, Math.ceil(13 / speed), speed)
    walk(g, 0, 40)
    assert.equal(earned(g, 'quietFloor'), 0)
    if (mode === 'run') {
      assert.equal(o.special.phase, 'wake')
      assert.equal(o.target, m.n)
      assert.equal(dog.phase, 'wake')
      assert.equal(resume(g).neighborhood.dog.phase, 'wake')
      assert.equal(sounds.filter((x) => x === 'creak').length, 1)
      g.advancePatrols(0.81)
      assert.equal(dog.phase, 'bark')
      assert.equal(earned(g, 'sleepDog'), 0)
    } else {
      assert.equal(dog.phase, 'sleep')
      assert.equal(o.special.phase, 'sleep')
      assert.equal(earned(g, 'sleepDog'), 1)
      assert(!sounds.includes('creak'))
    }
    walk(g, d, Math.ceil(14 / speed), speed)
    assert.equal(earned(g, 'quietFloor'), mode === 'run' ? 0 : 1)
    assert.deepEqual(resume(g).neighborhood.awards, g.neighborhood.awards)
  }
})

test('two players can wait at a gate, on a bridge or on the crossing through the last warning frame', () => {
  for (const [theme, kind] of [
    [1, 'gate'],
    [2, 'bridge'],
    [5, 'train'],
  ]) {
    const g = house(theme),
      m = mechanism(g, kind)
    const party = new Duo(1, g.rules, g),
      [a, b] = party.players
    const d = Math.abs(m.cells[0] - m.cells[1]) === W ? 1 : W
    m.phase = 'warning'
    m.t = 0.899
    a.p = pos(m.n)
    advanceMechanisms(party.players, 0.04)
    assert.equal(m.phase, 'warning')
    b.p = pos(m.n)
    b.p.x += 0.71
    a.p = pos(start)
    advanceMechanisms(party.players, 3)
    assert.equal(m.phase, 'warning')
    b.p = pos(start)
    advanceMechanisms(party.players, 0.01)
    assert.equal(m.phase, 'active')
    assert(blocked(g, 0, m.n))
    assert.equal(resume(g).mechanisms[0][0].phase, 'active')
    a.p = pos(m.n - d)
    walk(a, d, 25)
    assert.equal(at(a.p), m.n - d)
    if (kind === 'gate') {
      g.owners[0].kind = 'handyman'
      g.owners[0].waypoint = m.n
      g.owners[0].enemy = pos(m.n + d)
      g.advancePatrols(0.1)
      assert.deepEqual(g.owners[0].enemy, pos(m.n + d))
      assert.equal(g.owners[0].special.job, '')
    }
    advanceMechanisms(party.players, 3)
    assert(!blocked(g, 0, m.n))
    walk(a, d, 24)
    assert.equal(at(a.p), m.n + d)
  }
})

test('conveyor adjusts speed only along its arrows and stops immediately, wet floor widens turns only while moving', () => {
  const g = house(1),
    m = mechanism(g, 'belt'),
    d = along(m)
  const speed = (direction) => {
    g.p = pos(m.cells[1])
    const before = { ...g.p }
    walk(g, direction, 3)
    const after = { ...g.p }
    walk(g, 0, 4)
    assert.deepEqual(g.p, after)
    return distance(before, after)
  }
  assert(speed(d) > speed(1) && speed(1) > speed(-d))
  const h = house(3),
    wet = mechanism(h, 'wet')
  h.p = pos(wet.cells[1])
  walk(h, W, 1)
  const y = h.p.y
  walk(h, 1, 1)
  assert(h.p.y > y)
  const after = { ...h.p }
  walk(h, 0, 20)
  assert.deepEqual(h.p, after)
  h.floor.tiles[wet.cells[1] + 1] = 1
  walk(h, 1, 50)
  assert(h.p.x <= after.x + 0.27)
})

test('sensor uses the visible beam, wall clipping and a per-device cooldown, with a badge for an unobserved crossing', () => {
  const g = house(1),
    m = mechanism(g, 'sensor'),
    o = g.owners[0]
  g.floor.items.clear()
  const sounds = []
  g.sound = (name) => sounds.push(name)
  m.angle = 0
  g.p = pos(m.n + 2)
  o.enemy = pos(m.n - 1)
  g.floor.tiles[m.n + 1] = 1
  assert.equal(sensorRange(g, m, 0), 0.5)
  walk(g, 0, 2)
  assert.equal(o.heard, 0)
  g.floor.tiles[m.n + 1] = 0
  walk(g, 0, 3)
  assert.equal(o.target, m.n + 2)
  assert(o.heard > 0 && !g.caught)
  assert.equal(sounds.filter((x) => x === 'sensor').length, 1)
  assert.equal(earned(g, 'laser'), 0)
  for (const seen of [true, false]) {
    const h = house(1),
      s = mechanism(h, 'sensor')
    h.floor.items.clear()
    h.floor.tiles.fill(0, s.n - 5, s.n + 6)
    h.p = pos(s.n - 2)
    s.angle = seen ? Math.PI : Math.PI / 2
    walk(h, 1, 100)
    assert.equal(earned(h, 'laser'), seen ? 0 : 1)
  }
})

test('secret passage is optional, discovered once, shared and usable both ways, armor only falls once', () => {
  const g = house(2),
    [a, b] = new Duo(1, g.rules, g).players
  const p = mechanism(g, 'passage'),
    armor = mechanism(g, 'armor')
  assert.equal(earned(g, 'royal'), 0)
  a.p = pos(p.n)
  b.p = pos(p.cells[1])
  assert.equal(a.interaction(), Action.revealPassage)
  a.action()
  assert.equal(b.interaction(), Action.crossPassage)
  b.action()
  assert.deepEqual(b.p, pos(p.n))
  a.action()
  assert.deepEqual(a.p, pos(p.cells[1]))
  assert.equal(earned(g, 'royal'), 1)
  a.p = pos(armor.n)
  b.p = pos(armor.n)
  a.owners[0].enemy = pos(armor.n + 1)
  assert.equal(earned(g, 'armor'), 0)
  walk(a, 0, 1)
  walk(b, 0, 1)
  assert.equal(a.owners[0].target, armor.n)
  assert.equal(armor.phase, 'active')
  const h = resume(g)
  advanceMechanisms([h], 0.6)
  assert.equal(mechanism(h, 'armor').phase, 'fallen')
  assert(!blocked(h, 0, armor.n))
  assert.equal(mechanism(h, 'passage').phase, 'open')
  const sounds = []
  h.sound = (name) => sounds.push(name)
  h.z = 1
  walk(h, 0, 10)
  h.z = 0
  walk(h, 0, 10)
  assert(!sounds.includes('armor'))
  assert.equal(earned(h, 'armor'), 1)
})

test('water impulse is bounded by furniture and grants immunity across neighboring jets', () => {
  const g = house(3),
    [a, b] = g.mechanisms[0].filter((m) => m.kind === 'jet')
  g.floor.tiles[a.n + 1] = 7
  g.floor.tiles[a.n - 1] = 7
  g.p = pos(a.n)
  a.phase = b.phase = 'active'
  walk(g, 0, 1)
  assert.equal(at(g.p), a.n)
  assert(g.p.x <= a.p.x + 0.26)
  g.p = pos(b.n)
  walk(g, 0, 30)
  assert.deepEqual(g.p, b.p)
  walk(g, 0, 48)
  assert(distance(g.p, b.p) > 0)
  assert(distance(g.p, b.p) <= settings(g).jet / 100 + 1e-8)
})

test('tunnel hides only its interior and requires full traversal, including after reload', () => {
  const g = house(3),
    m = mechanism(g, 'tunnel'),
    d = along(m)
  g.p = pos(m.n)
  assert(!sheltered(g))
  g.owners[0].enemy = pos(m.n)
  assert.equal(g.ray(g.owners[0], m.angle), 0.5)
  walk(g, d, 15)
  assert(sheltered(g) && !g.caught)
  assert.equal(earned(g, 'fish'), 0)
  const h = resume(g)
  walk(h, d, 14 * (m.cells.length - 2))
  assert(!sheltered(h))
  assert.equal(earned(h, 'fish'), 1)
  walk(h, -d, 14 * (m.cells.length - 1))
  assert.equal(earned(h, 'fish'), 1)
})

test('two chocolate puddles slow without stacking and a complete crossing marks a future victory', () => {
  const g = house(4),
    [a, b] = g.mechanisms[0].filter((m) => m.kind === 'chocolate')
  g.p = pos(a.n - along(a))
  walk(g, along(a), 12)
  assert(g.motion.sticky > 0 && !g.motion.chocolate)
  const h = resume(g)
  assert.equal(h.motion.sticky, g.motion.sticky)
  walk(h, along(a), 20)
  assert(h.motion.chocolate)
  const remaining = h.motion.sticky
  h.p = pos(b.n)
  walk(h, 0, 1)
  assert(h.motion.sticky < remaining)
  walk(h, 0, 60)
  assert.equal(h.motion.sticky, 0)
  const x = h.p.x
  walk(h, 1, 1)
  assert(Math.abs(h.p.x - x - 4.3 / 60) < 1e-8)
})

test('flour marks actual steps only, independently from scents and grants escape only after pursuit', () => {
  for (const chased of [true, false]) {
    const g = house(4, [0, 0, 100, 0, 0, 0, 100]),
      m = mechanism(g, 'flour')
    const o = g.owners[0],
      d = along(m)
    g.p = pos(m.n)
    walk(g, 0, 20)
    assert.equal(g.motion.flour, settings(g).steps)
    assert.equal(g.neighborhood.tracks.length, 0)
    o.hunt = chased ? 2 : 0
    o.special.escaped = chased
    walk(g, d, 14)
    assert.equal(g.motion.flour, settings(g).steps - 1)
    const h = resume(g)
    h.z = 1
    const n = h.floor.fun.door,
      mate = h.floor.fun.mate
    h.p = pos(n)
    for (let i = 0; i < settings(g).steps; i++)
      walk(h, i % 2 ? n - mate : mate - n, 14)
    assert.equal(h.motion.flour, 0)
    assert.equal(
      h.neighborhood.tracks.filter((t) => t.flour).length,
      settings(g).steps,
    )
    assert(
      h.neighborhood.tracks[0].z === 0 && h.neighborhood.tracks.at(-1).z === 1,
    )
    assert(!h.neighborhood.tracks.at(-1).flour)
    assert(!h.neighborhood.scents.some((t) => t.flour))
    h.ghost = 10
    h.advancePatrols(8)
    assert.equal(h.neighborhood.tracks.length, 0)
    assert.equal(earned(h, 'flour'), chased ? 1 : 0)
    assert.equal(earned(resume(h), 'flour'), chased ? 1 : 0)
  }
})

test('train carriages follow the same rail and passage in either direction is rewarded only after the tail', () => {
  for (const side of [-1, 1]) {
    const g = house(5),
      m = mechanism(g, 'train')
    const d = Math.abs(m.cells[1] - m.cells[0]) === W ? side : side * W
    g.p = pos(m.n - d)
    walk(g, d, 28)
    assert.equal(earned(g, 'train'), 0)
    m.phase = 'active'
    for (let i = 0; i < 15; i++) {
      advanceMechanisms([g], 0.1)
      const cars = trainCars(m)
      assert(cars.every((p) => m.cells.includes(at(p))))
      assert(
        Math.abs(distance(cars[0], cars[1]) - distance(cars[1], cars[2])) <
          1e-8,
      )
      assert(blocked(g, 0, m.n))
    }
    advanceMechanisms([g], 0.11)
    assert(!blocked(g, 0, m.n))
    const h = resume(g)
    walk(h, -d, 28)
    assert.equal(earned(h, 'train'), 1)
  }
})

test('occupied landing, simultaneous jumps and mid-air reload keep the reservation and grant only one landing', () => {
  const g = house(5),
    m = mechanism(g, 'spring'),
    target = m.cells.at(-1)
  const duo = new Duo(1, g.rules, g),
    [a, b] = duo.players
  a.p = pos(m.n)
  b.p = pos(target)
  assert.equal(a.interaction(), Action.jump)
  a.action()
  assert.equal(a.motion.jump, 0)
  assert.equal(earned(g, 'jump'), 0)
  b.p = pos(m.n)
  const action = { ...still(), action: true }
  duo.tick(0.05, [action, action])
  assert(a.motion.jump > 0 && !b.motion.jump)
  assert(blocked(b, 0, target, b))
  assert.equal(earned(g, 'jump'), 0)
  assert.equal(a.interaction(), '')
  duo.tick(0.25, [still(), still()])
  assert(m.cells.includes(at(a.p)))
  const h = resume(a)
  assert.deepEqual(h.motion, a.motion)
  walk(h, 1, 20)
  assert.equal(h.motion.jump, 0)
  assert.equal(earned(h, 'jump'), 1)
  assert.equal(at(h.p), target)
  assert.equal(earned(resume(h), 'jump'), 1)
})
