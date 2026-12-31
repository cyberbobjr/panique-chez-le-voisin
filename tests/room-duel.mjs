import test from 'node:test'
import assert from 'node:assert/strict'
import { roomFixture } from './fixtures/room.mjs'
import { defaults } from '../frontend/domain/rules.ts'

function duel(t, rules, mode = 4) {
  const fixture = roomFixture(t, rules)
  const { room, connect } = fixture
  assert.equal(
    connect(
      'a',
      '&create=' + mode + '&style=duel&theme=3&night=1&animal=2&costume=4',
    ).status,
    101,
  )
  assert.equal(connect('b', '&animal=3&costume=5').status, 101)
  const [a, b] = room.sockets
  a.input('begin')
  b.input('begin')
  return { ...fixture, a, b }
}

test('Room v2 rejects incompatible clients, conflicting modes and unreserved seats', (t) => {
  const { room, connect } = roomFixture(t)
  for (const suffix of [
    '&create=3&style=duel',
    '&create=1',
    '&create=1&style=unknown',
    '&create=0&style=duel&resume=1',
    '&create=5&style=duel',
    '&create=0&style=coop&style=duel',
  ]) {
    assert(connect('a', suffix).status >= 400)
    assert.equal(room.game, undefined)
  }
  assert.equal(connect('a', '&create=0&style=duel', '1').status, 409)
  assert.equal(connect('a', '&create=0&style=duel').status, 101)
  assert.equal(connect('b', '', '1').status, 409)
  assert.equal(connect('b', '&resume=1').status, 409)
  assert.equal(connect('a').status, 409)
  assert.equal(connect('b', '&create=4&style=coop').status, 409)
  assert.equal(connect('b', '&style=coop').status, 409)
  assert.equal(connect('b').status, 101)
  assert.equal(connect('c').status, 409)
  const [a, b] = room.sockets
  for (const seat of [a, b]) {
    const [welcome, brief] = seat.messages
    assert.equal(welcome.style, 'duel')
    assert.equal(brief.style, 'duel')
    assert.equal(brief.match, welcome.match)
    assert.equal(brief.match, a.match)
    assert.equal(brief.ready, false)
  }
  a.input('begin')
  a.input('begin')
  b.input('input', { x: 1, y: 1 })
  b.input('resume')
  b.input('rematch')
  assert.deepEqual(room.ready, [true, false])
  b.close()
  assert.equal(connect('c', '&resume=1').status, 409)
  assert.equal(connect('b').status, 409)
  assert.equal(connect('b', '&resume=1').status, 101)
  assert.equal(a.messages.at(-1).ready, true)
  room.sockets[1].input('begin')
  assert.equal(a.messages.at(-1).frame.self.time, 180)
})

test('Room v2 checks command shape, bounds, order, sender, rate and stale sockets', (t) => {
  const { room, a, b, connect, step } = duel(t)
  const lead = room.game.players[0]
  for (const raw of ['begin', 'pause', 'leave', '{}', 'null', '[]']) a.raw(raw)
  assert.equal(room.paused, false)
  assert.equal(room.game.duel.result, null)
  a.input('input', { x: 0.3, y: -0.5 })
  const seq = a.seq
  for (const fields of [
    { x: 3 },
    { y: '0' },
    { score: 100 },
    { action: 1 },
    { seq },
    { seq: 0 },
    { match: 'expired' },
    { seat: 1 },
    { x: null },
  ])
    a.input('input', { x: 0, y: 0, ...fields })
  assert.deepEqual(room.inputs[0], { x: 0.3, y: -0.5, action: false })
  assert.equal(lead.score, 0)
  step(1001)
  assert.equal(room.inputs[0].x, 0)
  assert.equal(connect('a', '&resume=1').status, 101)
  a.input('leave')
  assert.equal(room.game.duel.result, null)
  const replacement = room.sockets[0]
  replacement.input('pause')
  replacement.input('resume', { seq: 1 })
  assert.equal(room.paused, true)
  replacement.input('resume')
  for (let i = 0; i < 61; i++) b.raw('ping')
  assert.equal(b.code, 1008)
  const clock = lead.time
  step()
  assert.equal(lead.time, clock)
  assert.equal(replacement.messages.at(-1).event, 'lost')
  replacement.raw('x'.repeat(257))
  assert.equal(replacement.code, 1008)
})

