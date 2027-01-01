import test from 'node:test'
import assert from 'node:assert/strict'
import { RoomClient } from '../frontend/adapters/browser/room-client.ts'
import { encodeFrame } from '../shared/application/feedback-codec.ts'
import { Duo } from '../shared/domain/duo.ts'
import { defaults } from '../shared/domain/rules.ts'

// Timers fire only when the test advances the clock.
function fakeClock() {
  let now = 1_000_000
  let id = 0
  let timers = []
  return {
    now: () => now,
    setTimeout(fn, ms) {
      timers.push({ id: ++id, at: now + ms, fn, every: 0 })
      return id
    },
    clearTimeout(timer) {
      timers = timers.filter((x) => x.id !== timer)
    },
    setInterval(fn, ms) {
      timers.push({ id: ++id, at: now + ms, fn, every: ms })
      return id
    },
    clearInterval(timer) {
      timers = timers.filter((x) => x.id !== timer)
    },
    advance(ms) {
      const end = now + ms
      for (;;) {
        const due = timers
          .filter((x) => x.at <= end)
          .sort((a, b) => a.at - b.at)[0]
        if (!due) break
        now = due.at
        if (due.every) due.at += due.every
        else timers = timers.filter((x) => x !== due)
        due.fn()
      }
      now = end
    },
    pending: () => timers.length,
  }
}

// Sockets the test opens, receives on and drops by hand.
function fakeSockets() {
  const sockets = []
  const factory = (url, protocols) => {
    const socket = {
      url,
      protocols,
      readyState: 0,
      sent: [],
      closed: undefined,
      send(data) {
        this.sent.push(data)
      },
      close(code) {
        this.closed = code ?? 'none'
        this.readyState = 3
      },
      open() {
        this.readyState = 1
      },
      receive(data) {
        this.onmessage?.({ data })
      },
      drop(code = 1006) {
        this.readyState = 3
        this.onclose?.({ code })
      },
    }
    sockets.push(socket)
    return socket
  }
  return { sockets, factory }
}

function harness({ profile, lastTheme = -1 } = {}) {
  const clock = fakeClock()
  const { sockets, factory } = fakeSockets()
  const net = { online: true }
  const duel = { renewable: false }
  const events = { messages: [], silent: 0, closed: [], expired: 0 }
  const tickets = []
  const client = new RoomClient({
    base: 'https://raton.example/',
    socket: factory,
    clock,
    online: () => net.online,
    profile: () =>
      profile ?? { animal: 3, equipped: 1, theme: 2, night: false },
    lastTheme: () => lastTheme,
    ticket: {
      keep: (room, token) => tickets.push(['keep', room, token]),
      clear: () => tickets.push(['clear']),
    },
    renewable: () => duel.renewable,
    events: {
      message: (msg, rejoining) => events.messages.push({ msg, rejoining }),
      interrupted: () => events.silent++,
      closed: (code) => events.closed.push(code),
      expired: () => events.expired++,
    },
  })
  return { client, clock, sockets, events, tickets, net, duel }
}

const seatMessage = (extra = {}) =>
  JSON.stringify({ match: 'm1', style: 'coop', seat: 0, mode: 1, live: true, ...extra })

const frameMessage = () =>
  JSON.stringify({
    match: 'm1',
    style: 'coop',
    frame: encodeFrame(new Duo(1, defaults).frame(0)),
  })

// Admits the client to a room, as the room does after the first seat message.
function admitted(h, room = 'ABCDEF', create) {
  h.client.connect(room, create)
  const socket = h.sockets.at(-1)
  socket.open()
  socket.receive(seatMessage(create ? { style: create.style } : {}))
  return socket
}

test('connecting opens the room socket with the protocol and a seat token', () => {
  const { client, sockets } = harness()
  assert.equal(client.connect('ABCDEF'), true)
  const [socket] = sockets
  assert.equal(socket.url.protocol, 'wss:')
  assert.equal(socket.url.pathname, '/api/room')
  assert.equal(socket.url.searchParams.get('room'), 'ABCDEF')
  assert.equal(socket.url.searchParams.get('v'), '2')
  assert.equal(socket.url.searchParams.get('animal'), '3')
  assert.equal(socket.url.searchParams.get('costume'), '1')
  assert.equal(socket.url.searchParams.get('resume'), null)
  assert.equal(socket.protocols[0], 'raton')
  assert.match(socket.protocols[1], /^[0-9a-f]{32}$/)
})

test('a second connection is refused while a socket is still open', () => {
  const { client, sockets } = harness()
  assert.equal(client.connect('ABCDEF'), true)
  assert.equal(client.connect('ABCDEF'), false)
  assert.equal(sockets.length, 1)
})

