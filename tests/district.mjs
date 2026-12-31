import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session } from '../frontend/application/session.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
import { Game, paths, start, cell, pos } from '../frontend/domain/game.ts'
import { defaults, validRules } from '../frontend/domain/rules.ts'
import { kinds, standard, cast } from '../frontend/domain/neighbors.ts'
import { awards, Profile } from '../frontend/domain/profile.ts'
import { Room } from '../duo/worker.ts'

test('500 maisons, tirage indépendant, paliers, accès, pauses et combinaisons', () => {
  const combinations = new Set()
  let previous = []
  for (let i = 1; i <= 500; i++) {
    const round = (i % 25) + 1
    const g = new Game(3, i, round, 0, defaults, previous)
    assert.equal(g.secret, round % 5 === 0)
    assert.equal(g.owners.length, round >= 11 ? 2 : 1)
    const roster = g.owners.map((o) => o.kind)
    assert.equal(new Set(roster).size, roster.length)
    if (g.neighborhood.dog) {
      assert(!previous.includes('dog'))
      assert(!roster.includes('detective') && !roster.includes('athlete'))
      roster.push('dog')
      const route = paths(g.floor.tiles, start)
      assert(route[g.neighborhood.treat] >= 0)
      assert(!g.floor.items.has(g.neighborhood.treat))
      assert(route[cell(g.neighborhood.dog.p.x, g.neighborhood.dog.p.y)] >= 0)
    }
    for (const kind of roster)
      assert(standard.from[kinds.indexOf(kind)] <= round)
    combinations.add(roster.join(','))
    assert.deepEqual(
      roster,
      cast(defaults, g.difficulty, round, i, g.owners.length, previous),
    )
    const b = decode(encode(g))
    assert.deepEqual(b.neighborhood, g.neighborhood)
    assert.deepEqual(
      b.owners.map((o) => o.kind),
      g.owners.map((o) => o.kind),
    )
    for (const [j, f] of g.floors.entries()) {
      assert.deepEqual(b.floors[j].tiles, f.tiles)
      const route = paths(f.tiles, start)
      for (const n of f.items.keys()) assert(route[n] >= 0)
    }
    previous = roster
  }
  assert(combinations.size > 25)
})

test('mode, réglages bornés et pondération, les anciens réglages restent valides', () => {
  const rules = { ...defaults, neighbors: structuredClone(standard) }
  assert(validRules(rules))
  rules.neighbors.weights[1] = [0, 0, 100, 0, 0, 0, 100]
  assert.deepEqual(cast(rules, 1, 0, 5, 1), ['detective', 'dog'])
  assert.deepEqual(cast(rules, 1, 0, 5, 1, ['dog']), ['detective'])
  for (const mutate of [
    (b) => b.weights[0].fill(0),
    (b) => b.from.fill(2),
    (b) => (b.from[0] = 0),
    (b) => (b.weights[2][6] = 101),
    (b) => (b.weights[3][0] = -1),
    (b) => (b.seconds.sleep = 999),
    (b) => (b.seconds.sleep = { toString: 0 }),
    (b) => (b.seconds.repair = 0),
    (b) => (b.seconds.sprint = '1'),
    (b) => (b.seconds.inspection = 1),
    (b) => (b.extra = 1),
    (b) => delete b.seconds.tracks,
  ]) {
    const r = structuredClone(rules)
    mutate(r.neighbors)
    assert.equal(validRules(r), false)
  }
  let repeats = 0
  for (let i = 0; i < 500; i++)
    if (cast(defaults, 0, 0, i, 1, ['classic'])[0] === 'classic') repeats++
  assert(repeats < 150)
})

test('migration réelle 1.6.1, pas de nouveau voisin imposé en cours de partie', () => {
  const raw = readFileSync(
    new URL('./fixtures/house11-v161.json', import.meta.url),
    'utf8',
  )
  const g = decode(raw)
  assert.deepEqual(
    g.owners.map((o) => o.kind),
    ['classic', 'classic'],
  )
  assert.equal(g.neighborhood.dog, null)
  assert(g.elapsed > 0)
  assert.deepEqual(
    [g.round, g.bank, g.animal, g.costume, g.kit.toy],
    [11, 458, 3, 5, true],
  )
  assert.deepEqual([...g.floor.items], JSON.parse(raw).game.floors[0].items)
  const saved = JSON.parse(encode(g))
  assert.equal(saved.schema, 5)
  assert.equal(saved.game.generator, 1)
  for (const mutate of [
    (s) => (s.owners[0].special.phase = 'sleep'),
    (s) => (s.owners[0].special.job = 'closed'),
    (s) => (s.owners[0].special.phase = 'broken'),
    (s) => (s.owners[1].kind = 'dog'),
    (s) => (s.neighborhood.awards = ['coin']),
    (s) => (s.neighborhood.tracks = [{ x: 1, y: 0, z: 100 }]),
    (s) => (s.neighborhood.treat = 99),
  ]) {
    const bad = structuredClone(saved)
    mutate(bad.game)
    assert.throws(() => decode(JSON.stringify(bad)))
  }
})

