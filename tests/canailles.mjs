import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Action } from '../shared/domain/actions.ts'
import { Game, start, pos, paths } from '../shared/domain/game.ts'
import { Duo } from '../shared/domain/duo.ts'
import { defaults } from '../shared/domain/rules.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'
import { goals, daily } from '../shared/domain/mischief.ts'

function use(g, key) {
  g.p = pos(g.floor.fun[key])
  assert.ok(g.interaction(), key)
  g.action()
}
test('ancien Défi 10, plan et cumul conservés, puis deux voisins', () => {
  const raw = readFileSync(
    new URL('./fixtures/house10-v15.json', import.meta.url),
    'utf8',
  )
  const g = decode(raw)
  assert.equal(g.bank, 380)
  assert.equal(g.secret, true)
  assert.deepEqual([...g.floor.items], JSON.parse(raw).game.floors[0].items)
  use(g, 'gold')
  assert.equal(g.score, 0)
  assert.equal(g.bonusCoins, 10)
  g.action()
  const restored = decode(encode(g))
  assert.equal(restored.floor.fun.gold, -1)
  assert.equal(restored.bonusCoins, 10)
  g.result = 'result.victory'
  const next = g.nextHouse()
  assert.equal(next.round, 11)
  assert.equal(next.secret, false)
  assert.equal(next.owners.length, 2)
})
test('objets accessibles, distincts et reproductibles sur 100 maisons', () => {
  for (let i = 1; i <= 100; i++) {
    const g = new Game({ difficulty: 3, seed: i * 712, round: i })
    assert.equal(g.secret, i % 5 === 0)
    for (const f of g.floors) {
      g.z = g.floors.indexOf(f)
      const route = paths(f.tiles, start)
      const used = new Set([
        ...f.items.keys(),
        ...f.vents,
        ...f.webs,
        f.up,
        f.down,
        f.key,
        f.chest,
        f.banana,
        start,
      ])
      for (const key of [
        'tv',
        'alarm',
        'toy',
        'soap',
        'box',
        'door',
        'mate',
        'gold',
      ]) {
        const n = f.fun[key]
        if (key === 'gold' && !g.secret) {
          assert.equal(n, -1)
          continue
        }
        assert.ok(route[n] >= 0 && !used.has(n), key)
        used.add(n)
        g.p = pos(n)
        const actions = {
          tv: Action.turnOnTv,
          alarm: Action.setAlarm,
          toy: Action.takeToy,
          soap: Action.takeSoap,
          box: Action.wearBox,
          door: Action.closeDoor,
          mate: Action.closeDoor,
          gold: Action.takeTreasure,
        }
        assert.equal(g.interaction(), actions[key])
      }
    }
    assert.deepEqual(decode(encode(g)).floors, g.floors)
  }
})
test('télévision, réveil différé, pause, reprise et priorité de la poursuite', () => {
  let g = new Game({ difficulty: 0, seed: 113 })
  g.ghost = 10
  use(g, 'tv')
  assert.equal(g.owners[0].target, g.floor.tvSpots[0] ?? g.floor.fun.tv)
  use(g, 'alarm')
  g.tick(1)
  g = decode(encode(g))
  assert.equal(g.floor.fun.ring, 2)
  g.tick(2)
  assert.equal(g.owners[0].target, g.floor.fun.alarm)
  assert.equal(g.floor.fun.ring, 0)
  g.owners[0].hunt = 2
  g.floor.fun.screen = 0
  use(g, 'tv')
  assert.equal(g.owners[0].target, g.floor.fun.alarm)
})
test('carton discret, arrêt immédiat et sortie', () => {
  const g = new Game({ difficulty: 0, seed: 56 })
  use(g, 'box')
  assert.ok(g.kit.box)
  g.p = pos(start)
  g.floor.tiles[start + 1] = 0
  g.tick(0.1, 1, 0)
  assert.ok(g.quiet && g.p.x < 13.75)
  const x = g.p.x
  g.tick(0.1)
  assert.equal(g.p.x, x)
  assert.equal(g.interaction(), Action.leaveBox)
  g.action()
  assert.ok(!g.kit.box)
})
test('savon en chaîne, une fois par voisin, puis expiration', () => {
  const g = new Game({ difficulty: 3, seed: 77, round: 11 })
  use(g, 'soap')
  g.p = pos(start)
  assert.equal(g.interaction(), Action.spreadSoap)
  g.action()
  for (const o of g.owners) o.enemy = pos(start)
  g.tick(0.02)
  assert.equal(g.feats.traps, 2)
  assert.ok(g.owners.every((o) => o.slip > 0))
  g.ghost = 20
  g.tick(3)
  assert.equal(g.feats.traps, 2)
  g.tick(6)
  assert.equal(g.floor.fun.puddle, -1)
})
test('reprise 1.6.0 sans interrupteur, sans déplacer les autres objets', () => {
  const data = JSON.parse(encode(new Game({ difficulty: 0, seed: 12 })))
  delete data.game.animal
  const f = data.game.floors[0].fun
  Object.assign(f, { light: 167, dark: 7, box: 104, toy: 230, soap: 86 })
  const g = decode(JSON.stringify(data))
  assert.equal(g.animal, 0)
  assert.equal('light' in g.floor.fun, false)
  assert.equal('dark' in g.floor.fun, false)
  g.p = pos(167)
  assert.equal(g.interaction(), Action.closeDoor)
  assert.deepEqual(decode(encode(g)).floor.fun, g.floor.fun)
})
test('porte temporaire', () => {
  const g = new Game({ difficulty: 0, seed: 12 }),
    o = g.owners[0]
  g.ghost = 20
  use(g, 'door')
  o.enemy = pos(g.floor.fun.mate)
  const p = { ...o.enemy }
  g.tick(0.1)
  assert.deepEqual(o.enemy, p)
  g.tick(10)
  assert.equal(g.floor.fun.closed, 0)
})
test('peluche masquée par un mur, puis repérée', () => {
  const g = new Game({ difficulty: 0, seed: 53 }),
    o = g.owners[0]
  use(g, 'toy')
  g.p = pos(start)
  assert.equal(g.interaction(), Action.dropToy)
  g.action()
  g.ghost = 10
  o.enemy = pos(start - 3)
  o.angle = 0
  g.floor.tiles[start - 2] = 1
  g.tick(0.01)
  assert.equal(g.floor.fun.decoy, start)
  g.floor.tiles.fill(0, start - 3, start + 1)
  o.angle = 0
  g.tick(0.01)
  assert.equal(o.target, start)
  assert.equal(g.floor.fun.decoy, -1)
})
test('fuite unique, capture exclue, missions et défis cumulables', () => {
  const g = new Game({ difficulty: 0, seed: 456 })
  g.owners[0].hunt = 0.05
  g.tick(0.1)
  g.tick(0.1)
  assert.equal(g.feats.escapes, 1)
  g.feats.hides = 2
  g.feats.mission = daily(0)
  g.score = 10
  assert.ok(goals(g.feats, g.score).length >= 3)
  assert.notEqual(daily(0), daily(86400000))
  assert.deepEqual(decode(encode(g)).feats, g.feats)
  g.owners[0].hunt = 0.01
  g.owners[0].enemy = { ...g.p }
  g.tick(0.02)
  assert.equal(g.feats.escapes, 1)
})
test('duo, un seul compte à rebours et des exploits communs', () => {
  const d = new Duo(0, defaults),
    [a, b] = d.players
  use(b, 'alarm')
  d.tick(0.125, [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ])
  assert.equal(a.floor.fun.ring, 2.875)
  assert.equal(d.frame(0).floor.fun.ring, d.frame(1).floor.fun.ring)
  assert.equal(d.frame(0).self.feats.tricks, 1)
})
test('le vrai téléviseur et sa télécommande attirent vers le salon', () => {
  const g = new Game({ difficulty: 0, seed: 113 })
  const f = g.floor
  const screen = f.tiles.indexOf(14)
  assert.ok(screen >= 0)
  use(g, 'tv')
  const target = g.owners[0].target
  assert.ok(
    [
      screen - 27,
      screen + 27,
      screen - 26,
      screen + 28,
      screen - 1,
      screen + 2,
    ].includes(target),
  )
  assert.equal(f.tiles[target], 0)
  f.fun.screen = 0
  g.p = pos(target)
  assert.equal(g.interaction(), Action.turnOnTv)
})
test('on peut fermer juste après le passage', () => {
  const g = new Game({ difficulty: 0, seed: 34 })
  const f = g.floor
  g.p = pos(
    [1, -1, 27, -27]
      .map((d) => f.fun.door + d)
      .find((n) => f.rooms[n] && !f.tiles[n]),
  )
  assert.equal(g.interaction(), Action.closeDoor)
})
test('les effets d’une ancienne maison ne se déclenchent pas sur une donnée invalide', () => {
  const data = JSON.parse(encode(new Game({ difficulty: 0, seed: 75 })))
  data.game.floors[0].fun.gold = start
  assert.throws(() => decode(JSON.stringify(data)))
})
test('la langue du bouton ne modifie ni la bêtise ni la sauvegarde', async () => {
  const { languages, setLanguage, t } =
    await import('../frontend/adapters/browser/i18n.ts')
  const g = new Game({ difficulty: 0, seed: 113 })
  g.feats.mission = 2
  g.p = pos(g.floor.fun.tv)
  const before = encode(g)
  g.action()
  const after = encode(g)
  for (const language of languages) {
    setLanguage(language)
    const restored = decode(before)
    assert.equal(restored.interaction(), Action.turnOnTv)
    assert.notEqual(t(restored.interaction()), Action.turnOnTv)
    restored.action()
    assert.equal(encode(restored), after)
  }
  setLanguage('fr')
})
test('les quatre missions et les défis sont traduits dans les six langues', async () => {
  const { languages, setLanguage, t } =
    await import('../frontend/adapters/browser/i18n.ts')
  const { missions } = await import('../shared/domain/mischief.ts')
  const { awards, Profile } = await import('../shared/domain/profile.ts')
  const p = new Profile(JSON.stringify({ unlocked: ['coin', 'challenge'] }))
  const title = p.reward('joker', 0)
  assert.equal(title, 'award.joker')
  setLanguage('fr')
  assert.equal(t(title), 'Farceur')
  assert.equal(p.reward('joker', 0), '')
  assert.deepEqual(new Profile(JSON.stringify(p)).unlocked, [
    'coin',
    'challenge',
    'joker',
  ])
  for (const [i, language] of languages.entries()) {
    if (!i) continue
    setLanguage(language)
    for (const key of [
      ...missions,
      ...awards.slice(8).flatMap((a) => a.slice(1)),
      'mission.today',
      'challenge.success',
      'stats.escapes',
      'stats.traps',
      'stats.hides',
    ])
      assert.notEqual(t(key), key)
  }
  setLanguage('fr')
})
test('un carton ne rend pas invulnérable et les menaces simultanées ne doublent pas les fuites', () => {
  const g = new Game({ difficulty: 3, seed: 30, round: 11 })
  use(g, 'box')
  g.p = pos(start)
  g.floor.tiles.fill(0, start - 4, start + 1)
  const [a, b] = g.owners
  a.enemy = pos(start - 3)
  a.angle = 0
  g.tick(0.01)
  assert.equal(a.notice, 0)
  a.enemy = pos(start - 1)
  a.angle = 0
  g.tick(0.01)
  assert.ok(a.notice > 0)
  g.ghost = 2
  a.hunt = b.hunt = 0.05
  g.tick(0.1)
  assert.equal(g.feats.escapes, 1)
  g.ghost = 0
  a.enemy = pos(start)
  g.tick(0.01)
  assert.equal(g.result, 'result.caught')
})

