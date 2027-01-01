import { originalLayout } from '../shared/domain/layout.ts'
import { houseBadges } from '../shared/domain/achievements.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Action } from '../shared/domain/actions.ts'
import { isHidingTile } from '../shared/domain/grid.ts'
import {
  Game,
  W,
  cell,
  distance,
  paths,
  pos,
  start,
} from '../shared/domain/game.ts'
import { Duo, still } from '../shared/domain/duo.ts'
import { defaults } from '../shared/domain/rules.ts'
import { kinds, standard, timing } from '../shared/domain/neighbors.ts'
import { behavior } from '../shared/domain/neighborhood.ts'
import { encode, decode } from '../frontend/application/snapshot.ts'

function house(kind, dog = false, mode = 1, seed = 49) {
  const neighbors = structuredClone(standard)
  neighbors.weights[mode] = kinds.map(
    (k) => +(k === kind || (k === 'dog' && dog)) * 100,
  )
  // Use an awake tracker for the original pursuit tests. Villa sleep has its own scenarios.
  const g = new Game({
    difficulty: mode,
    seed,
    round: 1,
    bank: 0,
    rules: { ...defaults, neighbors },
    previous: [],
    theme: dog ? 4 : 0,
    generator: 3,
    limits: originalLayout,
  })
  assert.equal(g.owners[0].kind, kind)
  assert.equal(!!g.neighborhood.dog, dog)
  return g
}

// An empty corridor removes unrelated bonuses and furniture from motion measurements.
function corridor(kind, dog = false) {
  const g = house(kind, dog)
  const o = g.owners[0]
  g.floor.tiles.fill(0, start - 8, start + 8)
  g.floor.items.clear()
  g.floor.webs.clear()
  o.enemy = pos(start - 3)
  o.target = start - 7
  o.angle = Math.PI
  return g
}

function play(g, seconds, x = 0) {
  for (let i = 0; i < Math.round(seconds * 60); i++) g.tick(1 / 60, x)
}

test('dormeur, alternance, passage discret, réveil progressif et capture après le délai', () => {
  const g = corridor('sleeper'),
    o = g.owners[0],
    s = o.special
  g.tick(behavior.awake)
  assert.equal(s.phase, 'sleep')
  o.enemy = pos(start - 1)
  o.angle = 0
  play(g, 0.6, -0.34)
  assert.equal(s.phase, 'sleep')
  assert.equal(g.result, '')
  assert.equal(o.notice, 0)
  assert.deepEqual(g.neighborhood.awards, ['tiptoe'])
  play(g, 0.3, 1)
  assert.equal(s.phase, 'wake')
  o.enemy = { ...g.p }
  play(g, 0.4)
  assert.equal(g.result, '')
  play(g, 0.5)
  assert.equal(g.result, 'result.caught')
  const h = corridor('sleeper')
  h.tick(behavior.awake)
  h.tick(timing(h.rules).sleep)
  assert.equal(h.owners[0].special.phase, 'wake')
  h.tick(behavior.wake)
  assert.equal(h.owners[0].special.phase, 'idle')
})

test('le dormeur ignore le bruit des autres étages, la plume protège et le réveil sonne à terme', () => {
  const g = corridor('sleeper'),
    o = g.owners[0]
  g.tick(behavior.awake)
  g.silence = 4
  play(g, 0.35, -1)
  assert.equal(o.special.phase, 'sleep')
  g.z = 1
  g.floor.fun.ring = 0.01
  g.tick(0.1)
  assert.equal(o.special.phase, 'sleep')
  g.z = 0
  g.floor.fun.ring = 0.5
  g.tick(0.3)
  assert.equal(o.special.phase, 'sleep')
  g.tick(0.3)
  assert.equal(o.special.phase, 'wake')
  assert.equal(o.target, g.floor.fun.alarm)
})