test('album et huit succès gratuits, chaque maison et récompense une seule fois', () => {
  const db = new Map([
    [
      'panique-collection-v1',
      JSON.stringify({
        coins: 57,
        owned: [0, 2],
        animals: [0, 3],
        unlocked: ['coin'],
      }),
    ],
  ])
  const store = { read: (k) => db.get(k), write: (k, v) => db.set(k, v) }
  const s = new Session(store)
  const g = new Game(3, 2, 11)
  const fresh = s.encounter(g)
  assert(fresh.length >= 2)
  assert.deepEqual(s.encounter(g), [])
  s.saveProfile()
  s.checkpoint(g)
  const resumed = new Session(store)
  assert.deepEqual(resumed.encounter(resumed.saved), [])
  assert.equal(resumed.victory(resumed.saved), false)
  resumed.saved.result = 'Toutes les pièces !'
  assert(resumed.victory(resumed.saved))
  assert(!resumed.victory(resumed.saved))
  for (const kind of fresh)
    assert.deepEqual(resumed.profile.album[kind], { met: 1, won: 1 })
  assert(!resumed.profile.completeAlbum)
  for (const kind of kinds) {
    const single = kind === 'dog' ? new Game(3, 31, 11) : new Game(0, 81)
    if (kind !== 'dog') single.owners[0].kind = kind
    resumed.encounter(single)
  }
  assert(resumed.profile.completeAlbum)
  for (const [id, title] of awards.slice(12)) {
    assert.equal(resumed.profile.reward(id, 0), title)
    assert.equal(resumed.profile.reward(id, 0), '')
  }
  resumed.saveProfile()
  const p = new Session(store).profile
  assert.equal(p.unlocked.length, 24)
  assert.deepEqual(p.unlocked, ['coin', ...awards.slice(12).map(([id]) => id)])
  assert.equal(p.coins, 57)
  assert.deepEqual(p.owned, [0, 2])
  assert.deepEqual(p.animals, [0, 3])
  assert.deepEqual(
    new Profile('{"album":{"dog":{"met":-1,"won":1}}}').album.dog,
    { met: 0, won: 0 },
  )
})

test('sauvegarde en pause et reprise de toutes les phases, sans application du temps mural', () => {
  const cases = [
    ['sleeper', 'sleep'],
    ['sleeper', 'wake'],
    ['detective', 'track'],
    ['athlete', 'ready'],
    ['athlete', 'sprint'],
    ['athlete', 'recover'],
    ['grandma', 'inspect'],
    ['handyman', 'repair'],
  ]
  for (const [i, [kind, phase]] of cases.entries()) {
    const g = new Game(3, 31, 11)
    const owner = g.owners[0]
    owner.kind = kind
    owner.special.phase = phase
    owner.special.left = 0.4
    if (phase === 'inspect')
      owner.special.focus = g.floor.tiles.findIndex((n) => Math.abs(n) === 5)
    if (phase === 'repair') {
      owner.special.job = 'peel'
      owner.special.focus = start
      g.floor.peels.add(start)
    }
    const dog = g.neighborhood.dog
    dog.phase = ['patrol', 'sniff', 'bark', 'eat'][i % 4]
    dog.left = dog.phase === 'eat' || dog.phase === 'bark' ? 0.45 : 0
    const raw = encode(g)
    const copy = decode(raw)
    assert.deepEqual(copy.owners[0].special, owner.special)
    assert.deepEqual(copy.neighborhood, g.neighborhood)
    for (let j = 0; j < 90; j++) {
      g.tick(1 / 60)
      copy.tick(1 / 60)
    }
    assert.equal(copy.time, g.time)
    assert.deepEqual(copy.owners[0].special, owner.special)
    assert.deepEqual(copy.neighborhood, g.neighborhood)
  }
})

