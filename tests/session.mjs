import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../frontend/application/session.ts'
import { Game, pos } from '../shared/domain/game.ts'
import {
  languages,
  setLanguage,
  t,
  help,
} from '../frontend/adapters/browser/i18n.ts'
import { bump } from '../scripts/semver.mjs'
function storage() {
  const data = new Map()
  return {
    read: (k) => data.get(k) ?? null,
    write(k, v) {
      if (v === null) data.delete(k)
      else data.set(k, v)
      return true
    },
  }
}
test('reload preserves the running simulation, including patrol paths and collected items', () => {
  for (const mode of [0, 1, 2, 3]) {
    const store = storage(),
      s = new Session(store)
    const g = new Game({
      difficulty: mode,
      seed: 2507,
      round: 11,
      bank: 45,
      previous: [],
      theme: 2,
    })
    g.night = true
    g.costume = 3
    g.theme = 2
    g.z = g.floors.length - 1
    g.p = pos(g.floor.items.keys().next().value)
    g.silence = 6
    g.ghost = 8
    g.floor.peels.add(g.floor.chest)
    for (let i = 0; i < 60; i++) g.tick(1 / 60, 0, 0)
    s.checkpoint(g)
    const restored = new Session(store).saved
    assert.ok(restored)
    for (let i = 0; i < 180; i++) {
      g.tick(1 / 60, 0, 0)
      restored.tick(1 / 60, 0, 0)
    }
    assert.deepEqual(restored.owners, g.owners)
    assert.deepEqual(restored.floors, g.floors)
    assert.equal(restored.time, g.time)
    assert.equal(restored.points, g.points)
    assert.equal(restored.z, g.z)
    assert.equal(restored.silence, g.silence)
    assert.equal(restored.night, true)
  }
})
test('completed challenge persists next house once and defeat clears it', () => {
  const store = storage(),
    s = new Session(store)
  const g = new Game({ difficulty: 3, seed: 354, round: 10, bank: 420 })
  g.score = g.total
  g.result = 'result.victory'
  g.night = true
  s.finish(g)
  const next = new Session(store).saved
  assert.equal(next.round, 11)
  assert.equal(next.owners.length, 2)
  assert.equal(next.bank, g.points)
  next.result = 'result.caught'
  s.finish(next)
  assert.equal(new Session(store).saved, null)
  assert.deepEqual(s.records(3, true), [next.points, next.points])
  assert.deepEqual(s.records(3, false), [0, 0])
})
test('damaged saves are ignored without touching a profile or the original data', () => {
  const store = storage(),
    s = new Session(store)
  s.profile.coins = 20
  s.saveProfile()
  for (const value of ['{', 'null', '{"schema":2}', '{"schema":1,"game":{}}']) {
    store.write('panique-run-v1', value)
    const check = new Session(store)
    assert.equal(check.saved, null)
    assert.equal(check.invalidSave, true)
    assert.equal(check.profile.coins, 20)
    assert.equal(store.read('panique-run-v1'), value)
  }
})
test('a write failure keeps in-memory progress', () => {
  const s = new Session({ read: () => null, write: () => false })
  const game = s.start(1)
  assert.equal(s.checkpoint(game), false)
  assert.equal(s.saved, game)
})
test('translations support all six languages and locale variants', () => {
  assert.equal(help.length, 17)
  const play = ['fr', 'en', 'pt', 'es', 'de', 'it'].map((code) => {
    setLanguage(code)
    return t('button.play')
  })
  assert.equal(new Set(play).size, 6)
  assert.equal(
    setLanguage('pt-BR'),
    languages.includes('pt-br') ? 'pt-br' : 'pt',
  )
  assert.equal(setLanguage('PT'), 'pt')
  assert.equal(t('house.completed', 11), 'Casa 11 concluída!')
  assert.equal(setLanguage('invalid'), 'fr')
})
test('SemVer increments only the requested component and resets smaller components', () => {
  assert.equal(bump('1.9.9'), '1.9.10')
  assert.equal(bump('1.9.9', 'minor'), '1.10.0')
  assert.equal(bump('1.9.9', 'major'), '2.0.0')
  assert.throws(() => bump('1.01.1'))
  assert.throws(() => bump('1.0.0', 'oops'))
})