test('détective, reprise de la piste après perte de vue, disparition et retour à la patrouille', () => {
  const g = corridor('detective'),
    o = g.owners[0]
  o.angle = 0
  play(g, 0.6)
  assert.ok(o.hunt > 0)
  play(g, 0.2, 1)
  assert.ok(g.neighborhood.tracks.length)
  g.floor.tiles[start + 1] = 1
  g.p = pos(start + 2)
  g.tick(0.01)
  assert.equal(o.special.phase, 'track')
  assert.notEqual(o.target, start + 2)
  g.ghost = 8
  play(g, timing(g.rules).tracks + 0.5)
  assert.deepEqual(g.neighborhood.tracks, [])
  assert.equal(o.special.phase, 'idle')
  assert.ok(o.hunt <= 0)
  assert.deepEqual(g.neighborhood.awards, ['noTracks'])
})

test('traces bornées, empreintes discrètes plus courtes, odeurs distinctes, mur et étage respectés', () => {
  const g = corridor('detective', true),
    o = g.owners[0]
  g.floor.tiles[start - 2] = 1
  play(g, 0.4, 0.34)
  const h = g.neighborhood
  assert.ok(h.tracks[0].life < timing(g.rules).tracks)
  assert.equal(h.scents[0].life, timing(g.rules).scent)
  assert.notEqual(o.special.phase, 'track')
  o.ez = o.goalZ = 1
  g.tick(0.01)
  assert.notEqual(o.special.phase, 'track')
  for (let i = 0; i < 30; i++) g.advancePlayer(0.25, i % 2 ? 1 : -1, 0)
  assert.equal(h.tracks.length, behavior.trailLimit)
  assert.equal(h.scents.length, behavior.trailLimit)
  assert.equal(h.tracks.at(-1).life, timing(g.rules).tracks)
  g.advancePatrols(timing(g.rules).scent + 1)
  assert.deepEqual(h.scents, [])
  assert.deepEqual(h.tracks, [])
})

test('sportif, annonce, sprint, récupération, vitesses mesurées et fuite', () => {
  const g = corridor('athlete'),
    o = g.owners[0]
  o.hunt = 10
  o.target = start + 6
  o.enemy = pos(start - 6)
  g.ghost = 10
  const t = timing(g.rules)
  function sample() {
    const p = { ...o.enemy }
    g.tick(0.01)
    return distance(o.enemy, p)
  }
  const normal = sample()
  assert.equal(o.special.phase, 'ready')
  assert.equal(o.special.left, behavior.ready)
  g.tick(behavior.ready)
  assert.equal(o.special.phase, 'sprint')
  assert.equal(o.special.left, t.sprint)
  g.tick(0.01)
  const fast = sample()
  g.tick(t.sprint)
  assert.equal(o.special.phase, 'recover')
  assert.equal(o.special.left, t.recovery)
  const slow = sample()
  assert.ok(fast > normal && normal > slow)
  o.hunt = 0.01
  g.tick(0.05)
  assert.deepEqual(g.neighborhood.awards, ['outRun'])
})

function hiding(kind) {
  const g = corridor(kind)
  g.floor.tiles[start + 1] = 6
  g.action()
  assert.ok(g.hidden)
  g.owners[0].enemy = { ...g.p }
  g.tick(0.05)
  return g
}

test('mamie, inspection annoncée, fuite, ouverture complète, autres voisins inchangés', () => {
  const g = hiding('grandma')
  assert.equal(g.owners[0].special.phase, 'inspect')
  assert.equal(g.owners[0].special.focus, start + 1)
  play(g, timing(g.rules).inspection - 0.4)
  assert.ok(g.hidden)
  g.action()
  play(g, 0.5, -1)
  assert.equal(g.result, '')
  assert.deepEqual(g.neighborhood.awards, ['unseen'])
  const h = hiding('grandma')
  play(h, timing(h.rules).inspection + 0.1)
  assert.ok(!h.hidden)
  assert.equal(h.result, 'result.caught')
  assert.deepEqual(h.neighborhood.awards, [])
  const k = hiding('classic')
  play(k, 4)
  assert.ok(k.hidden)
  assert.equal(k.result, '')
})

