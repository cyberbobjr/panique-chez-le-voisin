import test from 'node:test'
import assert from 'node:assert/strict'
import { decide, Pace, readEnvelope } from '../duo/room-admission.ts'
import { defaults } from '../shared/domain/rules.ts'

const SECRET = 'a'.repeat(32)
const OTHER = 'b'.repeat(32)
const THIRD = 'c'.repeat(32)
const CREATE = 'live=1&v=2&intro=1&houses=1&create=0&style=coop&theme=0'
const RULES = JSON.stringify(defaults)

function screen(query, secret = SECRET) {
  return readEnvelope('raton, ' + secret, new URLSearchParams(query))
}

function admit(query, room, rules = RULES, secret = SECRET) {
  const screened = screen(query, secret)
  assert.equal(screened.ok, true)
  return decide(screened.value, room, rules)
}

test('A connection without a reserved seat secret is refused as forbidden', () => {
  assert.deepEqual(
    readEnvelope(null, new URLSearchParams(CREATE)),
    { ok: false, status: 403 },
  )
  assert.deepEqual(
    readEnvelope('raton, short', new URLSearchParams(CREATE)),
    { ok: false, status: 403 },
  )
})

test('A client on another protocol version is refused before a seat is reserved', () => {
  const stale = 'live=1&v=1&intro=1&houses=1&create=0&style=coop'
  assert.deepEqual(screen(stale), { ok: false, status: 409 })
  const repeated = CREATE + '&create=0'
  assert.deepEqual(screen(repeated), { ok: false, status: 409 })
})

test('A new room opens only with a known mode, theme and style', () => {
  for (const query of [
    CREATE.replace('create=0', 'create=5'),
    CREATE.replace('style=coop', 'style=unknown'),
    CREATE.replace('create=0', 'create=3').replace('style=coop', 'style=duel'),
    CREATE.replace('theme=0', 'theme=99'),
  ])
    assert.deepEqual(admit(query, undefined), { ok: false, status: 404 }, query)
})

test('A malformed rules header refuses the room with 503', () => {
  assert.deepEqual(admit(CREATE, undefined, 'not json'), {
    ok: false,
    status: 503,
  })
  assert.deepEqual(admit(CREATE, undefined, null), { ok: false, status: 503 })
})

test('A new room plans the chosen house and dresses the first seat only when animal and costume are given', () => {
  const plain = admit(CREATE, undefined)
  assert.equal(plain.ok, true)
  assert.equal(plain.value.fresh, true)
  assert.equal(plain.value.seat, 0)
  assert.equal(plain.value.dress, undefined)
  assert.deepEqual(plain.value.plan, {
    mode: 0,
    style: 'coop',
    rules: defaults,
    night: false,
    theme: 0,
    lastTheme: -1,
  })
  const dressed = admit(CREATE + '&animal=2&costume=4&night=1', undefined)
  assert.deepEqual(dressed.value.dress, { animal: 2, costume: 4 })
  assert.equal(dressed.value.plan.night, true)
  const half = admit(CREATE + '&animal=2', undefined)
  assert.equal(half.value.dress, undefined)
})

test('A live room refuses house parameters sent by a newcomer', () => {
  const room = { seats: [OTHER], left: [false, false] }
  assert.deepEqual(admit(CREATE, room, RULES, THIRD), { ok: false, status: 409 })
})

test('A newcomer takes the free seat and a third player is refused as full', () => {
  const room = { seats: [OTHER], left: [false, false] }
  const joined = admit('live=1&v=2&intro=1&houses=1', room, RULES, THIRD)
  assert.equal(joined.value.seat, 1)
  assert.equal(joined.value.fresh, true)
  const full = { seats: [OTHER, SECRET], left: [false, false] }
  assert.deepEqual(
    admit('live=1&v=2&intro=1&houses=1', full, RULES, THIRD),
    { ok: false, status: 409 },
  )
})

test('Only a reserved seat may resume, and it must say resume=1', () => {
  const room = { seats: [SECRET, OTHER], left: [false, false] }
  const base = 'live=1&v=2&intro=1&houses=1'
  assert.deepEqual(admit(base + '&resume=1', room, RULES, THIRD), {
    ok: false,
    status: 409,
  })
  assert.deepEqual(admit(base, room, RULES, SECRET), { ok: false, status: 409 })
  assert.deepEqual(admit(base + '&resume=2', room, RULES, SECRET), {
    ok: false,
    status: 409,
  })
  const back = admit(base + '&resume=1', room, RULES, SECRET)
  assert.equal(back.value.seat, 0)
  assert.equal(back.value.fresh, false)
})

test('A seat that left the room cannot resume it', () => {
  const room = { seats: [SECRET, OTHER], left: [true, false] }
  assert.deepEqual(
    admit('live=1&v=2&intro=1&houses=1&resume=1', room, RULES, SECRET),
    { ok: false, status: 409 },
  )
})

test('A socket may send sixty frames a second and its window restarts after one second', () => {
  const pace = new Pace(0)
  for (let i = 0; i < 60; i++) assert.equal(pace.admits('{}', 0), true)
  assert.equal(pace.admits('{}', 999), false)
  assert.equal(pace.admits('{}', 1000), true)
})

test('Frames that are not text or exceed 256 characters are refused', () => {
  const pace = new Pace(0)
  assert.equal(pace.admits('x'.repeat(257), 0), false)
  assert.equal(pace.admits(1, 0), false)
  assert.equal(pace.admits('x'.repeat(256), 0), true)
})

test('A command must carry the room match and an increasing sequence', () => {
  const pace = new Pace(0)
  const raw = (seq, match = 'm1') => JSON.stringify({ type: 'begin', seq, match })
  assert.equal(pace.command(raw(1, 'other'), 'm1'), undefined)
  assert.equal(pace.command(raw(1), 'm1').seq, 1)
  assert.equal(pace.command(raw(1), 'm1'), undefined)
  assert.equal(pace.command(raw(0), 'm1'), undefined)
  assert.equal(pace.command(raw(2), 'm1').seq, 2)
})
