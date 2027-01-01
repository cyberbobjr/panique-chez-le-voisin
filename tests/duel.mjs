import test from 'node:test'
import assert from 'node:assert/strict'
import { Duo, canRescue, still } from '../shared/domain/duo.ts'
import { Game, paths, pos, W, start } from '../shared/domain/game.ts'
import { at } from '../shared/domain/grid.ts'
import { Power } from '../shared/domain/supplies.ts'
import { advanceEvents, eventKinds } from '../shared/domain/events.ts'
import { defaults, modeFor } from '../shared/domain/rules.ts'
import { presets, settings } from '../shared/domain/settings.ts'
import { Action } from '../shared/domain/actions.ts'

function duel(seed = 1, mode = 0, theme = 0, rules = defaults) {
  const g = new Game({
    difficulty: mode,
    seed,
    round: 1,
    bank: 0,
    rules,
    previous: [],
    theme,
  })
  return new Duo(mode, rules, g, 'duel')
}

const idle = [still(), still()]
const step = (d, dt = 1 / 60) => d.tick(dt, idle)
const close = (n, expected) =>
  assert(Math.abs(n - expected) < 1e-8, n + ' vs ' + expected)
const modes = [0, 1, 2, 4]

test('600 seeds · all themes, both routes, objectives, cast, events and contested pickups', (t) => {
  const stats = {
    floors: 0,
    clocks: 0,
    start: 0,
    coin: 0,
    power: 0,
    events: {},
  }
  for (let i = 0; i < 600; i++) {
    const seed = i * 65537 + 13,
      mode = modes[Math.floor(i / 6) % 4],
      theme = i % 6
    const make = () => new Game({
      difficulty: mode,
      seed,
      round: 1,
      bank: 0,
      rules: defaults,
      previous: [],
      theme,
    })
    const solo = make(),
      coop = new Duo(mode, defaults, make())
    const d = duel(seed, mode, theme)
    const [a, b] = d.players
    assert.deepEqual([at(a.p), at(b.p)].sort(), [start - W, start])
    stats.start += Number(at(a.p) === start)
    assert.equal(a.time, 180)
    assert.equal(b.time, 180)
    assert.equal(a.owners.length, 1)
    assert.equal(a.owners, b.owners)
    assert.equal(a.calendar, b.calendar)
    assert.equal(a.floors, b.floors)
    assert.equal(a.total, [20, 40, 60, 0, 40][mode])
    assert.equal(coop.style, 'coop')
    assert.equal(coop.frame(0).duel, undefined)
    assert.deepEqual(coop.players[0].p, solo.p)
    assert.deepEqual(coop.players[1].p, pos(start - W))
    assert.deepEqual(a.owners, solo.owners)
    assert.deepEqual(a.mechanisms, solo.mechanisms)
    assert.deepEqual(coop.players[0].floors, solo.floors)
    for (const [z, f] of a.floors.entries()) {
      stats.floors++
      const original = solo.floors[z]
      const items = new Map(
        [...original.items].filter(([, value]) => value !== Power.clock),
      )
      stats.clocks += original.items.size - items.size
      assert.deepEqual(f, { ...original, items })
      assert.equal(
        [...items.values()].filter((item) => item === 'coin').length,
        20,
      )
      for (const spawn of [start, start - W]) {
        const route = paths(f.tiles, z === 0 ? spawn : f.down)
        for (const n of [f.up, f.down, f.key, f.chest, ...items.keys()]) {
          assert.equal(f.tiles[n], 0, seed + '/' + z + '/' + n)
          assert.notEqual(route[n], -1, seed + '/' + z + '/' + n)
        }
      }
    }
    const cfg = settings(a)
    for (const group of [[solo], coop.players, d.players]) {
      advanceEvents(group, cfg.delay)
      assert.equal(group[0].calendar.phase, mode === 4 ? 'warning' : 'off')
      advanceEvents(group, cfg.warning)
      assert.equal(group[0].calendar.phase, mode === 4 ? 'active' : 'off')
      assert.equal(group[0].calendar.kind, solo.calendar.kind)
      assert.equal(group[0].calendar.left, solo.calendar.left)
      for (const { z, n } of group[0].calendar.items) {
        const f = group[0].floors[z]
        assert(!f.items.has(n))
        assert.notEqual(paths(f.tiles, f.down)[n], -1)
      }
    }
    if (mode === 4) {
      const kind = a.calendar.kind
      stats.events[kind] = (stats.events[kind] ?? 0) + 1
    }
    a.p = b.p = pos(start)
    a.floor.items.set(start, 'coin')
    step(d)
    assert.equal(a.score + b.score, 1)
    stats.coin += a.score
    a.floor.items.set(start, Power.speed)
    step(d)
    assert.equal(Number(a.speed > 0) + Number(b.speed > 0), 1)
    stats.power += Number(a.speed > 0)
  }
  assert.equal(stats.floors, 1200)
  assert(stats.clocks > 0)
  assert.deepEqual(Object.keys(stats.events).sort(), [...eventKinds].sort())
  for (const n of [stats.start, stats.coin, stats.power])
    assert(n >= 260 && n <= 340, JSON.stringify(stats))
  t.diagnostic(JSON.stringify(stats))
})

