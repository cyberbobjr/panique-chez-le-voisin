import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../frontend/application/session.ts'
import { Player } from '../frontend/application/identity.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
import { Game, pos, cell, distance, start } from '../shared/domain/game.ts'
import { Duo, still } from '../shared/domain/duo.ts'
import { validRules, defaults } from '../shared/domain/rules.ts'
import { validAlias, validIdentity } from '../shared/domain/identity.ts'
import { handle } from '../server/cloudflare.ts'
import { authorize } from '../server/access.ts'

const rules = {
  chasePercent: 150,
  stages: [
    { from: 1, owners: 3, seconds: 97 },
    { from: 4, owners: 8, seconds: 230 },
  ],
}
const store = () => {
  const data = new Map()
  return {
    read: (k) => data.get(k),
    write: (k, v) => {
      data.set(k, v)
      return true
    },
  }
}

test('cache validé, dernière valeur utilisable hors ligne, séries et reprise stables', async () => {
  const s = store(),
    session = new Session(s)
  assert.ok(await session.configuration.refresh({ rules: async () => rules }))
  const next = new Session(s)
  for (const payload of [
    null,
    {},
    'html',
    { ...rules, chasePercent: 201 },
    { ...rules, stages: [...rules.stages, ...rules.stages] },
  ]) {
    assert.equal(validRules(payload), false)
    assert.equal(
      await next.configuration.refresh({ rules: async () => payload }),
      false,
    )
  }
  await next.configuration.refresh({
    rules: async () => {
      throw Error()
    },
  })
  const g = next.start(3)
  assert.equal(g.time, 97)
  assert.equal(g.owners.length, 3)
  next.checkpoint(g)
  await next.configuration.refresh({ rules: async () => defaults })
  assert.equal(new Session(s).saved.time, 97)
  assert.equal(next.start(3).time, 180)
  assert.equal(session.start(1).time, 180)
  assert.equal(session.start(1).owners.length, 1)
  s.write('panique-rules-v1', '{')
  assert.deepEqual(new Session(s).configuration.current, defaults)
})
test('ancien format et contrôle des limites de configuration', () => {
  const old = JSON.parse(encode(new Game({
    difficulty: 3,
    seed: 10,
    round: 11,
    bank: 0,
    rules: defaults,
    previous: [],
    theme: 0,
    generator: 1,
  })))
  old.schema = 1
  delete old.game.rules
  assert.equal(decode(JSON.stringify(old)).owners.length, 2)
  for (const bad of [
    { from: 0 },
    { from: 2 },
    { seconds: 0 },
    { seconds: 1801 },
    { owners: 0 },
    { owners: 9 },
    { owners: 2.5 },
  ]) {
    const value = { ...rules, stages: [{ ...rules.stages[0], ...bad }] }
    assert.equal(validRules(value), false)
    assert.throws(() =>
      decode(
        JSON.stringify({ schema: 2, game: { ...old.game, rules: value } }),
      ),
    )
  }
})
test('huit départs distincts et sûrs, plan inchangé et vitesse réservée à la poursuite', () => {
  for (let seed = 0; seed < 25; seed++) {
    const g = new Game({ difficulty: 3, seed, round: 4, bank: 50, rules })
    assert.equal(g.time, 230)
    assert.deepEqual(g.floors, new Game({ difficulty: 3, seed, round: 4 }).floors)
    assert.equal(
      new Set(g.owners.map((o) => cell(o.enemy.x, o.enemy.y))).size,
      8,
    )
    for (const o of g.owners)
      assert.ok(
        distance(o.enemy, g.p) > 7 &&
          !g.floor.tiles[cell(o.enemy.x, o.enemy.y)],
      )
    assert.equal(decode(encode(g)).owners.length, 8)
  }
  function travel(hunt, config) {
    const g = new Game({ difficulty: 0, seed: 77, round: 1, bank: 0, rules: config })
    const o = g.owners[0]
    const before = { ...o.enemy }
    o.hunt = hunt
    g.tick(0.01)
    return distance(o.enemy, before)
  }
  assert.equal(travel(0, defaults), travel(0, rules))
  assert.ok(Math.abs(travel(1, rules) / travel(1, defaults) - 1.5) < 1e-8)
})
test('pseudo facultatif, restauration, modification, suppression sans toucher à la collection', async () => {
  const s = store()
  s.write('panique-collection-v1', '{"coins":27}')
  const local = { alias: 'Raton-Menthe-00', avatar: 3 }
  assert.equal(validIdentity(local), true)
  for (const bad of [
    'Alex',
    'a@b.c',
    'Raton-Menthe-0',
    'Raton-Menthe-00-A',
    null,
  ])
    assert.equal(validAlias(bad), false)
  const calls = []
  const remote = {
    publish: async (p, key) => {
      calls.push(key)
      return true
    },
    remove: async (key) => calls.push(key),
  }
  const a = new Player(s, remote)
  a.keep(local)
  assert.equal(calls.length, 0)
  await a.publish(local)
  const b = new Player(s, remote)
  await b.publish({ ...local, avatar: 0 })
  assert.equal(b.published.avatar, 0)
  await b.remove()
  assert.equal(new Set(calls).size, 1)
  assert.equal(new Player(s, remote).local, undefined)
  assert.equal(new Session(s).profile.coins, 27)
})
test('API ferme les accès anonymes, les origines étrangères et les jetons absents', async () => {
  const origin = 'https://raton.example'
  const admin = new Request(origin + '/pilotage/data')
  assert.equal(await authorize(admin, { LOCAL_DEMO: 'yes' }), null)
  assert.equal((await handle(admin, {})).status, 403)
  const post = (path, body, from = origin, method = 'POST') =>
    handle(
      new Request(origin + path, {
        method,
        headers: { origin: from, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { ONLINE_ENABLED: 'yes' },
    )
  assert.equal(
    (
      await post(
        '/api/usage',
        { mode: 1, event: 'start' },
        'https://else.example',
      )
    ).status,
    403,
  )
  assert.equal(
    (await post('/api/usage', { mode: 1, event: 'start', alias: 'foo' }))
      .status,
    400,
  )
  assert.equal(
    (await post('/api/availability', { alias: 'not a valid name' })).status,
    400,
  )
  assert.equal((await post('/api/player', {}, origin, 'DELETE')).status, 401)
})
test('duo, pièce unique, étages séparés, capture, libération, double capture', () => {
  const duo = new Duo(1, defaults),
    [a, b] = duo.players
  const step = (action = false) =>
    duo.tick(1 / 60, [still(), { ...still(), action }])
  a.floor.items.set(start, 'coin')
  b.p = { ...a.p }
  step()
  assert.equal(a.score, 1)
  assert.equal(b.score, 1)
  b.z = 1
  a.owners[0].enemy = { ...a.p }
  step()
  assert.deepEqual(duo.captured, [true, false])
  step(true)
  assert.equal(duo.captured[0], true)
  b.z = 0
  step(true)
  assert.deepEqual(duo.captured, [false, false])
  a.grace = b.grace = 0
  step()
  assert.equal(a.result, 'result.caught')
  assert.equal(b.result, a.result)
})
test('Défi duo, cumul commun, nouveau palier et temps écoulé', () => {
  const g = new Game({ difficulty: 3, seed: 21, round: 3, bank: 44, rules })
  const duo = new Duo(3, rules, g)
  g.score = g.total - 1
  g.floor.items.set(start, 'coin')
  duo.tick(0.01, [still(), still()])
  const next = duo.next()
  for (const p of next.players) {
    assert.equal(p.round, 4)
    assert.equal(p.bank, 44 + g.total)
    assert.equal(p.owners.length, 8)
    assert.equal(p.time, 230)
  }
  next.players[0].time = 0.001
  next.tick(0.01, [still(), still()])
  assert.ok(next.players.every((p) => p.result === 'result.timeout'))
})

test('Access, jeton signé, lecture seule et refus des identités non autorisées', async (t) => {
  const { generateKeyPair, exportJWK, SignJWT } = await import('jose')
  const { publicKey, privateKey } = await generateKeyPair('RS256')
  const publicJwk = await exportJWK(publicKey)
  const issuer = 'https://test-rafgab.cloudflareaccess.com'
  const env = {
    ADMIN_ORIGIN: 'https://demo.example',
    ACCESS_ISSUER: issuer,
    ACCESS_AUD: 'test',
    READER_SUB: 'reader',
    ADMIN_SUB: 'admin',
  }
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ keys: [{ ...publicJwk, kid: 'mock' }] }),
  )
  const request = async (sub, aud = 'test', exp = '5m', iss = issuer) => {
    const token = await new SignJWT({ sub })
      .setProtectedHeader({ alg: 'RS256', kid: 'mock' })
      .setAudience(aud)
      .setExpirationTime(exp)
      .setIssuer(iss)
      .sign(privateKey)
    return new Request('https://demo.example/pilotage/data', {
      method: 'PUT',
      body: '{}',
      headers: {
        'Cf-Access-Jwt-Assertion': token,
        Origin: 'https://demo.example',
        'Content-Type': 'application/json',
      },
    })
  }
  assert.equal((await authorize(await request('reader'), env)).role, 'reader')
  assert.equal((await handle(await request('reader'), env)).status, 403)
  const reader = await request('reader')
  const moderation = new Request(reader.url + '?view=players', {
    method: 'POST',
    headers: reader.headers,
    body: '{}',
  })
  assert.equal((await handle(moderation, env)).status, 403)
  assert.equal((await authorize(await request('admin'), env)).role, 'admin')
  const signed = await request('admin')
  for (const url of ['https://other.pages.dev', 'http://demo.example']) {
    assert.equal(
      await authorize(new Request(url, { headers: signed.headers }), env),
      null,
    )
  }
  assert.equal(
    await authorize(signed, { ...env, ADMIN_ORIGIN: undefined }),
    null,
  )
  for (const args of [
    ['other'],
    ['admin', 'wrong'],
    ['admin', 'test', 1],
    ['admin', 'test', '5m', 'wrong'],
  ])
    assert.equal(await authorize(await request(...args), env), null)
})

