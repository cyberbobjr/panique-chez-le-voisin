import { kinds } from '../domain/neighbors.ts'
import {
  addDog,
  behavior,
  newNeighborhood,
  newSpecial,
} from '../domain/behavior.ts'
import { missions } from '../domain/mischief.ts'
import { validRules } from '../domain/rules.ts'
import { animals, costumes } from '../domain/profile.ts'
import { Game, W, H, cell } from '../domain/game.ts'
// The seed rebuilds immutable rooms and tiles. Patrol routes are recalculated on the next tick.
export function encode(game: Game) {
  return JSON.stringify({ schema: 4, game }, (name, value) => {
    if (['route', 'tiles', 'rooms', 'tvSpots'].includes(name)) return undefined
    if (value instanceof Map || value instanceof Set) return [...value]
    return value
  })
}
function check(valid: unknown): asserts valid {
  if (!valid) throw Error('Invalid save')
}
function scalars(target: object, source: Record<string, unknown>) {
  for (const [k, v] of Object.entries(target)) {
    if (!['number', 'string', 'boolean'].includes(typeof v)) continue
    const saved = source[k]
    check(
      typeof v === typeof saved &&
        (typeof v !== 'number' || Number.isFinite(saved)),
    )
    Reflect.set(target, k, saved)
  }
}
export function decode(raw: string) {
  const { schema, game: s } = JSON.parse(raw)
  check(
    (schema === 1 || ([2, 3, 4].includes(schema) && validRules(s.rules))) &&
      [0, 1, 2].includes(s.difficulty) &&
      Number.isSafeInteger(s.round) &&
      s.round >= 0 &&
      Number.isSafeInteger(s.seed),
  )
  const g = new Game(
    s.round ? 3 : s.difficulty,
    s.seed,
    s.round,
    s.bank,
    schema >= 2 ? s.rules : undefined,
  )
  check(
    g.difficulty === s.difficulty &&
      g.owners.length === s.owners.length &&
      g.floors.length === s.floors.length,
  )
  // Saves up to 1.6.0 only had a raccoon. Obsolete prop fields are ignored by scalars.
  if (s.animal === undefined) s.animal = 0
  if (schema < 4) {
    // Older houses have no album entry yet. The elapsed time bypasses
    // the briefing for a game already running at the time of the upgrade.
    s.started = false
    s.wonRecorded = false
    g.neighborhood = newNeighborhood()
    for (const owner of s.owners) owner.kind = 'classic'
  } else restoreNeighborhood(g, s.neighborhood)
  scalars(g, s)
  check(
    !g.result &&
      g.time > 0 &&
      g.floor &&
      [0, 1, 2, 3].includes(g.theme) &&
      Number.isInteger(g.animal) &&
      !!animals[g.animal] &&
      Number.isInteger(g.costume) &&
      !!costumes[g.costume],
  )
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n < W * H
  if (schema >= 3) {
    if (schema < 4) s.kit.treat = false
    scalars(g.kit, s.kit)
    scalars(g.feats, s.feats)
    check(
      Object.values(g.feats).every((v) => Number.isSafeInteger(v) && v >= 0),
    )
    check(g.feats.mission < missions.length)
  }
  scalars(g.p, s.p)
  check(
    g.floor.tiles[cell(g.p.x, g.p.y)] === 0 &&
      (!g.hidden || valid(g.hidingSpot)),
  )
  g.floors.forEach((f, i) => {
    const data = s.floors[i]
    if (schema >= 3) {
      const fun = f.fun
      for (const key of ['tv', 'alarm', 'box', 'door', 'mate'] as const)
        check(data.fun[key] === fun[key])
      for (const key of ['soap', 'toy', 'gold'] as const)
        check(data.fun[key] === -1 || data.fun[key] === fun[key])
      scalars(fun, data.fun)
      for (const n of [fun.puddle, fun.decoy])
        check(n === -1 || (valid(n) && !f.tiles[n]))
      for (const t of [fun.ring, fun.screen, fun.closed, fun.bubbles])
        check(t >= 0 && t <= 8)
      check(
        Number.isInteger(fun.victims) && fun.victims >= 0 && fun.victims <= 255,
      )
    }
    check(
      data.items.every(
        ([n, item]: [number, string]) => f.items.get(n) === item && valid(n),
      ),
    )
    check(
      data.webs.every((n: number) => f.webs.has(n)) && data.peels.every(valid),
    )
    f.items = new Map(data.items)
    f.webs = new Set(data.webs)
    f.peels = new Set(data.peels)
    check(typeof data.unlocked === 'boolean')
    f.unlocked = data.unlocked
    if (data.key === -1) f.key = -1
    if (data.banana === -1) f.banana = -1
  })
  g.owners.forEach((o, i) => {
    check(kinds.includes(s.owners[i].kind) && s.owners[i].kind !== 'dog')
    scalars(o, s.owners[i])
    o.special = newSpecial()
    if (schema >= 4) {
      scalars(o.special, s.owners[i].special)
      const { phase, job, focus } = o.special
      const phases: Record<string, string[]> = {
        classic: [],
        sleeper: ['sleep', 'wake'],
        detective: ['track'],
        athlete: ['ready', 'sprint', 'recover'],
        grandma: ['inspect'],
        handyman: ['repair'],
      }
      check(phase === 'idle' || phases[o.kind].includes(phase))
      check((phase === 'repair') === (job !== ''))
      check((phase === 'inspect' || phase === 'repair') === (focus !== -1))
      check(
        ['', 'peel', 'puddle', 'decoy', 'screen', 'ring', 'closed'].includes(
          job,
        ),
      )
      check(focus === -1 || valid(focus))
      check(
        o.special.left >= 0 &&
          o.special.left <= 15 &&
          o.special.cooldown >= 0 &&
          o.special.cooldown <= 5,
      )
      check(Number.isSafeInteger(o.special.trail) && o.special.trail >= 0)
    }
    scalars(o.enemy, s.owners[i].enemy)
    check(
      g.floors[o.ez].tiles[cell(o.enemy.x, o.enemy.y)] === 0 &&
        g.floors[o.goalZ] &&
        valid(o.target),
    )
    o.destination = -1
  })
  return g
}