// Run the real authoritative room with a virtual clock and two in-memory socket pairs.
test('salon, départ commun, reconnexion avant et après départ, pause et maison suivante', (t) => {
  let step
  class Socket extends EventTarget {
    readyState = 1
    messages = []
    accept() {}
    send(s) {
      this.messages.push(JSON.parse(s))
    }
    input(data) {
      this.dispatchEvent(new MessageEvent('message', { data }))
    }
    close() {
      this.readyState = 3
      this.dispatchEvent(new Event('close'))
    }
  }
  const old = globalThis.WebSocketPair
  globalThis.WebSocketPair = class {
    client = new Socket()
    server = new Socket()
  }
  t.after(() => {
    globalThis.WebSocketPair = old
  })
  t.mock.method(globalThis, 'setInterval', (fn) => {
    step = fn
    return 5
  })
  t.mock.method(globalThis, 'clearInterval', () => {})
  const RealResponse = globalThis.Response
  t.mock.method(globalThis, 'Response', function (body, options) {
    return options.status === 101 ? options : new RealResponse(body, options)
  })
  const r = new Room()
  function connect(id, suffix = '') {
    const request = new Request(
      'https://local/api/room?live=1&intro=1&houses=1' + suffix,
      {
        headers: {
          'Sec-WebSocket-Protocol': 'raton, ' + id.repeat(32),
          'X-Game-Rules': JSON.stringify(defaults),
        },
      },
    )
    return r.fetch(request)
  }
  connect('a', '&create=3')
  assert.equal(
    r.fetch(
      new Request('https://local/api/room?live=1', {
        headers: { 'Sec-WebSocket-Protocol': 'raton, ' + 'c'.repeat(32) },
      }),
    ).status,
    409,
  )
  connect('b')
  const [a, b] = r.sockets
  assert.equal(connect('c').status, 409)
  const lead = r.game.players[0]
  assert(a.messages.at(-1).preview)
  assert.deepEqual(
    a.messages.at(-1).preview.owners,
    b.messages.at(-1).preview.owners,
  )
  a.input('begin')
  a.input('begin')
  b.input('resume')
  step()
  assert.equal(lead.elapsed, 0)
  a.close()
  connect('a', '&resume=1')
  const host = r.sockets[0]
  assert.equal(host.messages.at(-1).ready, true)
  b.input('begin')
  assert.equal(host.messages.at(-1).frame.self.time, lead.duration)
  step()
  assert(lead.elapsed > 0)
  const time = lead.time
  host.input('pause')
  b.close()
  step()
  connect('b', '&resume=1')
  step()
  assert.equal(lead.time, time)
  const guest = r.sockets[1]
  assert.equal(guest.messages.at(-1).event, 'pause')
  guest.input('resume')
  host.input('resume')
  assert.equal(host.readyState, 1)
  step()
  assert(lead.time < time)
  lead.score = lead.total - 1
  lead.p = pos(start)
  lead.floor.items.set(start, 'coin')
  step()
  assert(lead.cleared)
  host.input('resume')
  guest.input('resume')
  assert.equal(host.messages.at(-1).preview.round, 2)
  assert.equal(guest.messages.at(-1).preview.bank, lead.total)
  host.input('begin')
  step()
  assert.equal(r.game.players[0].elapsed, 0)
  guest.input('begin')
  step()
  assert(r.game.players[0].elapsed > 0)
  guest.input('leave')
  assert(!r.game)

  // Both seats must survive a lost link while the landing is reserved and
  // a countdown is about to cross its phase boundary.
  t.mock.method(Math, 'random', () => 1 / 4294967296)
  connect('a', '&create=4&theme=5')
  connect('b')
  for (const socket of r.sockets) socket.input('begin')
  const toy = r.game.players[0]
  const spring = toy.mechanisms[0].find((m) => m.kind === 'spring')
  toy.p = pos(spring.n)
  r.sockets[0].input(JSON.stringify({ x: 0, y: 0, action: true }))
  step()
  assert(toy.motion.jump > 0)
  Object.assign(toy.calendar, {
    phase: 'warning',
    kind: 'rain',
    left: 0.025,
    serial: 1,
    duration: 15,
  })
  for (const [i, id] of ['a', 'b'].entries()) {
    const frozen = structuredClone([toy.motion, toy.calendar, toy.mechanisms])
    r.sockets[i].close()
    step()
    assert.deepEqual([toy.motion, toy.calendar, toy.mechanisms], frozen)
    assert.equal(connect(id, '&resume=1').status, 101)
    step()
    step()
    const frame = r.sockets[i].messages.at(-1).frame
    assert.equal(frame.self.calendar.phase, 'active')
    assert.equal(frame.self.calendar.serial, 1)
    assert((i ? frame.partner.jump : frame.self.motion.jump) > 0)
  }
  for (let i = 0; i < 12; i++) step()
  assert.equal(toy.motion.jump, 0)
  assert.equal(toy.neighborhood.awards.filter((id) => id === 'jump').length, 1)
  r.sockets[0].input('leave')
})