test('Both scores survive a voluntary forfeit, pause, replayed result and a new rematch', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const { room, a, b, step, connect } = duel(t)
  const [lead, guest] = room.game.players
  lead.score = 7
  guest.score = 2
  const match = a.match
  a.input('pause')
  a.input('leave')
  for (const socket of [a, b]) {
    const result = socket.messages.at(-1)
    assert.equal(result.style, 'duel')
    assert.equal(result.match, match)
    assert.equal(result.closed, false)
    assert.deepEqual(result.frame.duel.scores, [7, 2])
    assert.deepEqual(result.frame.duel.result, { winner: 1, reason: 'forfeit' })
  }
  a.input('rematch')
  a.input('rematch')
  a.close()
  assert.equal(connect('a', '&resume=1').status, 101)
  const host = room.sockets[0]
  assert.equal(host.messages.at(-1).rematch, true)
  assert.deepEqual(
    host.messages.at(-1).frame.duel,
    a.messages.at(-1).frame.duel,
  )
  b.input('rematch')
  assert.notEqual(host.match, match)
  assert.equal(b.match, host.match)
  for (const [i, socket] of [host, b].entries()) {
    const { preview, ready } = socket.messages.at(-1)
    assert.equal(ready, false)
    assert.equal(preview.mode, 4)
    assert.notEqual(preview.seed, lead.seed)
    assert.equal(preview.self.theme, 3)
    assert.equal(preview.self.night, true)
    assert.equal(preview.self.animal, 2 + i)
    assert.equal(preview.self.costume, 4 + i)
    assert.deepEqual(preview.duel.scores, [0, 0])
  }
  host.input('begin')
  b.input('begin', { match })
  step()
  assert.equal(room.game.players[0].elapsed, 0)
  b.input('begin')
  b.input('leave', { match })
  step()
  assert(room.game.players[0].elapsed > 0)
  assert.equal(room.game.duel.result, null)
})

test('A reconnect at 59.999 s restores the paused board and both clocks', (t) => {
  const { a, b, room, connect, step } = duel(t)
  const guest = room.game.players[1]
  guest.z = 1
  guest.magnet = 3
  guest.score = 5
  room.game.duel.respawn[0] = 4
  room.game.duel.immunity[1] = 2
  room.game.captured[0] = true
  a.input('pause')
  const before = structuredClone(room.game.frame(1))
  b.close()
  for (let i = 0; i < 10; i++) {
    a.raw('ping')
    step(5900)
  }
  step(999)
  assert.equal(connect('b', '&resume=1').status, 101)
  const returned = room.sockets[1]
  assert.equal(returned.messages.at(-1).event, 'pause')
  assert.deepEqual(returned.messages.at(-2).frame, before)
  step()
  assert.deepEqual(room.game.frame(1), before)
  returned.input('resume')
  step()
  assert(guest.time < before.self.time)
  assert(room.game.duel.respawn[0] < 4)
  assert(room.game.duel.immunity[1] < 2)
})

test('At exactly 60 s the opponent wins even before the next timer callback', (t) => {
  const { a, b, room, connect, advance, step } = duel(t)
  room.game.players[1].score = 4
  b.close()
  for (let i = 0; i < 9; i++) {
    advance(6000)
    a.raw('ping')
  }
  advance(6000)
  assert.equal(connect('b', '&resume=1').status, 101)
  const result = a.messages.at(-1).frame.duel
  assert.deepEqual(result.result, { winner: 0, reason: 'forfeit' })
  assert.deepEqual(result.scores, [0, 4])
  assert.deepEqual(
    room.sockets[1].messages.at(-1).frame.duel.result,
    result.result,
  )
  room.sockets[1].input('leave')
  assert.equal(a.messages.at(-1).closed, true)
  a.input('rematch')
  assert.equal(a.match, b.match)
  a.close()
  step(300000)
  assert.equal(connect('a', '&resume=1').status, 409)
})

