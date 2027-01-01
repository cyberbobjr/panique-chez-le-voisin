import test from 'node:test'
import assert from 'node:assert/strict'
import { RoomSession } from '../frontend/application/room-session.ts'
import { encodeUsage } from '../shared/application/usage.ts'
import { decodeFrame, encodeFrame } from '../shared/application/feedback-codec.ts'
import { Duo } from '../shared/domain/duo.ts'
import { Game } from '../shared/domain/game.ts'
import { defaults } from '../shared/domain/rules.ts'

const frameOf = (mode = 1, style = 'coop') =>
  decodeFrame(encodeFrame(new Duo(mode, defaults, undefined, style).frame(0)))
const usage = (event, mode = 1) => ({ mode: encodeUsage('coop', mode), event })

// A room port and a view sink that record what the session asks for, in order.
function harness({ linked = true, panel = false, hidden = false, now = 0 } = {}) {
  const state = { linked, panel, hidden, now, accept: true }
  const port = {
    calls: [],
    connect(room, create) {
      this.calls.push(['connect', room, create])
      return state.accept
    },
    adopt(room, token) {
      this.calls.push(['adopt', room, token])
    },
    linked: () => state.linked,
    send(command, match, fields) {
      this.calls.push(['send', command, match, fields])
    },
    rejoin(windowMs) {
      this.calls.push(['rejoin', windowMs])
    },
    unlink() {
      this.calls.push(['unlink'])
    },
    forget() {
      this.calls.push(['forget'])
    },
  }
  const ui = []
  const session = new RoomSession({
    port,
    env: {
      panelOpen: () => state.panel,
      hidden: () => state.hidden,
      now: () => state.now,
    },
    ui: (effect) => ui.push(effect),
  })
  return {
    session,
    port,
    ui,
    state,
    kinds: () => ui.map((e) => e.kind),
    clear() {
      ui.length = 0
      port.calls.length = 0
    },
  }
}

const seat = (extra = {}) => ({
  kind: 'seat',
  match: 'm1',
  style: 'coop',
  seat: 0,
  mode: 1,
  live: true,
  ...extra,
})
const preview = (f, ready = true, style = 'coop') => ({
  kind: 'preview',
  match: 'm1',
  style,
  frame: f,
  ready,
})
const frame = (f, extra = {}) => ({
  kind: 'frame',
  match: 'm1',
  frame: f,
  rematch: false,
  closed: false,
  ...extra,
})
const pauseEvent = { kind: 'event', event: 'pause' }

// A session admitted to a co-op room and playing its first house.
function inHouse(h, style = 'coop') {
  h.session.join('ABCDEF')
  if (style === 'duel') h.session.setStyle('duel')
  h.session.message(seat({ style }), false)
  h.session.message(preview(frameOf(1, style), true, style), false)
  h.session.begin()
  h.session.message(frame(frameOf(1, style)), false)
  h.clear()
}

test('joining with an invalid code shows the invalid-code status and connects nothing', () => {
  const h = harness()
  h.session.join('ab1')
  assert.deepEqual(h.port.calls, [])
  assert.deepEqual(h.ui, [{ kind: 'status', message: 'room.invalid' }])
})

test('joining normalizes the typed code and shows that it is connecting', () => {
  const h = harness()
  h.session.join(' abcdef ')
  assert.deepEqual(h.port.calls, [['connect', 'ABCDEF', undefined]])
  assert.equal(h.session.room, 'ABCDEF')
  assert.deepEqual(h.ui, [
    { kind: 'display', message: 'room.connecting', waiting: true, resume: false },
    { kind: 'hideWaiting' },
  ])
})

test('a connection refused by the port changes nothing on the screen', () => {
  const h = harness()
  h.state.accept = false
  h.session.join('ABCDEF')
  assert.deepEqual(h.ui, [])
})