test('creating a room sends its style, mode, theme, last theme and night flag', () => {
  const { client, sockets } = harness({
    profile: { animal: 1, equipped: 0, theme: 6, night: true },
    lastTheme: 4,
  })
  client.connect('ABCDEF', { style: 'duel', mode: 2 })
  const url = sockets[0].url
  assert.equal(url.searchParams.get('style'), 'duel')
  assert.equal(url.searchParams.get('create'), '2')
  assert.equal(url.searchParams.get('theme'), '6')
  assert.equal(url.searchParams.get('lastTheme'), '4')
  assert.equal(url.searchParams.get('night'), '1')
})

test('a fixed theme does not send a last theme to the room', () => {
  const { client, sockets } = harness({ lastTheme: 4 })
  client.connect('ABCDEF', { style: 'coop', mode: 0 })
  assert.equal(sockets[0].url.searchParams.get('lastTheme'), null)
})

test('commands carry the match and a sequence number that restarts at each seat', () => {
  const h = harness()
  const socket = admitted(h)
  socket.sent.length = 0
  h.client.send('begin', 'm1')
  h.client.send('input', 'm1', { x: 1, y: 0, action: false })
  assert.deepEqual(JSON.parse(socket.sent[0]), { type: 'begin', match: 'm1', seq: 1 })
  assert.deepEqual(JSON.parse(socket.sent[1]), {
    type: 'input',
    match: 'm1',
    seq: 2,
    x: 1,
    y: 0,
    action: false,
  })
  socket.receive(seatMessage())
  h.client.send('pause', 'm1')
  assert.deepEqual(JSON.parse(socket.sent.at(-1)), { type: 'pause', match: 'm1', seq: 1 })
})

test('nothing is sent without a match or on a closed socket', () => {
  const h = harness()
  const socket = admitted(h)
  socket.sent.length = 0
  h.client.send('pause', '')
  assert.deepEqual(socket.sent, [])
  socket.drop()
  h.client.send('pause', 'm1')
  assert.deepEqual(socket.sent, [])
})

test('a silent link for seven seconds is dropped with code 4001 and reported once', () => {
  const h = harness()
  const socket = admitted(h)
  h.clock.advance(6900)
  assert.equal(h.events.silent, 0)
  h.clock.advance(2000)
  assert.equal(socket.closed, 4001)
  assert.equal(h.events.silent, 1)
  h.clock.advance(10000)
  assert.equal(h.events.silent, 1)
})

test('a live room is pinged every two seconds and a reply keeps the link alive', () => {
  const h = harness()
  const socket = admitted(h)
  h.clock.advance(2000)
  assert.equal(socket.sent.filter((x) => x === 'ping').length, 1)
  socket.receive(JSON.stringify({ event: 'pong' }))
  h.clock.advance(6000)
  assert.equal(h.events.silent, 0)
  assert.deepEqual(
    h.events.messages.map((x) => x.msg.kind),
    ['seat'],
    'a pong is not a room message',
  )
})

test('a room that is not live is never pinged', () => {
  const h = harness()
  h.client.connect('ABCDEF')
  const socket = h.sockets[0]
  socket.open()
  socket.receive(seatMessage({ live: false }))
  h.clock.advance(4000)
  assert.equal(socket.sent.includes('ping'), false)
})

// Lets time pass while the room answers every two seconds, so the link stays up.
function keepAlive(h, socket, ms) {
  for (let done = 0; done < ms; done += 2000) {
    h.clock.advance(2000)
    socket.receive(JSON.stringify({ event: 'pong' }))
  }
}

test('a Duel renews its ticket once every thirty seconds of replies', () => {
  const h = harness()
  h.duel.renewable = true
  const socket = admitted(h, 'ABCDEF', { style: 'duel', mode: 0 })
  assert.deepEqual(h.tickets, [['keep', 'ABCDEF', socket.protocols[1]]])
  keepAlive(h, socket, 28000)
  assert.equal(h.tickets.length, 1)
  keepAlive(h, socket, 2000)
  assert.equal(h.tickets.length, 2)
})

test('a coop room never renews a ticket', () => {
  const h = harness()
  const socket = admitted(h)
  keepAlive(h, socket, 60000)
  assert.deepEqual(h.tickets, [])
})

// Waits, millisecond by millisecond, until the next attempt opens a socket.
function waitForAttempt(h, limit = 20000) {
  const before = h.sockets.length
  for (let ms = 1; ms <= limit; ms++) {
    h.clock.advance(1)
    if (h.sockets.length > before) return ms
  }
  return undefined
}