test('custom solo modes cannot extend a Duel or add patrols, Challenge stays cooperative', () => {
  const mode = { owners: 8, seconds: 800, chasePercent: 123 }
  const rules = {
    ...defaults,
    modes: [mode, mode, mode],
    surprises: mode,
    duel: { seconds: 90, respawn: 2, immunity: 1, reconnect: 30 },
  }
  for (const id of modes) {
    const d = duel(52, id, 5, rules)
    const [a, b] = d.players
    for (const g of [a, b]) {
      assert.equal(g.theme, 5)
      assert.equal(g.time, 90)
      assert.equal(g.duration, 90)
      assert.equal(g.owners.length, 1)
      assert.deepEqual(modeFor(g.rules, id), {
        owners: 1,
        seconds: 90,
        chasePercent: 123,
      })
    }
    assert.equal(modeFor(rules, id), mode)
    a.owners[0].kind = 'classic'
    a.owners[0].enemy = { ...a.p }
    step(d)
    assert.equal(d.duel.respawn[0], 2)
    step(d, 2.25)
    close(d.duel.immunity[0], 0.75)
  }
  assert.throws(() => duel(4, 3), /duel.mode/)
  const coop = new Duo(3, rules, new Game({ difficulty: 3, seed: 10, round: 11, bank: 150, rules }))
  assert.equal(coop.players[0].owners.length, 2)
  assert.equal(coop.players[0].bank, 150)
  assert.equal(coop.duel, undefined)
})

test('a same-tick pickup compares final distances after both moves, including magnets', () => {
  for (const seat of [0, 1]) {
    const d = duel(46)
    const g = d.players[seat],
      rival = d.players[1 - seat]
    g.floor.items.clear()
    g.floor.items.set(start, Power.magnet)
    g.p = pos(start)
    g.p.y -= 0.75
    rival.p = pos(start)
    rival.p.y -= 0.45
    const inputs = [still(), still()]
    inputs[seat].y = 1
    d.tick(0.1, inputs)
    assert.equal(g.magnet, 10)
    assert(rival.magnet <= 0)
    assert.equal(rival.floor.items.size, 0)
    g.floor.items.set(start - W, 'coin')
    g.floor.items.set(start - 2 * W, 'coin')
    step(d)
    assert.equal(rival.score, 1)
    assert.equal(g.score, 1)
    assert.equal(g.floor.items.size, 0)
  }
})

test('exact ties alternate per category and ignore ticks, repeated reads and input order', () => {
  function play(delay) {
    const d = duel(55)
    const [a, b] = d.players
    step(d, delay)
    a.p = b.p = pos(start)
    a.floor.items.clear()
    const winners = []
    for (const item of ['coin', Power.speed, Power.feather, 'coin']) {
      const before = a.score
      a.floor.items.set(start, item)
      d.frame(1)
      d.frame(0)
      step(d)
      assert.equal(a.floor.items.size, 0)
      winners.push(
        item === 'coin'
          ? a.score - before
          : Number((item === Power.speed ? a.speed : a.silence) > 0),
      )
    }
    assert.equal(a.score, 1)
    assert.equal(b.score, 1)
    assert.notEqual(winners[1], winners[2])
    return winners
  }
  assert.deepEqual(play(0), play(0.05))
})

test('contested final coin can end in a draw, or settle a winner, and freezes the result', () => {
  for (const draw of [false, true]) {
    const d = duel(98)
    const [a, b] = d.players
    a.p = b.p = pos(start)
    a.floor.items.clear()
    a.floor.items.set(start, 'coin')
    step(d)
    const first = a.score ? 0 : 1
    d.players[first].score = draw ? 10 : 9
    d.players[1 - first].score = draw ? 9 : 10
    a.floor.items.set(start, 'coin')
    step(d)
    assert.deepEqual(d.duel.result, {
      reason: 'coins',
      winner: draw ? null : 1 - first,
    })
    assert.equal(a.score + b.score, 20)
    const final = d.frame(0).duel
    d.forfeit(0)
    step(d, 180)
    assert.deepEqual(d.frame(0).duel, final)
    assert.equal(a.result, '')
    assert.equal(b.result, '')
  }
})