test('creating a room picks a six letter code and sends the style and mode', () => {
  const h = harness()
  h.session.setStyle('duel')
  h.session.select(4)
  h.clear()
  h.session.create()
  const [[name, room, create]] = h.port.calls
  assert.equal(name, 'connect')
  assert.match(room, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/)
  assert.equal(h.session.room, room)
  assert.deepEqual(create, { style: 'duel', mode: h.session.mode })
})

test('a Challenge house cannot be a Duel, so choosing it falls back to Easy', () => {
  const h = harness()
  h.session.setStyle('duel')
  h.session.select(3)
  assert.equal(h.session.mode, 0)
})

test('the first seat shows the waiting room with the seat and the house mode', () => {
  const h = harness()
  h.session.join('ABCDEF')
  h.clear()
  h.session.message(seat({ seat: 1, mode: 2 }), false)
  assert.equal(h.session.seat, 1)
  assert.deepEqual(h.ui, [
    { kind: 'seated', mode: 2 },
    { kind: 'display', message: 'room.waiting', waiting: true, resume: false },
  ])
})

test('a preview closes the lobby, opens the briefing and holds input until begin', () => {
  const h = harness({ panel: true })
  h.session.join('ABCDEF')
  h.session.message(seat(), false)
  h.clear()
  const f = frameOf()
  h.session.message(preview(f, false), false)
  assert.deepEqual(h.kinds(), ['closePanel', 'closeBriefing', 'present'])
  const [, , present] = h.ui
  assert.ok(present.game instanceof Game)
  assert.equal(present.game.seed, f.seed)
  assert.equal(present.ready, false)
  assert.equal(h.session.introducing, true)
})

test('beginning the house sends begin only while the link is open', () => {
  const h = harness()
  h.session.join('ABCDEF')
  h.session.message(seat(), false)
  h.session.message(preview(frameOf()), false)
  h.clear()
  h.state.linked = false
  assert.equal(h.session.begin(), false)
  h.state.linked = true
  assert.equal(h.session.begin(), true)
  assert.deepEqual(h.port.calls, [['send', 'begin', 'm1', undefined]])
})

test('the first frame starts the house: play, start usage, sounds, then progress', () => {
  const h = harness()
  h.session.join('ABCDEF')
  h.session.message(seat(), false)
  h.session.message(preview(frameOf()), false)
  h.session.begin()
  h.clear()
  const f = { ...frameOf(1), sounds: ['coin', 'door'] }
  h.session.message(frame(f), false)
  assert.equal(h.session.introducing, false)
  assert.deepEqual(h.kinds(), [
    'closeBriefing',
    'setDuel',
    'partner',
    'closePanel',
    'play',
    'usage',
    'sound',
    'sound',
    'progress',
  ])
  assert.deepEqual(h.ui.find((e) => e.kind === 'usage').data, usage('start'))
  assert.deepEqual(
    h.ui.filter((e) => e.kind === 'sound').map((e) => e.name),
    ['coin', 'door'],
  )
})

test('a frame of another match is ignored', () => {
  const h = harness()
  inHouse(h)
  h.session.message(frame(frameOf(1), { match: 'other' }), false)
  assert.deepEqual(h.ui, [])
})

test('a silent link after admission keeps the house and waits for a rejoin', () => {
  const h = harness()
  inHouse(h)
  h.session.interrupted()
  assert.deepEqual(h.port.calls, [['rejoin', 60000]])
  assert.equal(h.session.admitted, true)
  assert.deepEqual(h.ui, [
    { kind: 'display', message: 'room.reconnecting', waiting: true, resume: false },
  ])
})

test('a Duel waits five minutes for its rejoin', () => {
  const h = harness()
  inHouse(h, 'duel')
  h.session.interrupted()
  assert.deepEqual(h.port.calls, [['rejoin', 300000]])
})

test('a silent link before admission is reported as unavailable and left', () => {
  const h = harness()
  h.session.join('ABCDEF')
  h.clear()
  h.session.interrupted()
  assert.deepEqual(h.port.calls, [['forget'], ['unlink']])
  assert.equal(h.session.admitted, false)
  assert.equal(h.ui.at(-1).message, 'room.unavailable')
})