test('pilotage sans authentification limité aux deux serveurs sur le Mac', async () => {
  for (const port of [8791, 8793]) {
    const req = new Request('http://127.0.0.1:' + port + '/pilotage/')
    assert.equal(await authorize(req, {}), null)
    assert.equal((await authorize(req, { LOCAL_DEMO: 'yes' })).role, 'admin')
  }
  for (const origin of [
    'http://127.0.0.1:8000',
    'http://192.168.1.10:8791',
    'https://raton.promptima.app',
    'https://preview.pages.dev',
  ]) {
    const env = { LOCAL_DEMO: 'yes' }
    assert.equal(await authorize(new Request(origin + '/pilotage/'), env), null)
    for (const method of ['GET', 'PUT']) {
      const request = new Request(origin + '/pilotage/data', {
        method,
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: method === 'PUT' ? '{}' : undefined,
      })
      assert.equal((await handle(request, env)).status, 403)
    }
  }
})

test('pilotage de production limité au lanceur dédié et à sa boucle locale', async () => {
  const local = new Request('http://127.0.0.1:8794/pilotage/')
  const env = { LOCAL_PROD_ADMIN: 'yes' }
  assert.equal((await authorize(local, env)).actor, 'local-production')
  assert.equal(await authorize(local, { LOCAL_DEMO: 'yes' }), null)
  for (const origin of [
    'http://127.0.0.1:8791',
    'https://raton.promptima.app',
    'https://raton-news-cap.pages.dev',
    'http://192.168.10.1:8794',
  ])
    assert.equal(
      await authorize(new Request(origin + '/pilotage/data'), env),
      null,
    )
})
test('salons, profils et événements passent par le limiteur privé', async () => {
  const { onRequest } = await import('../functions/api/_middleware.ts')
  const guard = (await import('../duo/worker.ts')).default
  const next = () => new Response(null, { status: 204 })
  for (const [path, scope] of [
    ['room', 'room'],
    ['availability', 'alias'],
    ['player', 'alias'],
    ['usage', 'usage'],
  ]) {
    const request = new Request('https://raton.example/api/' + path, {
      headers: { 'CF-Connecting-IP': '192.0.2.1' },
    })
    assert.equal((await onRequest({ request, env: {}, next })).status, 503)
    for (const success of [true, false]) {
      const LIMIT = {
        limit: async ({ key }) => {
          assert.equal(key, 'raton/' + scope + '/192.0.2.1')
          return { success }
        },
      }
      const GUARD = {
        fetch: (url, init) => guard.fetch(new Request(url, init), { LIMIT }),
      }
      assert.equal(
        (await onRequest({ request, env: { GUARD }, next })).status,
        success ? 204 : 429,
      )
    }
  }
  const request = new Request('https://raton.example/api/rules')
  assert.equal((await onRequest({ request, env: {}, next })).status, 204)
})