test('capture on another floor, no rescue, opponent still plays, exact 5 s then 3 s', () => {
  for (const seat of [0, 1]) {
    const d = duel(17, 1)
    const g = d.players[seat],
      other = d.players[1 - seat]
    const home = { ...g.p },
      owner = g.owners[0]
    owner.kind = 'classic'
    g.score = 3
    g.z = owner.ez = owner.goalZ = 1
    owner.enemy = g.p = pos(start)
    step(d)
    const captured = d.frame(seat)
    assert.equal(captured.captured, true)
    assert.equal(captured.duel.respawn[seat], 5)
    assert.equal(captured.duel.earned, 3)
    const clock = g.time
    owner.slip = 20
    other.z = 1
    other.p = pos(start)
    other.floor.items.set(start, 'coin')
    assert(!canRescue(other, d.partner(seat)))
    const action = { ...still(), action: true, x: -1 }
    d.tick(0.01, [action, action])
    assert.equal(other.score, 1)
    assert(d.captured[seat])
    assert.deepEqual(g.p, pos(start))
    step(d, 4.989)
    close(d.duel.respawn[seat], 0.001)
    assert(d.captured[seat])
    assert.equal(g.z, 1)
    step(d, 0.001)
    assert.equal(d.captured[seat], false)
    assert.equal(g.z, 0)
    assert.deepEqual(g.p, home)
    close(d.duel.immunity[seat], 3)
    close(g.time, clock - 5)
    owner.slip = 0
    owner.ez = owner.goalZ = 0
    owner.enemy = { ...home }
    step(d, 2.999)
    close(d.duel.immunity[seat], 0.001)
    assert.equal(d.captured[seat], false)
    owner.enemy = { ...home }
    step(d, 0.001)
    assert.equal(d.duel.immunity[seat], 0)
    assert.equal(d.duel.respawn[seat], 5)
    assert.equal(g.score, 3)
    close(g.time, clock - 8)
    assert.equal(g.time, other.time)
  }
})

test('both can be caught together and respawn at separate starts after 300 ticks', () => {
  const d = duel(68)
  const [a, b] = d.players,
    owner = a.owners[0]
  const starts = d.players.map((g) => ({ ...g.p }))
  owner.kind = 'classic'
  owner.enemy = a.p = b.p = pos(start)
  step(d)
  assert.deepEqual(d.captured, [true, true])
  assert.deepEqual(d.duel.respawn, [5, 5])
  a.floor.items.set(start, 'coin')
  for (let i = 1; i < 300; i++) step(d)
  assert.deepEqual(d.captured, [true, true])
  assert.equal(a.score + b.score, 0)
  step(d)
  assert.deepEqual(d.captured, [false, false])
  assert.deepEqual(
    d.players.map((g) => g.p),
    starts,
  )
  assert.equal(d.duel.result, null)
  for (const immunity of d.duel.immunity) close(immunity, 3)
  for (let i = 0; i < 180; i++) step(d)
  assert.deepEqual(d.duel.immunity, [0, 0])
})

test('default and maximum time limits hold at 60 Hz with a draw and during capture', () => {
  for (const seconds of [180, 1800]) {
    const d = duel(47, 0, 0, {
      ...defaults,
      duel: { seconds, respawn: 5, immunity: 3, reconnect: 60 },
    })
    d.players[0].owners[0].slip = seconds + 1
    for (let i = 1; i < seconds * 60; i++) step(d)
    assert.equal(d.duel.result, null)
    close(d.players[0].time, 1 / 60)
    step(d)
    assert.deepEqual(d.duel.result, { reason: 'timeout', winner: null })
    assert.equal(d.frame(1).self.time, 0)
  }

  const waiting = duel(49)
  const [a, b] = waiting.players
  a.owners[0].kind = 'classic'
  a.owners[0].enemy = { ...a.p }
  a.score = 7
  b.score = 2
  a.time = b.time = 0.002
  step(waiting, 0.001)
  assert(waiting.captured[0])
  assert.equal(waiting.duel.result, null)
  step(waiting, 0.001)
  assert.deepEqual(waiting.duel.result, { reason: 'timeout', winner: 0 })
  assert.equal(waiting.frame(0).duel.earned, 7)
  assert.equal(waiting.frame(1).duel.earned, 2)
})