test('a lost link is retried after one, two, four then five seconds', () => {
  const h = harness()
  const socket = admitted(h)
  socket.drop()
  h.client.rejoin(300000)
  const gaps = []
  for (let attempt = 0; attempt < 4; attempt++) {
    gaps.push(waitForAttempt(h))
    h.sockets.at(-1).drop()
    h.client.rejoin(300000)
  }
  assert.deepEqual(gaps, [1000, 2000, 4000, 5000])
  assert.equal(h.sockets.at(-1).url.searchParams.get('resume'), '1')
})

test('a rejoin asks the room to resume with the seat token and no create fields', () => {
  const h = harness()
  const socket = admitted(h, 'ABCDEF', { style: 'duel', mode: 0 })
  socket.drop()
  h.client.rejoin(300000)
  h.clock.advance(1000)
  const [rejoin] = h.sockets.slice(-1)
  assert.equal(rejoin.url.searchParams.get('resume'), '1')
  assert.equal(rejoin.url.searchParams.get('room'), 'ABCDEF')
  assert.equal(rejoin.url.searchParams.get('create'), null)
  assert.equal(rejoin.url.searchParams.get('animal'), null)
  assert.deepEqual(rejoin.protocols, socket.protocols)
})

test('no rejoin attempt is scheduled while the device is offline', () => {
  const h = harness()
  const socket = admitted(h)
  h.net.online = false
  socket.drop()
  h.client.rejoin(60000)
  h.clock.advance(60000)
  assert.equal(h.sockets.length, 1)
})

test('coming back online rejoins at once without waiting for the backoff', () => {
  const h = harness()
  const socket = admitted(h)
  h.net.online = false
  socket.drop()
  h.client.rejoin(60000)
  h.net.online = true
  h.client.online()
  assert.equal(h.sockets.length, 2)
  assert.equal(h.sockets[1].url.searchParams.get('resume'), '1')
})

test('an expired room is reported once its rejoin window closes', () => {
  const h = harness()
  const socket = admitted(h, 'ABCDEF', { style: 'duel', mode: 0 })
  socket.drop()
  h.client.rejoin(300000)
  h.clock.advance(299999)
  assert.equal(h.events.expired, 0)
  h.clock.advance(1)
  assert.equal(h.events.expired, 1)
})

test('going offline while admitted reports an interruption at once', () => {
  const h = harness()
  admitted(h)
  h.client.offline()
  assert.equal(h.events.silent, 1)
  assert.equal(h.sockets[0].closed, 4001)
})

test('a seat received during a rejoin window is flagged as a rejoin and closes the window', () => {
  const h = harness()
  const socket = admitted(h)
  socket.drop()
  h.client.rejoin(60000)
  h.clock.advance(1000)
  const next = h.sockets.at(-1)
  next.open()
  next.receive(seatMessage())
  assert.equal(h.events.messages.at(-1).rejoining, true)
  h.clock.advance(120000)
  assert.equal(h.events.expired, 0)
})

test('the first seat is not flagged as a rejoin', () => {
  const h = harness()
  admitted(h)
  assert.equal(h.events.messages.at(-1).rejoining, false)
})

test('invalid messages from the room are never forwarded', () => {
  const h = harness()
  h.client.connect('ABCDEF')
  const socket = h.sockets[0]
  socket.open()
  socket.receive('{not json')
  socket.receive(JSON.stringify({ event: 'unknown' }))
  socket.receive(JSON.stringify({ match: 'm1', style: 'coop', frame: {} }))
  assert.deepEqual(h.events.messages, [])
  socket.receive(frameMessage())
  assert.equal(h.events.messages.length, 1)
  assert.equal(h.events.messages[0].msg.kind, 'frame')
})

test('a message from a socket that is no longer current is ignored', () => {
  const h = harness()
  const socket = admitted(h)
  socket.drop()
  socket.receive(frameMessage())
  assert.deepEqual(h.events.messages.map((x) => x.msg.kind), ['seat'])
})

test('a close by the room is reported with its code', () => {
  const h = harness()
  const socket = admitted(h)
  socket.drop(1000)
  assert.deepEqual(h.events.closed, [1000])
})

test('unlinking closes the socket and stops every timer without reporting anything', () => {
  const h = harness()
  const socket = admitted(h)
  h.client.rejoin(60000)
  h.client.unlink()
  assert.equal(socket.closed, 'none')
  h.clock.advance(120000)
  assert.equal(h.sockets.length, 1)
  assert.deepEqual(h.events.closed, [])
  assert.equal(h.events.silent, 0)
  assert.equal(h.events.expired, 0)
  assert.equal(h.clock.pending(), 0)
})

test('forgetting a room clears the saved ticket', () => {
  const h = harness()
  h.client.forget()
  assert.deepEqual(h.tickets, [['clear']])
})