test('le bruit et le premier regard ne déclenchent pas le multiplicateur de poursuite', () => {
  function simulate(chasePercent, duo) {
    const config = {
      chasePercent,
      stages: [{ from: 1, owners: 2, seconds: 180 }],
    }
    const g = new Game({ difficulty: 3, seed: 77, round: 1, bank: 0, rules: config })
    const team = duo ? new Duo(3, config, g) : null
    if (team) team.players[1].ghost = 10
    const [hunter, other] = g.owners
    g.floor.tiles.fill(0, start - 5, start + 4)
    g.floor.items.clear()
    hunter.enemy = pos(start - 2)
    hunter.target = start - 5
    hunter.angle = Math.PI
    function step(x = 0) {
      if (team) team.tick(1 / 60, [{ ...still(), x }, still()])
      else g.tick(1 / 60, x, 0)
    }
    for (let i = 0; i < 17; i++) step(-1)
    assert.ok(hunter.heard > 0 && hunter.hunt <= 0)
    const noise = { ...hunter.enemy }
    hunter.angle = 0
    step()
    assert.ok(hunter.notice > 0 && hunter.hunt <= 0)
    assert.deepEqual(hunter.enemy, noise)
    for (let i = 0; i < 60 && hunter.hunt <= 0; i++) step()
    assert.ok(hunter.hunt > 0 && other.hunt <= 0)
    return {
      noise,
      movement: distance(noise, hunter.enemy),
      patrol: other.enemy,
    }
  }
  for (const duo of [false, true]) {
    const normal = simulate(100, duo)
    const fast = simulate(150, duo)
    assert.deepEqual(fast.noise, normal.noise)
    assert.deepEqual(fast.patrol, normal.patrol)
    assert.ok(normal.movement > 0)
    assert.ok(Math.abs(fast.movement / normal.movement - 1.5) < 1e-8)
  }
})