test('One return cannot extend the missing seat deadline, including custom settings', (t) => {
  const rules = {
    ...defaults,
    duel: { seconds: 180, respawn: 5, immunity: 3, reconnect: 30 },
  }
  const { a, b, room, connect, step } = duel(t, rules)
  a.close()
  step(1000)
  b.close()
  step(28000)
  assert.equal(connect('b', '&resume=1').status, 101)
  step(1000)
  assert.deepEqual(room.game.duel.result, { winner: 1, reason: 'forfeit' })
  assert.equal(connect('a', '&resume=1').status, 101)
  assert.equal(room.sockets[0].messages.at(-1).frame.duel.result.winner, 1)
})

test('When both seats leave the network in one millisecond, the first loss expires first', (t) => {
  const { a, b, step, connect, room } = duel(t)
  b.close()
  a.close()
  step(60000)
  for (const key of ['b', 'a'])
    assert.equal(connect(key, '&resume=1').status, 101)
  for (const socket of room.sockets)
    assert.deepEqual(socket.messages.at(-1).frame.duel.result, {
      winner: 0,
      reason: 'forfeit',
    })
})

test('A natural timeout stays settled through disconnect, duplicate commands and reconnect', (t) => {
  const { a, b, room, step, connect } = duel(t, defaults, 2)
  for (const g of room.game.players) g.time = 1 / 60
  step()
  const final = b.messages.at(-1).frame.duel
  assert.deepEqual(final.result, { winner: null, reason: 'timeout' })
  a.close()
  b.input('resume')
  b.input('pause')
  step()
  assert.equal(connect('a', '&resume=1').status, 101)
  assert.deepEqual(
    room.sockets[0].messages.at(-1).frame.duel.result,
    final.result,
  )
  assert.deepEqual(b.messages.at(-1).frame.duel, final)
})

test('A silent connection times out, then expires during a voluntary pause', (t) => {
  const { a, b, room, step, connect } = duel(t, defaults, 1)
  a.input('pause')
  step(6999)
  assert.equal(b.readyState, 1)
  a.raw('ping')
  step(1)
  assert.equal(b.code, 4001)
  assert.equal(b.reason, 'timeout')
  assert.equal(a.messages.at(-1).event, 'lost')
  for (let i = 0; i < 10; i++) {
    a.raw('ping')
    step(6000)
  }
  assert.deepEqual(room.game.duel.result, { winner: 0, reason: 'forfeit' })
  assert.equal(a.messages.at(-1).frame.self.time, 180)
  assert.equal(connect('b', '&resume=1').status, 101)
  const guest = room.sockets[1]
  a.input('leave')
  assert.equal(a.code, 1000)
  assert.equal(guest.messages.at(-1).closed, true)
  guest.input('leave')
  assert.equal(room.game, undefined)
})

test('A command at the deadline cannot reverse the previous forfeit', (t) => {
  const { a, b, room, advance, connect } = duel(t)
  a.close()
  advance(60000)
  b.input('leave')
  assert.deepEqual(room.game.duel.result, { winner: 1, reason: 'forfeit' })
  assert.equal(connect('a', '&resume=1').status, 101)
  assert.equal(room.sockets[0].messages.at(-1).frame.duel.result.winner, 1)
  assert.equal(room.sockets[0].messages.at(-1).closed, true)
})

test('A malformed rules header cannot create a room and no seat is reserved', (t) => {
  const { room, connect } = roomFixture(t)
  for (const rules of ['{', '{}', '{"duel":1}']) {
    const request = new Request(
      'https://local/api/room?live=1&intro=1&houses=1&v=2&create=1&style=duel',
      {
        headers: {
          'Sec-WebSocket-Protocol': 'raton, ' + 'a'.repeat(32),
          'X-Game-Rules': rules,
        },
      },
    )
    assert.equal(room.fetch(request).status, 503)
    assert.equal(room.game, undefined)
  }
  assert.equal(connect('a', '&create=1&style=duel').status, 101)
})
