import test from 'node:test'
import assert from 'node:assert/strict'
import { roomFixture } from './fixtures/room.mjs'
import { Duo } from '../shared/domain/duo.ts'
import { Game } from '../shared/domain/game.ts'
import { defaults } from '../shared/domain/rules.ts'
import {
  decodeFrame,
  encodeFrame,
} from '../shared/application/feedback-codec.ts'
import {
  applyFrame,
  parseCommand,
  parseServerMessage,
  partnerOf,
} from '../shared/application/duo-protocol.ts'

// A message as the Room sends it, serialized exactly as on the socket.
function recorded(extra = {}) {
  const duo = new Duo(1, defaults)
  return {
    match: 'm1',
    style: 'coop',
    frame: encodeFrame(duo.frame(0)),
    ...extra,
  }
}
const parse = (message) => parseServerMessage(JSON.stringify(message))

test('frames recorded from the room parse to what the v2 client decoded', (t) => {
  const { room, connect, step } = roomFixture(t)
  assert.equal(
    connect('a', '&create=0&style=coop&animal=1&costume=2').status,
    101,
  )
  assert.equal(connect('b', '&animal=2&costume=1').status, 101)
  const [a, b] = room.sockets
  a.input('begin')
  b.input('begin')
  for (let i = 0; i < 12; i++) step()
  const kinds = new Set()
  for (const message of a.messages) {
    const parsed = parse(message)
    assert.ok(parsed, JSON.stringify(message).slice(0, 120))
    kinds.add(parsed.kind)
    if (message.frame)
      assert.deepEqual(parsed.frame, decodeFrame(message.frame))
  }
  assert.deepEqual([...kinds].sort(), ['frame', 'preview', 'seat'])
})

test('a duel result recorded from the room keeps its rematch and closed flags', (t) => {
  const { room, connect } = roomFixture(t)
  connect('a', '&create=4&style=duel&theme=3&night=1&animal=2&costume=4')
  connect('b', '&animal=3&costume=5')
  const [a, b] = room.sockets
  a.input('begin')
  b.input('begin')
  a.input('leave')
  const last = b.messages.at(-1)
  const parsed = parse(last)
  assert.equal(parsed.kind, 'frame')
  assert.equal(parsed.frame.duel.result.reason, 'forfeit')
  assert.equal(parsed.rematch, last.rematch === true)
  assert.equal(parsed.closed, last.closed === true)
})

test('a newer server may add fields, which the client ignores', () => {
  const base = recorded()
  const future = structuredClone(base)
  future.futureEnvelope = { on: true }
  future.frame.futureTop = 1
  future.frame.self.futureSelf = 2
  future.frame.owners[0].futureOwner = 3
  future.frame.floor.futureFloor = 4
  future.frame.partner.futurePartner = 5
  const game = (message) => {
    const g = new Game({ difficulty: 1, seed: 9, round: 1, bank: 0, rules: defaults })
    applyFrame(g, parse(message).frame)
    return [g.p, g.z, g.kit, g.owners[0].hunt, g.floor.fun, partnerOf(parse(message).frame)]
  }
  assert.deepEqual(game(future), game(base))
  assert.ok(parse(future))
})

test('invalid server messages are refused before any field reaches the game', () => {
  const duelFrame = encodeFrame(
    new Duo(
      4,
      defaults,
      new Game({ difficulty: 4, seed: 5, round: 1, bank: 0, rules: defaults }),
      'duel',
    ).frame(0),
  )
  const breaks = {
    'missing self': (m) => delete m.frame.self,
    'text position': (m) => (m.frame.self.p.x = '3'),
    'fractional zone': (m) => (m.frame.self.z = 1.5),
    'unknown game mode': (m) => (m.frame.mode = 9),
    'rules without stages': (m) => (m.frame.rules = {}),
    'no owner': (m) => (m.frame.owners = []),
    'owner without enemy': (m) => delete m.frame.owners[0].enemy,
    'floor item without pickup': (m) => (m.frame.floor.items = [[1]]),
    'partner without position': (m) => delete m.frame.partner.p,
    'sound that is not text': (m) => (m.frame.sounds = [1]),
    'captured flag as text': (m) => (m.frame.captured = 'no'),
    'frame without match': (m) => delete m.match,
    'unknown style': (m) => (m.style = 'team'),
  }
  for (const [name, break_] of Object.entries(breaks)) {
    const message = recorded()
    break_(message)
    assert.equal(parse(message), undefined, name)
  }
  const badDuel = structuredClone({ ...recorded(), frame: duelFrame })
  assert.ok(parse(badDuel), 'a duel frame in progress is accepted')
  badDuel.frame.duel.result = { winner: 7, reason: 'forfeit' }
  assert.equal(parse(badDuel), undefined, 'a duel winner outside the seats')
  badDuel.frame.duel.result = { winner: 0, reason: 'surrender' }
  assert.equal(parse(badDuel), undefined, 'an unknown duel reason')
  for (const raw of ['not json', '[]', 'null', '{"event":"surprise"}'])
    assert.equal(parseServerMessage(raw), undefined, raw)
  const seat = { match: 'm1', style: 'coop', seat: 1, mode: 1, live: true }
  assert.deepEqual(parse(seat), { kind: 'seat', ...seat })
  assert.equal(parse({ ...seat, seat: '1' }), undefined)
  assert.equal(parse({ ...seat, style: 'team' }), undefined)
  const preview = recorded({ ready: false })
  preview.preview = preview.frame
  delete preview.frame
  assert.equal(parse({ ...preview, ready: 'yes' }), undefined)
})

test('events from the room are recognized and anything else is ignored', () => {
  for (const event of ['pong', 'pause', 'lost'])
    assert.deepEqual(parseServerMessage(JSON.stringify({ event })), {
      kind: 'event',
      event,
    })
  assert.equal(parseServerMessage('{"event":"rumble"}'), undefined)
})

test('commands keep the v2 shape, and unknown input keys are rejected', () => {
  const input = { type: 'input', match: 'm', seq: 3, x: 0.5, y: -1, action: true }
  assert.deepEqual(parseCommand(JSON.stringify(input)), input)
  for (const bad of [
    { ...input, score: 100 },
    { ...input, x: 3 },
    { ...input, action: 1 },
    { ...input, seq: -1 },
  ])
    assert.equal(parseCommand(JSON.stringify(bad)), undefined)
  const begin = { type: 'begin', match: 'm', seq: 1 }
  assert.deepEqual(parseCommand(JSON.stringify(begin)), begin)
  assert.equal(parseCommand(JSON.stringify({ ...begin, x: 0 })), undefined)
  assert.equal(parseCommand('{}'), undefined)
})

test('applying a frame writes the displayed game from its known fields', () => {
  const frame = decodeFrame(recorded().frame)
  const g = new Game({ difficulty: 1, seed: 9, round: 1, bank: 0, rules: defaults })
  applyFrame(g, frame)
  assert.deepEqual(g.p, frame.self.p)
  assert.notEqual(g.p, frame.self.p)
  assert.equal(g.z, frame.self.z)
  assert.equal(g.result, frame.self.result)
  assert.deepEqual(g.kit, frame.self.kit)
  assert.deepEqual([...g.floor.items], frame.floor.items)
  assert.deepEqual(partnerOf(frame), frame.partner)
})