test('statistiques individuelles liées à une réservation active uniquement', async () => {
  const calls = []
  const s = store()
  const remote = {
    publish: async () => true,
    usage: (data, token) => calls.push({ data, token }),
  }
  const p = new Player(s, remote)
  const name = { alias: 'Panda-Citron-12', avatar: 3 }
  const solo = { mode: 1, event: 'start' },
    guest = { mode: 5, event: 'start', guest: true }
  assert.throws(() => p.keep({ alias: 'Libre', avatar: 3 }))
  p.keep(name)
  p.usage(solo)
  p.usage(guest)
  assert.deepEqual(calls, [{ data: solo, token: undefined }])
  await p.publish(name)
  p.usage(guest)
  assert.match(calls[1].token, /^[a-f0-9]{64}$/)
  p.keep(name)
  new Player(s, remote).usage(solo)
  assert.equal(calls[2].token, undefined)
  const temporary = new Player({ read: () => null, write: () => false }, remote)
  assert.equal(temporary.keep(name), false)
  assert.deepEqual(temporary.local, name)
})

test('la liste des pseudos, les actions et les statistiques ne sont jamais publiques', async () => {
  const origin = 'https://raton.promptima.app'
  for (const method of ['GET', 'POST']) {
    const req = new Request(origin + '/pilotage/data?view=players', {
      method,
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: method === 'POST' ? '{}' : undefined,
    })
    assert.equal(
      (await handle(req, { LOCAL_DEMO: 'yes', LOCAL_PROD_ADMIN: 'yes' }))
        .status,
      403,
    )
  }
})