test('an abnormal close while admitted starts a rejoin instead of leaving', () => {
  const h = harness()
  inHouse(h)
  h.session.closed(1006)
  assert.deepEqual(h.port.calls, [['rejoin', 60000]])
})

test('a normal close ends the session and says the room is closed', () => {
  const h = harness()
  inHouse(h)
  h.session.closed(1000)
  assert.equal(h.session.admitted, false)
  assert.equal(h.session.active, false)
  assert.equal(h.ui.at(-1).message, 'room.closed')
  assert.ok(h.kinds().includes('home'))
})

test('a policy close by the server never rejoins and reports the room unavailable', () => {
  const h = harness()
  inHouse(h)
  h.session.closed(1008)
  assert.equal(h.port.calls.some((c) => c[0] === 'rejoin'), false)
  assert.equal(h.ui.at(-1).message, 'room.unavailable')
})

test('a saved ticket after a reload adopts the room and waits for its seat', () => {
  const h = harness()
  h.session.open()
  h.clear()
  h.session.restore('ABCDEF', 'a'.repeat(32))
  assert.deepEqual(h.port.calls, [
    ['adopt', 'ABCDEF', 'a'.repeat(32)],
    ['rejoin', 300000],
  ])
  assert.equal(h.session.style, 'duel')
  assert.equal(h.session.admitted, true)
  h.clear()
  h.session.message(seat({ style: 'duel' }), true)
  assert.equal(h.ui.some((e) => e.kind === 'usage'), false, 'no house to resume yet')
})

test('a rejoin in the middle of a house reports a resume and keeps the house running', () => {
  const h = harness()
  inHouse(h)
  h.session.interrupted()
  h.clear()
  h.session.message(seat(), true)
  assert.deepEqual(h.ui.find((e) => e.kind === 'usage').data, usage('resume'))
  assert.equal(h.session.active, true)
  assert.equal(h.session.admitted, true)
})

test('a rejoin during the briefing keeps the briefing open and reports no resume', () => {
  const h = harness()
  h.session.join('ABCDEF')
  h.session.message(seat(), false)
  h.session.message(preview(frameOf()), false)
  h.session.interrupted()
  h.clear()
  h.session.message(seat(), true)
  assert.equal(h.session.introducing, true)
  assert.equal(h.ui.some((e) => e.kind === 'usage'), false)
})

test('a voluntary pause shows the pause menu, and Resume sends resume', () => {
  const h = harness()
  inHouse(h)
  h.clear()
  h.session.message(pauseEvent, false)
  assert.deepEqual(h.ui, [
    { kind: 'display', message: 'menu.pause', waiting: true, resume: true },
    { kind: 'ready', label: 'room.resume' },
  ])
  h.session.ready()
  assert.deepEqual(h.port.calls, [['send', 'resume', 'm1', undefined]])
})

test('pausing sends pause only while linked, in a house and with no panel open', () => {
  const h = harness()
  inHouse(h)
  h.session.pause()
  assert.deepEqual(h.port.calls, [['send', 'pause', 'm1', undefined]])
  h.state.panel = true
  h.session.pause()
  h.state.panel = false
  h.state.linked = false
  h.session.pause()
  assert.equal(h.port.calls.length, 1)
})

test('in a Duel the first Quit asks for confirmation and the second leaves the room', () => {
  const h = harness()
  inHouse(h, 'duel')
  h.clear()
  h.session.quit()
  assert.deepEqual(h.kinds(), ['confirm'])
  assert.deepEqual(h.port.calls, [])
  h.session.quit()
  assert.deepEqual(h.port.calls, [['send', 'leave', 'm1', undefined]])
  assert.equal(h.session.active, true, 'the room closes the house when it receives leave')
})