function restoreNeighborhood(g: Game, data: Game['neighborhood']) {
  // The draw can be influenced by the previous house. Restore the actual
  // occupants, not a second draw from the seed alone.
  const h = (g.neighborhood = newNeighborhood())
  if (data.dog !== null) {
    check(data.dog && typeof data.dog === 'object')
    addDog(g)
  }
  check(data.treat === -1 || data.treat === h.treat)
  scalars(h, data)
  check(Number.isSafeInteger(h.serial) && h.serial >= 0)
  const open = (p: Game['p'], z: number) =>
    Number.isInteger(z) &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.y) &&
    p.x >= 0 &&
    p.y >= 0 &&
    p.x < W &&
    p.y < H &&
    g.floors[z]?.tiles[cell(p.x, p.y)] === 0
  if (data.dog && h.dog) {
    scalars(h.dog, data.dog)
    scalars(h.dog.p, data.dog.p)
    const { p, z, phase, target, waypoint } = h.dog
    check(
      h.dog.left >= 0 &&
        h.dog.left <= behavior.eat &&
        h.dog.cooldown >= 0 &&
        h.dog.cooldown <= behavior.barkCooldown,
    )
    check(open(p, z) && ['patrol', 'sniff', 'bark', 'eat'].includes(phase))
    check(
      g.floors[z].tiles[target] === 0 &&
        (waypoint === -1 || g.floors[z].tiles[waypoint] === 0),
    )
  }
  for (const key of ['tracks', 'scents'] as const) {
    const list = data[key]
    check(Array.isArray(list) && list.length <= behavior.trailLimit)
    for (const point of list) {
      check(
        open(point, point.z) &&
          Number.isFinite(point.life) &&
          Number.isFinite(point.left) &&
          point.left > 0 &&
          point.left <= point.life &&
          Number.isSafeInteger(point.id) &&
          point.id > 0 &&
          point.id <= h.serial,
      )
      h[key].push(point)
    }
  }
  const allowed = [
    'tiptoe',
    'noTracks',
    'outRun',
    'unseen',
    'worksite',
    'goodDog',
  ]
  check(
    Array.isArray(data.awards) &&
      data.awards.length <= allowed.length &&
      data.awards.every((id) => allowed.includes(id)),
  )
  h.awards = [...new Set(data.awards)]
}