test('synchronisation différée après panne, preuve réutilisée et profil local historique préservé', async () => {
  const s = store(),
    tokens = []
  const remote = {
    publish: async (_, token) => {
      tokens.push(token)
      if (tokens.length === 1) throw Error('Network')
      return true
    },
  }
  const local = { alias: 'Panda-Citron-12', avatar: 3 }
  const p = new Player(s, remote)
  assert.equal(await p.confirm(local, false), 'saved')
  assert.equal(new Player(s, remote).pending, false)
  assert.equal(tokens.length, 0)
  assert.equal(await p.confirm(local, true), 'pending')
  const restart = new Player(s, remote)
  assert.deepEqual(restart.local, local)
  assert.equal(restart.pending, true)
  assert.equal(await restart.confirm(restart.local, true), 'saved')
  assert.equal(new Set(tokens).size, 1)
  assert.equal(tokens.length, 2)
  assert.equal(new Player(s, remote).pending, false)
  assert.deepEqual(restart.published, local)
})

test('équilibrage par mode isolé du Défi, anciens réglages, solo et duo', async () => {
  const modes = [
    { owners: 1, seconds: 200, chasePercent: 90 },
    { owners: 3, seconds: 165, chasePercent: 100 },
    { owners: 2, seconds: 150, chasePercent: 125 },
  ]
  const next = { ...rules, modes }
  assert.ok(validRules(next))
  for (const m of [
    [],
    modes.slice(1),
    [...modes, modes[0]],
    null,
    ...[
      { seconds: 14 },
      { owners: 9 },
      { owners: 0 },
      { seconds: 1801 },
      { chasePercent: 201 },
      { chasePercent: 24 },
      { extra: true },
    ].map((change) => [...modes.slice(0, 2), { ...modes[2], ...change }]),
  ]) {
    assert.equal(validRules({ ...rules, modes: m }), false)
  }
  const s = store()
  const session = new Session(s)
  const old = new Game({ difficulty: 2, seed: 555, round: 1, bank: 0, rules })
  assert.equal(old.duration, 180)
  assert.equal(old.owners.length, 1)
  session.checkpoint(old)
  await session.configuration.refresh({ rules: async () => next })
  const offline = new Session(s)
  assert.equal(offline.saved.owners.length, 1)
  assert.equal(offline.saved.time, 180)
  for (const [i, mode] of modes.entries()) {
    const g = offline.start(i)
    const duo = new Duo(i, next)
    for (const game of [g, decode(encode(g)), ...duo.players]) {
      assert.equal(game.time, mode.seconds)
      assert.equal(game.duration, mode.seconds)
      assert.equal(game.owners.length, mode.owners)
    }
    assert.equal(duo.frame(1).owners.length, mode.owners)
  }
  const challenge = offline.start(3)
  assert.equal(challenge.time, 97)
  assert.equal(challenge.owners.length, 3)
  function speed(hunt, config) {
    const game = new Game({ difficulty: 2, seed: 555, round: 1, bank: 0, rules: config })
    const owner = game.owners[0]
    const before = { ...owner.enemy }
    owner.hunt = hunt
    game.tick(0.01)
    return distance(before, owner.enemy)
  }
  const slow = {
    ...next,
    modes: modes.map((m) => ({ ...m, chasePercent: 100 })),
  }
  assert.equal(speed(0, next), speed(0, slow))
  assert.ok(Math.abs(speed(1, next) / speed(1, slow) - 1.25) < 1e-8)
})

test('duo, apparences des deux joueurs conservées à la maison suivante', () => {
  const team = new Duo(3, defaults)
  team.dress(0, 2, 8)
  team.dress(1, 1, 4)
  team.dress(1, 78, -2)
  team.players[0].result = 'result.victory'
  for (const duo of [team, team.next()]) {
    const { self, partner } = duo.frame(0)
    assert.deepEqual(
      [self.animal, self.costume, partner.animal, partner.costume],
      [2, 8, 1, 4],
    )
    assert.equal(duo.frame(1).partner.animal, 2)
  }
})