test('forfeit preserves earnings even for a leading player, further calls have no effect', () => {
  for (const seat of [0, 1]) {
    const d = duel(45)
    d.players[seat].score = 11
    d.players[seat].bonusCoins = 5
    d.players[1 - seat].score = 2
    d.forfeit(2)
    assert.equal(d.duel.result, null)
    d.forfeit(seat)
    d.forfeit(1 - seat)
    step(d)
    const frame = d.frame(seat)
    assert.deepEqual(frame.duel.result, { reason: 'forfeit', winner: 1 - seat })
    assert.deepEqual(d.frame(1 - seat).duel.result, frame.duel.result)
    assert.equal(frame.self.score, 11)
    assert.equal(frame.duel.earned, 16)
    assert.equal(d.frame(1 - seat).duel.earned, 2)
    assert.equal(frame.self.time, 180)
  }
})

for (const kind of ['rain', 'party']) {
  test(
    kind +
      ' · disputed rewards and chest are personal, optional, and outside the score',
    () => {
      const houses = structuredClone(presets)
      houses[3].events = eventKinds.map((k) => Number(k === kind))
      houses[3].reward = 4
      const d = duel(12, 4, 0, { ...defaults, houses })
      const [a, b] = d.players
      const cfg = settings(a)
      a.owners[0].slip = 200
      advanceEvents(d.players, cfg.delay + cfg.warning)
      const items = a.calendar.items.filter((item) => item.z === 0)
      assert(items.length >= 3)
      for (const item of items.slice(0, 2)) {
        a.p = b.p = pos(item.n)
        step(d)
        assert(item.taken)
        step(d)
      }
      assert.equal(a.calendar.earned, 8)
      assert.equal(d.frame(0).duel.earned, 4)
      assert.equal(d.frame(1).duel.earned, 4)
      assert.deepEqual(d.frame(0).duel.scores, [0, 0])
      a.p = pos(a.floor.chest)
      b.p = pos(a.floor.key)
      step(d)
      assert(a.floor.unlocked)
      assert.equal(d.frame(0).duel.earned, 9)
      step(d)
      assert.equal(d.frame(0).duel.earned, 9)
      assert(!items[2].taken)
      a.score = 19
      b.score = 20
      a.p = pos(start)
      a.floor.items.set(start, 'coin')
      step(d)
      assert.deepEqual(d.duel.result, { reason: 'coins', winner: null })
      assert.deepEqual(d.frame(1).duel.scores, [20, 20])
      assert.equal(d.frame(0).duel.earned, 29)
      assert.equal(d.frame(1).duel.earned, 24)
      assert.equal(a.calendar.phase, 'off')
    },
  )
}

test('actions prioritize leaving a hiding spot or box, then a mechanism over ordinary actions', () => {
  const d = duel(16, 1, 2)
  const [g] = d.players
  const passage = g.mechanisms[0].find((m) => m.kind === 'passage')
  assert(passage)
  g.p = pos(passage.n)
  g.floor.fun.alarm = passage.n
  g.kit.box = true
  assert.equal(g.interaction(), Action.leaveBox)
  g.kit.box = false
  g.hidden = true
  assert.equal(g.interaction(), Action.leaveHiding)
  g.hidden = false
  assert.equal(g.interaction(), Action.revealPassage)
})

test('all four modes settle only after both players clear the generated coins on every floor', () => {
  for (const mode of modes) {
    const d = duel(2026, mode)
    const [a, b] = d.players
    a.owners[0].slip = 181
    for (const [z, floor] of a.floors.entries()) {
      if (z > 0) {
        for (const g of [a, b]) g.p = pos(g.floor.up)
        d.tick(
          1 / 60,
          idle.map((input) => ({ ...input, action: true })),
        )
      }
      assert.equal(a.z, z)
      assert.equal(b.z, z)
      const coins = [...floor.items].filter(([, value]) => value === 'coin')
      for (let i = 0; i < coins.length; i += 2) {
        assert.equal(d.duel.result, null)
        a.p = pos(coins[i][0])
        b.p = pos(coins[i + 1][0])
        step(d)
        assert.equal(a.score, z * 10 + i / 2 + 1)
        assert.equal(b.score, a.score)
      }
    }
    assert.equal(a.score + b.score, a.total)
    assert.deepEqual(d.duel.result, { reason: 'coins', winner: null })
    assert.deepEqual(d.frame(0).duel, d.frame(1).duel)
  }
})

test('an owner on an empty middle floor keeps a route when players split across floors', () => {
  const d = duel(0, 2)
  const [a, b] = d.players
  b.z = 2
  const owner = a.owners[0]
  Object.assign(owner, { kind: 'classic', ez: 1, enemy: pos(start) })
  const routes = new Set()
  for (let i = 0; i < 120 && owner.ez === 1; i++) {
    step(d)
    routes.add(owner.route)
  }
  assert.equal(routes.size, 1)
})