test('la mamie patrouille plus lentement que le voisin classique', () => {
  const travel = (kind) => {
    const g = corridor(kind),
      o = g.owners[0]
    const before = { ...o.enemy }
    g.tick(0.1)
    return distance(o.enemy, before)
  }
  assert.ok(travel('grandma') < travel('classic'))
})

test('bricoleur, interruption par la poursuite, reprise et récompense unique pendant le désamorçage', () => {
  const g = corridor('handyman'),
    o = g.owners[0]
  g.floor.peels.add(start - 4)
  g.tick(0.05)
  assert.equal(o.special.phase, 'repair')
  g.tick(0.4)
  g.ghost = 8
  o.hunt = 1
  g.tick(0.05)
  assert.equal(o.special.phase, 'idle')
  assert.ok(g.floor.peels.size)
  o.hunt = 0
  g.tick(0.05)
  assert.equal(o.special.left, timing(g.rules).repair)
  for (let i = 0; i < 2; i++) {
    g.floor.items.set(start, 'coin')
    g.tick(0.05)
  }
  assert.deepEqual(
    g.neighborhood.awards,
    houseBadges
      .filter((b) => b.signal === 'worksite' && b.threshold === 1)
      .map((b) => b.id),
  )
  play(g, timing(g.rules).repair)
  assert.equal(g.floor.peels.size, 0)
  assert.equal(o.special.phase, 'idle')
  assert.equal(g.feats.traps, 0)
})

test('bricoleur, savon, peluche, télévision, réveil et porte, sans toucher à la lumière', () => {
  for (const job of ['puddle', 'decoy', 'screen', 'ring', 'closed']) {
    const g = corridor('handyman'),
      o = g.owners[0],
      a = g.floor.fun
    g.night = true
    if (job === 'puddle') Object.assign(a, { puddle: start - 4, bubbles: 8 })
    if (job === 'decoy') a.decoy = start - 4
    if (job === 'screen') {
      a.screen = 6
      g.floor.tvSpots = [start - 4]
    }
    if (job === 'ring') Object.assign(a, { alarm: start - 4, ring: 3 })
    if (job === 'closed')
      Object.assign(a, { door: start - 4, mate: start - 5, closed: 2.5 })
    g.tick(0.05)
    assert.equal(o.special.job, job)
    play(g, timing(g.rules).repair + 0.1)
    assert.equal(a[job], ['puddle', 'decoy'].includes(job) ? -1 : 0)
    assert.equal(a.bubbles, 0)
    assert.equal(o.special.phase, 'idle')
    assert.equal(g.night, true)
    assert.equal(g.feats.traps, 0)
  }
})

test('chien mobile, suit les odeurs, perd la piste, aboie à portée et alerte sans capturer', () => {
  const g = corridor('classic', true),
    h = g.neighborhood,
    o = g.owners[0],
    d = h.dog
  const sounds = []
  g.sound = (name) => sounds.push(name)
  d.p = pos(start - 4)
  d.target = start - 5
  const before = { ...d.p }
  play(g, 0.2, 1)
  assert.ok(distance(before, d.p) > 0)
  assert.equal(d.phase, 'sniff')
  g.ghost = 10
  play(g, timing(g.rules).scent + 0.1)
  assert.equal(d.phase, 'patrol')
  assert.deepEqual(h.scents, [])
  g.ghost = 0
  d.p = { ...g.p }
  o.enemy = pos(start - 5)
  o.angle = Math.PI
  g.tick(0.05)
  assert.equal(d.phase, 'bark')
  assert.equal(g.caught, false)
  assert.ok(o.heard > 0)
  assert.equal(o.target, cell(d.p.x, d.p.y))
  play(g, 0.3)
  assert.deepEqual(sounds, ['bark'])
})

