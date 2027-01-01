import test from 'node:test'
import assert from 'node:assert/strict'
import {
  attach,
  command,
  expire,
  lost,
  openRoom,
  seatPlayer,
  step,
  welcome,
} from '../duo/room-simulation.ts'
import { defaults } from '../shared/domain/rules.ts'

// Fake transport and clock: no Cloudflare, no Date, no Math.random.
function peer() {
  return {
    readyState: 1,
    sent: [],
    closed: [],
    send(data) {
      this.sent.push(JSON.parse(data))
    },
    close(code, reason) {
      this.readyState = 3
      this.closed.push([code, reason])
    },
  }
}

function clock(start = 0) {
  let at = start
  return {
    now: () => at,
    set: (ms) => {
      at = ms
    },
    random: () => 0.5,
    uuid: () => 'match-1',
  }
}

function room(style, mode, t) {
  const plan = {
    mode,
    style,
    rules: defaults,
    night: true,
    theme: 3,
    lastTheme: -1,
  }
  const live = openRoom(plan, t, t.now())
  const a = peer()
  const b = peer()
  for (const [i, socket] of [a, b].entries()) {
    const seat = seatPlayer(live, 'ab'[i].repeat(32))
    attach(live, seat, socket, t.now())
  }
  return { live, a, b }
}

function begin(live, t) {
  command(live, 0, { type: 'begin', seq: 1, match: 'match-1' }, t.now(), t)
  command(live, 1, { type: 'begin', seq: 1, match: 'match-1' }, t.now(), t)
}

test('A duel seat that stays away forfeits at its deadline and the result lasts five minutes', () => {
  const t = clock(1000)
  const { live, a, b } = room('duel', 4, t)
  welcome(live, 0, t.now(), t)
  welcome(live, 1, t.now(), t)
  begin(live, t)
  assert.equal(live.phase, 'playing')
  lost(live, 1, t.now())
  const deadline = live.reconnectBy.get(1)
  t.set(deadline - 1)
  assert.equal(expire(live, t.now()), 'open')
  assert.equal(live.phase, 'playing')
  t.set(deadline)
  assert.equal(expire(live, t.now()), 'open')
  assert.equal(live.phase, 'result')
  assert.equal(live.idleUntil - deadline, 300_000)
  assert.equal(a.sent.at(-1).frame !== undefined, true)
  t.set(live.idleUntil)
  assert.equal(expire(live, t.now()), 'closed')
  assert.equal(b.readyState, 1)
})

test('A coop room closes when a seat does not return within sixty seconds', () => {
  const t = clock(0)
  const { live } = room('coop', 0, t)
  welcome(live, 0, 0, t)
  welcome(live, 1, 0, t)
  begin(live, t)
  assert.equal(live.phase, 'playing')
  lost(live, 0, 0)
  assert.equal(live.reconnectBy.get(0), 60_000)
  assert.equal(expire(live, 59_999), 'open')
  assert.equal(expire(live, 60_000), 'closed')
})

test('A silent seat is dropped at seven seconds with a timeout close code', () => {
  const t = clock(0)
  const { live, a } = room('coop', 0, t)
  welcome(live, 0, 0, t)
  welcome(live, 1, 0, t)
  begin(live, t)
  assert.equal(step(live, 7_000), 'open')
  assert.deepEqual(a.closed, [[4001, 'timeout']])
  assert.equal(live.peers[0], null)
  assert.equal(live.reconnectBy.has(0), true)
})