test('quitting a co-op house leaves the room at once and closes the lobby', () => {
  const h = harness({ panel: true })
  inHouse(h)
  h.clear()
  h.session.quit()
  assert.deepEqual(h.port.calls, [
    ['send', 'leave', 'm1', undefined],
    ['forget'],
    ['unlink'],
  ])
  assert.equal(h.session.active, false)
  assert.deepEqual(h.kinds(), [
    'closeBriefing',
    'setDuel',
    'menu',
    'stopCamera',
    'partnerHidden',
    'home',
    'closePanel',
  ])
})

test('an expired room frees the player and says the room is closed', () => {
  const h = harness()
  inHouse(h)
  h.clear()
  h.session.expired()
  assert.equal(h.session.admitted, false)
  assert.equal(h.session.active, false)
  assert.deepEqual(h.kinds().slice(-2), ['home', 'display'])
  assert.equal(h.ui.at(-1).message, 'room.closed')
})

test('a co-op house that is cleared keeps the room for the next house', () => {
  const h = harness()
  inHouse(h)
  // Only a Challenge house counts rounds, so a cleared house is a Challenge frame.
  const won = frameOf(3)
  won.round = 1
  won.self.result = 'result.victory'
  h.clear()
  h.session.message(frame(won), false)
  assert.equal(h.session.admitted, true)
  assert.ok(h.kinds().includes('result'))
  assert.equal(h.kinds().includes('home'), false)
  assert.deepEqual(h.ui.find((e) => e.kind === 'ready'), { kind: 'ready', label: 'house.next' })
  assert.deepEqual(h.port.calls, [])
})

test('a lost co-op house ends the session, returns to the menu and reports the result', () => {
  const h = harness()
  inHouse(h)
  const lost = frameOf(1)
  lost.self.result = 'result.caught'
  h.clear()
  h.session.message(frame(lost), false)
  assert.equal(h.session.admitted, false)
  assert.deepEqual(h.port.calls, [
    ['send', 'leave', 'm1', undefined],
    ['forget'],
    ['unlink'],
  ])
  assert.deepEqual(h.ui.filter((e) => e.kind === 'usage').at(-1).data, usage('caught'))
  assert.equal(h.kinds().at(-1), 'result')
})

test('a Duel result settles the room and Rematch sends rematch', () => {
  const h = harness()
  inHouse(h, 'duel')
  const f = frameOf(1, 'duel')
  f.duel = { ...f.duel, result: { winner: 0, reason: 'coins' } }
  h.clear()
  h.session.message(frame(f, { closed: true }), false)
  assert.equal(h.session.settled, true)
  assert.deepEqual(h.kinds().slice(-2), ['display', 'duelResult'])
  assert.equal(h.ui.at(-2).resume, false)
  h.clear()
  h.session.ready()
  assert.deepEqual(h.port.calls, [['send', 'rematch', 'm1', undefined]])
})

test('input is throttled to one message per 45 ms, and a stop is always sent', () => {
  const h = harness({ now: 1000 })
  inHouse(h)
  h.clear()
  h.session.input(1, 0, false)
  h.state.now = 1030
  h.session.input(0.5, 0, false)
  h.state.now = 1046
  h.session.input(0.5, 0, false)
  h.session.input(0, 0, false)
  assert.deepEqual(
    h.port.calls.map((c) => c[3]),
    [
      { x: 1, y: 0, action: false },
      { x: 0.5, y: 0, action: false },
      { x: 0, y: 0, action: false },
    ],
  )
})

test('input is not sent while the briefing is open or the lobby is showing', () => {
  const h = harness()
  h.session.join('ABCDEF')
  h.session.message(seat(), false)
  h.session.message(preview(frameOf()), false)
  h.clear()
  h.session.input(1, 0, true)
  assert.deepEqual(h.port.calls, [])
  h.session.begin()
  h.state.panel = true
  h.clear()
  h.session.input(1, 0, true)
  assert.deepEqual(h.port.calls, [])
})