test('nouveautés par version, anciens profils et reprise sans toucher aux parties', async () => {
  const { releaseNotice } = await import('../frontend/application/news.ts')
  const store = storage()
  assert.equal(releaseNotice(store, '1.6.0').pending, false)
  store.write('panique-run-v1', 'partie')
  assert.equal(releaseNotice(store, '1.6.0').pending, false)
  const next = releaseNotice(store, '1.6.1')
  assert.ok(next.pending)
  assert.ok(releaseNotice(store, '1.6.1').pending)
  next.acknowledge()
  assert.equal(releaseNotice(store, '1.6.1').pending, false)
  assert.equal(store.read('panique-run-v1'), 'partie')
  const legacy = storage()
  legacy.write('panique-alias-v1', 'ancien profil')
  assert.ok(releaseNotice(legacy, '1.6.0').pending)
})

test('animaux et costumes indépendants, combinables et conservés en Défi', async () => {
  const { animals } = await import('../shared/domain/profile.ts')
  const store = storage()
  store.write(
    'panique-collection-v1',
    JSON.stringify({
      owned: [0, 8],
      equipped: 8,
      unlocked: ['coin'],
      coins: 5,
    }),
  )
  const s = new Session(store),
    p = s.profile
  assert.equal(p.animal, 0)
  assert.deepEqual(p.animals, [0])
  assert.equal(p.chooseAnimal(-1), false)
  assert.equal(p.chooseAnimal(1.5), false)
  assert.equal(p.chooseAnimal(animals.length), false)
  assert.equal(p.chooseAnimal(2), false)
  assert.equal(p.coins, 5)
  for (const [id, animal] of animals.entries()) {
    p.coins = animal.price
    assert.ok(p.chooseAnimal(id))
    assert.equal(p.coins, 0)
    assert.ok(p.chooseAnimal(0) && p.chooseAnimal(id))
    assert.equal(p.equipped, 8)
    s.saveProfile()
    const saved = new Session(store)
    assert.deepEqual(saved.profile, p)
    const game = saved.start(3)
    assert.equal(game.animal, id)
    saved.checkpoint(game)
    const resumed = new Session(store).saved
    assert.equal(resumed.costume, 8)
    assert.equal(resumed.animal, id)
    resumed.result = 'result.victory'
    assert.equal(resumed.nextHouse().animal, id)
  }
  assert.deepEqual(p.unlocked, ['coin'])
  const raw = JSON.parse(store.read('panique-run-v1'))
  raw.game.animal = 99
  store.write('panique-run-v1', JSON.stringify(raw))
  assert.ok(new Session(store).invalidSave)
})

test('paused pickup and prop timers survive an offline checkpoint and a locale change', () => {
  const store = storage()
  const session = new Session(store)
  const g = new Game({ difficulty: 0, seed: 123 })
  g.started = true
  g.receive('🪶')
  g.receive('🧲')
  for (const key of ['tv', 'alarm', 'door', 'soap']) {
    g.p = pos(g.floor.fun[key])
    g.action()
  }
  g.p = pos(g.floor.banana)
  g.action()
  assert.equal(g.floor.fun.puddle, g.floor.banana)
  g.tick(0.25)
  const before = [
    g.silence,
    g.magnet,
    g.floor.fun.ring,
    g.floor.fun.screen,
    g.floor.fun.closed,
    g.floor.fun.bubbles,
  ]
  assert.deepEqual(before, [
    9.75,
    9.75,
    g.items.alarm.seconds - 0.25,
    g.items.tv.seconds - 0.25,
    g.items.door.seconds - 0.25,
    g.items.soap.lifetime - 0.25,
  ])
  assert(session.checkpoint(g))
  const raw = store.read('panique-run-v1')
  try {
    for (const language of languages) {
      setLanguage(language)
      const copy = new Session(store).saved
      const { ring, screen, closed, bubbles } = copy.floor.fun
      assert.deepEqual(
        [copy.silence, copy.magnet, ring, screen, closed, bubbles],
        before,
      )
      assert.equal(store.read('panique-run-v1'), raw)
      assert.deepEqual(copy.residents, g.residents)
      assert.equal(copy.items.soap.id, g.items.soap.id)
    }
  } finally {
    setLanguage('fr')
  }
})
