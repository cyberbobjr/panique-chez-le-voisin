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
import { eventKinds } from '../domain/events.ts'
import { settings } from '../domain/settings.ts'
import { eventLimit } from '../domain/supplies.ts'
// The seed rebuilds immutable rooms and tiles. Patrol routes are recalculated on the next tick.
export function encode(game: Game) {
  return JSON.stringify({ schema: 5, game }, (name, value) => {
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
    (schema === 1 || ([2, 3, 4, 5].includes(schema) && validRules(s.rules))) &&
      [0, 1, 2].includes(s.difficulty) &&
      Number.isSafeInteger(s.round) &&
      s.round >= 0 &&
      Number.isSafeInteger(s.seed),
  )
  if (schema < 5) {
    s.mode = s.round ? 3 : s.difficulty
    s.generator = 1
  }
  check(
    [1, 2, 3].includes(s.generator) &&
      [0, 1, 2, 3, 4].includes(s.mode) &&
      (s.mode === 3) === s.round > 0 &&
      Number.isInteger(s.theme) &&
      s.theme >= 0 &&
      s.theme < (s.generator === 1 ? 4 : 6) &&
      (s.mode !== 4 || s.generator >= 2),
  )
  const g = new Game(
    s.mode,
    s.seed,
    s.round,
    s.bank,
    schema >= 2 ? s.rules : undefined,
    [],
    s.theme,
    s.generator,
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
  } else
    restoreNeighborhood(
      g,
      s.neighborhood,
      schema === 5 &&
        s.calendar?.phase === 'active' &&
        s.calendar.kind === 'dog',
    )
  scalars(g, s)
  check(
    !g.result &&
      g.time > 0 &&
      g.floor &&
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
  if (schema === 5) restoreHouse(g, s)
  return g
}

function restoreNeighborhood(
  g: Game,
  data: Game['neighborhood'],
  temporary = false,
) {
  // The draw can be influenced by the previous house. Restore the actual
  // occupants, not a second draw from the seed alone.
  const h = (g.neighborhood = newNeighborhood())
  if (data.dog !== null) {
    check(data.dog && typeof data.dog === 'object')
    addDog(g)
  }
  check(
    data.treat === -1 ||
      data.treat === h.treat ||
      (temporary &&
        Number.isInteger(data.treat) &&
        g.floors[0].tiles[data.treat] === 0),
  )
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
    check(
      open(p, z) &&
        ['patrol', 'sniff', 'bark', 'eat', 'sleep', 'wake'].includes(phase),
    )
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
    'quietFloor',
    'sleepDog',
    'laser',
    'royal',
    'armor',
    'fish',
    'flour',
    'train',
    'jump',
    'pockets',
    'birthday',
  ]
  check(
    Array.isArray(data.awards) &&
      data.awards.length <= allowed.length &&
      data.awards.every((id) => allowed.includes(id)),
  )
  h.awards = [...new Set(data.awards)]
}

function restoreHouse(g: Game, s: Game) {
  const c = s.calendar,
    cfg = settings(g)
  if (g.generator === 1 || g.mode < 3 || !cfg.events.some(Boolean))
    check(
      c.phase === 'off' &&
        !c.serial &&
        !c.duration &&
        !c.lived &&
        !c.earned &&
        !c.collected,
    )
  check(!c.darkFinish)
  const open = (z: number, n: number) =>
    Number.isInteger(z) && Number.isInteger(n) && g.floors[z]?.tiles[n] === 0
  const count = (v: number, max: number) =>
    Number.isSafeInteger(v) && v >= 0 && v <= max
  scalars(g.calendar, { ...c })
  const active = c.phase === 'active'
  check(
    ['off', 'calm', 'warning', 'active'].includes(c.phase) &&
      eventKinds.includes(c.kind),
  )
  check(
    c.phase === 'off'
      ? c.left === 0
      : g.generator >= 2 &&
          (g.mode === 3 || g.mode === 4) &&
          c.left > 0 &&
          c.left <= 90,
  )
  if (active || c.phase === 'warning') {
    check(cfg.events[eventKinds.indexOf(c.kind)] && c.serial > 0)
    check(c.duration === (c.kind === 'rain' ? 15 : cfg.duration))
    check(c.left <= (active ? c.duration : cfg.warning))
    if (active && c.kind === 'dog') check(g.neighborhood.dog)
  }
  const limit = eventLimit(g.generator, g.theme, cfg.density)
  const capacity = limit * g.floors.length
  // A warning reserves a serial before any items spawn. An active event
  // can only have paid for the distinct items already taken.
  const completed = c.serial - Number(active || c.phase === 'warning')
  const paidLimit = completed * capacity + (active ? c.collected : 0)
  check(
    count(c.serial, 1000) &&
      count(c.collected, capacity) &&
      count(c.earned, paidLimit * cfg.reward) &&
      c.earned >= c.collected * cfg.reward &&
      c.earned % cfg.reward === 0,
  )
  check(Array.isArray(c.items) && c.items.length <= capacity)
  const perFloor = g.floors.map(() => 0)
  const used = new Set<number>()
  for (const item of c.items) {
    const { z, n, taken, pop } = item
    check(
      active &&
        ['rain', 'party'].includes(c.kind) &&
        open(z, n) &&
        typeof taken === 'boolean' &&
        Number.isFinite(pop) &&
        pop >= 0 &&
        pop <= 0.5,
    )
    const key = z * W * H + n
    check(!used.has(key) && ++perFloor[z] <= limit)
    used.add(key)
    g.calendar.items.push({ z, n, taken, pop })
  }
  if (active) check(c.collected === c.items.filter((i) => i.taken).length)
  scalars(g.motion, { ...s.motion })
  check(g.motion.jump >= 0 && g.motion.jump <= 0.6 && count(g.motion.flour, 12))
  const r = g.motion
  check(
    r.sticky >= 0 &&
      r.sticky <= 0.9 &&
      r.jet >= 0 &&
      r.jet <= 1.2 &&
      r.immunity >= 0 &&
      r.immunity <= 1.5 &&
      r.bump >= 0 &&
      r.bump <= 0.18,
  )
  if (r.jump)
    check(
      g.mechanisms[g.z].some(
        (m) => m.kind === 'spring' && m.n === r.from && m.cells.at(-1) === r.to,
      ),
    )
  check(Array.isArray(s.mechanisms) && s.mechanisms.length === g.floors.length)
  g.mechanisms.forEach((list, z) => {
    const saved = s.mechanisms[z]
    check(
      Array.isArray(saved) &&
        saved.length >= list.length &&
        saved.length <= list.length + 4,
    )
    saved.forEach((m, i) => {
      check(
        Array.isArray(m.cells) &&
          m.cells.length > 0 &&
          m.cells.length <= 8 &&
          m.cells.every((n) => open(z, n)) &&
          Number.isFinite(m.angle) &&
          Number.isFinite(m.t) &&
          m.t >= 0 &&
          Number.isFinite(m.pulse) &&
          m.pulse >= 0 &&
          (m.trips === undefined || count(m.trips, 10000)) &&
          (!['gate', 'bridge', 'train', 'jet'].includes(m.kind) || m.t <= 12) &&
          Number.isFinite(m.p.x) &&
          m.p.x >= 0 &&
          m.p.x < W &&
          Number.isFinite(m.p.y) &&
          m.p.y >= 0 &&
          m.p.y < H &&
          open(z, cell(m.p.x, m.p.y)) &&
          ['idle', 'warning', 'active', 'recovery', 'open', 'fallen'].includes(
            m.phase,
          ),
      )
      const original = list[i]
      if (original)
        check(
          !m.temporary &&
            original.kind === m.kind &&
            original.n === m.n &&
            original.cells.length === m.cells.length &&
            original.cells.every((v, k) => m.cells[k] === v),
        )
      else
        check(
          active &&
            c.kind === 'clean' &&
            m.temporary === true &&
            m.kind === 'vacuum' &&
            m.cells[0] === m.n &&
            m.cells.length >= 2,
        )
      list[i] = m
    })
  })
}