test('friandise accessible et unique, action de proximité, pause de la piste puis reprise', () => {
  for (let seed = 0; seed < 30; seed++) {
    const g = house('classic', true, 1, seed),
      f = g.floor,
      n = g.neighborhood.treat
    assert.ok(paths(f.tiles, start)[n] >= 0)
    assert.ok(!f.items.has(n) && !f.webs.has(n) && !f.vents.includes(n))
    assert.ok(
      ![
        start,
        f.up,
        f.down,
        f.key,
        f.banana,
        f.chest,
        f.fun.alarm,
        f.fun.box,
        f.fun.soap,
        f.fun.toy,
        f.fun.tv,
      ].includes(n),
    )
  }
  const g = corridor('classic', true),
    h = g.neighborhood,
    d = h.dog
  g.p = pos(h.treat)
  g.tick(0.05)
  assert.ok(g.kit.treat)
  assert.equal(h.treat, -1)
  g.p = pos(start)
  d.p = { ...g.p }
  assert.equal(g.interaction(), Action.feedDog)
  g.action()
  assert.ok(!g.kit.treat)
  assert.deepEqual(h.awards, ['goodDog'])
  g.owners[0].slip = 10
  play(g, behavior.eat - 0.1)
  assert.equal(d.phase, 'eat')
  play(g, 0.2)
  assert.equal(d.phase, 'bark')
})

test('chien sur trois niveaux, se déplace par les escaliers sans traverser les murs', () => {
  const g = house('classic', true, 2),
    dog = g.neighborhood.dog
  g.ghost = 120
  for (const z of [1, 2, 1, 0]) {
    g.p = pos(z > g.z ? g.floor.up : g.floor.down)
    g.action()
    assert.equal(g.z, z)
    for (let i = 0; i < 1800 && dog.z !== z; i++) {
      g.tick(1 / 60)
      assert.equal(g.floors[dog.z].tiles[cell(dog.p.x, dog.p.y)], 0)
    }
    assert.equal(dog.z, z)
  }
})

test('duo, indices des deux joueurs et chien partagés, une seule horloge, friandise non dupliquée', () => {
  const g = corridor('detective', true),
    duo = new Duo(1, g.rules, g)
  const [a, b] = duo.players,
    h = a.neighborhood
  assert.equal(h, b.neighborhood)
  a.p = b.p = pos(h.treat)
  duo.tick(0.05, [still(), still()])
  assert.ok(a.kit.treat && !b.kit.treat)
  a.p = pos(start)
  b.p = pos(start + 2)
  h.dog.p = pos(start)
  duo.tick(0.05, [{ ...still(), action: true }, still()])
  assert.equal(h.dog.left, behavior.eat - 0.05)
  duo.tick(0.15, [
    { ...still(), x: -1 },
    { ...still(), x: 1 },
  ])
  assert.equal(h.tracks.length, 2)
  assert.equal(h.scents.length, 2)
  assert.equal(h.tracks[0].left, timing(g.rules).tracks - 0.15)
  assert.deepEqual(
    duo.frame(1).self.neighborhood,
    duo.frame(0).self.neighborhood,
  )
  assert.deepEqual(h.awards, ['goodDog'])
})

test('pause et reprise en milieu de phase pour chaque profil, chien et traces compris', () => {
  for (const kind of kinds.filter((k) => k !== 'dog')) {
    const g = house(kind, true),
      o = g.owners[0]
    g.ghost = 8
    if (kind === 'sleeper') g.tick(behavior.awake)
    if (kind === 'athlete') {
      o.hunt = 3
      g.tick(0.1)
      g.tick(behavior.ready)
    }
    if (kind === 'handyman') {
      const n = cell(o.enemy.x, o.enemy.y)
      g.floor.peels.add(
        [1, -1, W, -W].map((d) => n + d).find((k) => !g.floor.tiles[k]),
      )
    }
    if (kind === 'grandma') {
      const spot = g.floor.tiles.findIndex((n) => isHidingTile(n))
      o.enemy = pos(
        [1, -1, W, -W].map((d) => spot + d).find((n) => !g.floor.tiles[n]),
      )
    }
    g.ghost = 0
    g.tick(0.15, 0, -1)
    const resumed = decode(encode(g))
    assert.deepEqual(resumed.neighborhood, g.neighborhood)
    assert.deepEqual(resumed.owners[0].special, o.special)
    play(g, 0.25)
    play(resumed, 0.25)
    assert.deepEqual(resumed.neighborhood, g.neighborhood)
    assert.deepEqual(resumed.owners[0].special, o.special)
    assert.deepEqual(resumed.owners[0].enemy, o.enemy)
  }
})