test('peel before puddle, re-entry and a new victim mask after reload', () => {
  let game = new Game({ difficulty: 3, seed: 77, round: 11 })
  for (const o of game.owners) o.kind = 'classic'
  use(game, 'soap')
  game.p = pos(start)
  game.action()
  game.floor.peels.add(start)
  game.ghost = 30
  const rewards = []
  game.onReward = (id) => rewards.push(id)
  for (const o of game.owners) o.enemy = pos(start)
  game.tick(0.01)
  assert.equal(game.floor.peels.size, 0)
  assert.equal(game.floor.fun.victims, 2)
  assert.equal(game.feats.traps, 2)
  assert(rewards.includes('slip') && !rewards.includes('worksite'))
  game = decode(encode(game))
  game.tick(2.6)
  assert.equal(game.floor.fun.victims, 3)
  assert.equal(game.feats.traps, 3)
  for (const owner of game.owners) owner.enemy = pos(start)
  game.tick(2.6)
  assert.equal(game.feats.traps, 3)
  game.tick(3)
  assert.equal(game.floor.fun.puddle, -1)
  game.kit.soap = true
  game.action()
  assert.equal(game.floor.fun.victims, 0)
  for (const owner of game.owners) owner.enemy = pos(start)
  game.tick(0.01)
  assert.equal(game.feats.traps, 5)
  assert(goals({ ...game.feats, mission: 3 }, 0).includes('daily'))
})