test('un détective sans indice suit le même trajet quel que soit l’étage du joueur', () => {
  const a = house('detective'),
    b = house('detective')
  a.ghost = b.ghost = 50
  b.z = 1
  for (let i = 0; i < 1000; i++) {
    a.tick(1 / 60)
    b.tick(1 / 60)
    assert.deepEqual(a.owners[0].enemy, b.owners[0].enemy)
    assert.equal(a.owners[0].goalZ, b.owners[0].goalZ)
  }
  const g = house('detective'),
    o = g.owners[0]
  g.p = pos(g.floor.up)
  o.enemy = { ...g.p }
  o.hunt = 1
  g.action()
  assert.equal(o.goalZ, 1)
  g.tick(0.01)
  assert.equal(o.ez, 1)
})

test('une piste sans poursuite, une simple annonce ou une capture ne valident pas la fuite', () => {
  const g = corridor('detective')
  g.owners[0].enemy = pos(start - 2)
  play(g, 0.4, 0.34)
  assert.equal(g.owners[0].special.phase, 'track')
  g.ghost = 10
  play(g, 5)
  assert.deepEqual(g.neighborhood.awards, [])
  const h = corridor('athlete'),
    o = h.owners[0]
  h.ghost = 5
  o.hunt = 0.3
  play(h, 0.5)
  assert.deepEqual(h.neighborhood.awards, [])
  o.hunt = 3
  o.target = start + 6
  play(h, 1)
  assert.equal(o.special.phase, 'sprint')
  o.hunt = 0.01
  h.ghost = 0
  o.enemy = { ...h.p }
  h.tick(0.02)
  assert.equal(h.result, 'result.caught')
  assert.deepEqual(h.neighborhood.awards, [])
})

test('le chien peut réveiller un dormeur et le guider vers l’escalier', () => {
  const g = house('sleeper', true)
  const o = g.owners[0],
    d = g.neighborhood.dog
  g.tick(behavior.awake)
  assert.equal(o.special.phase, 'sleep')
  g.z = d.z = 1
  d.p = { ...g.p }
  d.waypoint = -1
  g.tick(0.05)
  assert.equal(d.phase, 'bark')
  assert.equal(o.special.phase, 'wake')
  assert.equal(o.goalZ, 1)
  assert.equal(o.target, start)
  g.tick(behavior.wake)
  assert.equal(o.destination, g.floors[0].up)
})

test('duo séparé, la mamie ouvre la cachette du partenaire avec un seul décompte', () => {
  const g = corridor('grandma'),
    d = new Duo(1, g.rules, g)
  const [a, b] = d.players
  a.z = 1
  b.p = pos(start)
  b.floor.tiles[start + 1] = 6
  b.action()
  assert.ok(b.hidden)
  b.owners[0].enemy = { ...b.p }
  d.tick(0.05, [still(), still()])
  assert.equal(b.owners[0].special.phase, 'inspect')
  const t = timing(g.rules).inspection
  d.tick(t / 2, [still(), still()])
  assert.equal(b.owners[0].special.left, t / 2)
  d.tick(t / 2, [still(), still()])
  assert.deepEqual(d.captured, [false, true])
})

test('le bricoleur doit voir le piège pour s’en approcher et peut être interrompu par le joueur', () => {
  const g = corridor('handyman'),
    o = g.owners[0]
  g.floor.peels.add(start - 6)
  g.floor.tiles[start - 5] = 1
  g.tick(0.01)
  assert.notEqual(o.target, start - 6)
  g.floor.tiles[start - 5] = 0
  o.angle = Math.PI
  o.waypoint = -1
  g.tick(0.01)
  assert.equal(o.target, start - 6)
  play(g, 1)
  assert.equal(o.special.phase, 'repair')
  g.p = pos(start - 7)
  play(g, 0.1)
  assert.ok(o.notice > 0)
  assert.equal(o.special.phase, 'idle')
  assert.ok(g.floor.peels.has(start - 6))
})
