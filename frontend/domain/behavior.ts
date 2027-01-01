import { MessageId } from './feedback.ts'
import type { residents } from './catalog.generated.ts'
import { houseBadges, type HouseSignal } from './achievements.ts'
import { repairable, type Repair } from './interactions.ts'
import { cell, distance, paths, pos, start, W } from './grid.ts'
import type { Game, Floor } from './game.ts'
import {
  timing,
  personality,
  ownerTiming,
  attributes,
  attribute,
} from './neighbors.ts'
import { blocked } from './barriers.ts'

export const behavior = {
  ...attributes,
  trailLimit: 18,
  alert: 2.2,
}

type Owner = Game['owners'][number]
type Resident = (typeof residents)[keyof typeof residents]
type Phase = 'idle' | Extract<Resident, { role: 'owner' }>['phases'][number]
type Job = '' | Repair
type Trace = {
  x: number
  y: number
  z: number
  id: number
  left: number
  life: number
  flour?: boolean
}
type Dog = {
  p: Game['p']
  z: number
  angle: number
  phase: Extract<Resident, { role: 'tracker' }>['phases'][number]
  left: number
  cooldown: number
  target: number
  waypoint: number
  trail: number
}

export function newSpecial() {
  return {
    phase: 'idle' as Phase,
    left: 0,
    cooldown: 0,
    focus: -1,
    job: '' as Job,
    trail: 0,
    escaped: false,
  }
}

export function newNeighborhood() {
  return {
    dog: null as Dog | null,
    tracks: [] as Trace[],
    scents: [] as Trace[],
    treat: -1,
    awards: [] as string[],
    serial: 0,
  }
}

export function award(g: Game, signal: HouseSignal, count = 1) {
  const { awards } = g.neighborhood
  for (const badge of houseBadges)
    if (
      badge.signal === signal &&
      count >= badge.threshold &&
      !awards.includes(badge.id)
    )
      awards.push(badge.id)
}

export function dogCells(g: Game) {
  const f = g.floors[0],
    a = f.fun
  // Reuse a spare floor tile without advancing the map's random stream.
  const used = new Set([
    ...f.items.keys(),
    ...f.webs,
    ...f.vents,
    ...f.tvSpots,
    start,
    start - W,
    f.up,
    f.down,
    f.key,
    f.chest,
    f.banana,
    a.alarm,
    a.toy,
    a.box,
    a.tv,
    a.gold,
    a.soap,
    ...g.owners.map((o) => cell(o.enemy.x, o.enemy.y)),
  ])
  const free = f.tiles.flatMap((v, n) =>
    !v && f.rooms[n] && !used.has(n) ? [n] : [],
  )
  const treat = free[(g.seed >>> 0) % free.length]
  const spawn = free.find((n) => n !== treat)!
  const bed =
    free.find(
      (n) =>
        n !== treat &&
        [start, start - W, f.up, f.down].every(
          (v) => distance(pos(v), pos(n)) > 2,
        ) &&
        [1, -1, W, -W].some((d) => !f.tiles[n + d] && !f.rooms[n + d]),
    ) ?? spawn
  return { treat, spawn, bed }
}

export function addDog(g: Game, sleeping = false) {
  const { treat, spawn, bed } = g.dogSites
  g.neighborhood.treat = treat
  g.neighborhood.dog = {
    p: pos(sleeping ? bed : spawn),
    z: 0,
    angle: 0,
    phase: sleeping ? 'sleep' : 'patrol',
    left: 0,
    cooldown: 0,
    target: cell(23, 2),
    waypoint: -1,
    trail: 0,
  }
}

export function asleep(o: Owner) {
  return o.special.phase === 'sleep' || o.special.phase === 'wake'
}

export function alert(o: Owner, source: number, z = o.ez) {
  if (o.hunt > 0 || o.notice > 0 || o.slip > 0) return
  const s = o.special
  if (s.phase === 'sleep') {
    s.phase = 'wake'
    s.left = attribute(o.kind, 'wake')
  }
  o.heard = behavior.alert
  o.goalZ = z
  o.target = source
}

// Count peaceful patrol time only. A sound starts the same waking delay as the timer.
export function rest(g: Game, o: Owner, dt: number) {
  if (personality(o.kind) !== 'sleeper') return false
  const s = o.special
  if (s.phase === 'idle' && (o.hunt > 0 || o.heard > 0 || o.notice > 0)) {
    s.left = attribute(o.kind, 'awake')
    return false
  }
  s.left = Math.max(0, s.left - dt)
  if (!s.left) {
    if (s.phase === 'idle') {
      s.phase = 'sleep'
      s.left = ownerTiming(g.rules, o.kind, 'sleep')
      o.notice = 0
    } else if (s.phase === 'sleep') {
      s.phase = 'wake'
      s.left = attribute(o.kind, 'wake')
    } else {
      s.phase = 'idle'
      s.left = attribute(o.kind, 'awake')
    }
  }
  return asleep(o)
}

export function pace(g: Game, o: Owner, dt: number) {
  if (personality(o.kind) === 'grandma')
    return attribute(o.kind, 'grandmaFactor')
  if (personality(o.kind) !== 'athlete') return 1
  const s = o.special
  s.left = Math.max(0, s.left - dt)
  if (s.phase === 'ready' && o.hunt <= 0) {
    s.phase = 'idle'
    s.left = 0
  }
  if (!s.left) {
    if (s.phase === 'ready') {
      s.phase = 'sprint'
      s.left = ownerTiming(g.rules, o.kind, 'sprint')
      s.escaped = true
    } else if (s.phase === 'sprint') {
      s.phase = 'recover'
      s.left = ownerTiming(g.rules, o.kind, 'recovery')
    } else if (o.hunt > 0) {
      s.phase = 'ready'
      s.left = attribute(o.kind, 'ready')
    } else s.phase = 'idle'
  }
  if (s.phase === 'sprint') return attribute(o.kind, 'sprintFactor')
  if (s.phase === 'recover') return attribute(o.kind, 'recoveryFactor')
  return 1
}

// One bounded flood per observer, only if a candidate is within the radius.
function nearby(f: Floor, a: Game['p'], radius: number) {
  let reachable: Set<number> | undefined
  return (b: Game['p']) => {
    if (distance(a, b) > radius) return false
    if (!reachable) {
      const origin = cell(a.x, a.y)
      const queue = [origin]
      reachable = new Set(queue)
      let head = 0
      for (let i = 0; i < radius; i++) {
        const end = queue.length
        while (head < end) {
          const n = queue[head++]
          for (const m of [n - 1, n + 1, n - W, n + W]) {
            if (f.tiles[m] !== 0 || reachable.has(m)) continue
            if (f.fun.closed && (m === f.fun.door || m === f.fun.mate)) continue
            reachable.add(m)
            queue.push(m)
          }
        }
      }
    }
    return reachable.has(cell(b.x, b.y))
  }
}

export function wakeDog(g: Game, z: number, source: number, radius: number) {
  const dog = g.neighborhood.dog
  if (
    dog?.phase !== 'sleep' ||
    dog.z !== z ||
    !nearby(g.floors[z], dog.p, radius)(pos(source))
  )
    return
  dog.phase = 'wake'
  dog.left = behavior.wake
  dog.target = source
  dog.trail = g.neighborhood.serial
  if (g.z === z) g.sound('wake')
}

export function leaveTraces(g: Game, before: Game['p']) {
  if (!g.moving || g.ghost > 0 || g.grace > 0) return
  if (
    g.quiet &&
    g.owners.some(
      (o) =>
        o.ez === g.z &&
        o.special.phase === 'sleep' &&
        nearby(g.floor, o.enemy, attribute(o.kind, 'sneakRadius'))(g.p),
    )
  )
    award(g, 'tiptoe')
  if (cell(before.x, before.y) === cell(g.p.x, g.p.y)) return
  const house = g.neighborhood
  const dog = house.dog
  if (
    dog?.phase === 'sleep' &&
    dog.z === g.z &&
    (g.quiet || g.silence > 0) &&
    nearby(g.floor, dog.p, behavior.dogRange)(g.p)
  )
    award(g, 'sleepDog')
  const add = (list: Trace[], life: number, white = false) => {
    const trace: Trace = {
      ...before,
      z: g.z,
      id: ++house.serial,
      left: life,
      life,
    }
    if (white) trace.flour = true
    list.push(trace)
    if (list.length > behavior.trailLimit) list.shift()
  }
  const t = timing(g.rules)
  const white = g.motion.flour > 0
  if (white) {
    g.motion.flour--
    if (
      g.owners.some(
        (o) =>
          personality(o.kind) === 'detective' && o.ez === g.z && o.hunt > 0,
      )
    )
      g.motion.floured = true
  }
  if (white || g.owners.some((o) => personality(o.kind) === 'detective'))
    add(
      house.tracks,
      t.tracks * (g.quiet && !white ? behavior.quietLife : 1),
      white,
    )
  if (house.dog) add(house.scents, t.scent)
}

function latest(
  list: Trace[],
  f: Floor,
  p: Game['p'],
  z: number,
  after: number,
  radius: number,
) {
  const near = nearby(f, p, radius)
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i]
    if (t.id <= after) break
    if (t.z === z && near(t)) return t
  }
}

export function track(g: Game, o: Owner, seen: boolean) {
  if (personality(o.kind) !== 'detective') return
  const s = o.special
  if (o.hunt > 0) s.escaped = true
  if (seen || o.heard > 0) {
    s.phase = 'idle'
    return
  }
  const list = g.neighborhood.tracks
  const found = latest(
    list,
    g.floors[o.ez],
    o.enemy,
    o.ez,
    s.trail,
    attribute(o.kind, 'trackRange'),
  )
  if (found) {
    if (found.flour && s.escaped) g.motion.floured = true
    s.trail = found.id
    s.phase = 'track'
    o.goalZ = o.ez
    o.target = cell(found.x, found.y)
  } else if (
    s.phase === 'track' &&
    (!list.some((t) => t.id === s.trail) ||
      distance(o.enemy, pos(o.target)) < 0.1)
  ) {
    s.phase = 'idle'
    o.hunt = 0
    o.target = cell(o.enemy.x, o.enemy.y)
    o.waypoint = -1
  }
}

function sameSpot(f: Floor, n: number, m: number) {
  return (
    n >= 0 &&
    m >= 0 &&
    n - Number(f.tiles[n] < 0) === m - Number(f.tiles[m] < 0)
  )
}

export function leaving(g: Game) {
  if (
    g.owners.some(
      (o) =>
        o.ez === g.z &&
        o.special.phase === 'inspect' &&
        sameSpot(g.floor, g.hidingSpot, o.special.focus),
    )
  )
    award(g, 'unseen')
}

function jobs(g: Game, f: Floor): [Job, number][] {
  const a = f.fun
  const options: [Job, number][] = []
  for (const n of f.peels) options.push(['peel', n])
  if (a.puddle >= 0) options.push(['puddle', a.puddle])
  if (a.decoy >= 0) options.push(['decoy', a.decoy])
  if (a.screen) options.push(['screen', f.tvSpots[0] ?? a.tv])
  if (a.ring) options.push(['ring', a.alarm])
  if (a.closed) options.push(['closed', a.door], ['closed', a.mate])
  return options.filter(([job]) => job && repairable(g.items, job))
}

function finishRepair(f: Floor, job: Job, n: number) {
  switch (job) {
    case 'peel':
      f.peels.delete(n)
      break
    case 'puddle':
      f.fun.puddle = -1
      f.fun.bubbles = 0
      break
    case 'decoy':
      f.fun.decoy = -1
      break
    case 'screen':
    case 'ring':
    case 'closed':
      f.fun[job] = 0
  }
}

export function collecting(g: Game) {
  if (
    g.owners.some(
      ({ special: s }) =>
        s.phase === 'repair' && (s.job === 'peel' || s.job === 'puddle'),
    )
  )
    award(g, 'worksite')
}

function stopWork(o: Owner) {
  const s = o.special
  s.phase = 'idle'
  s.focus = -1
  s.job = ''
  s.left = 0
}

export function intervention(
  g: Game,
  o: Owner,
  dt: number,
  seen: boolean,
  players: Game[],
) {
  if (personality(o.kind) !== 'handyman' && personality(o.kind) !== 'grandma')
    return false
  const s = o.special,
    f = g.floors[o.ez],
    here = cell(o.enemy.x, o.enemy.y)
  s.cooldown = Math.max(0, s.cooldown - dt)
  if (seen || o.hunt > 0 || o.slip > 0) {
    stopWork(o)
    return false
  }
  if (s.phase === 'inspect' || s.phase === 'repair') {
    if (
      s.phase === 'repair' &&
      !jobs(g, f).some(([job, n]) => job === s.job && n === s.focus)
    ) {
      stopWork(o)
      return false
    }
    s.left = Math.max(0, s.left - dt)
    if (s.left) return true
    if (s.phase === 'repair') finishRepair(f, s.job, s.focus)
    else {
      s.cooldown = attribute(o.kind, 'inspectCooldown')
      for (const p of players) {
        if (p.z !== o.ez || !p.hidden || !sameSpot(f, p.hidingSpot, s.focus))
          continue
        p.hidden = false
        p.hidingSpot = -1
        p.message = MessageId.found
        p.flash = 1
        p.sound('alert')
        o.target = cell(p.p.x, p.p.y)
        o.goalZ = o.ez
        o.hunt = 3
      }
    }
    stopWork(o)
    return true
  }
  if (personality(o.kind) === 'grandma') {
    if (s.cooldown) return false
    const spot = [1, -1, W, -W]
      .map((d) => here + d)
      .find((n) => [5, 6, 7, 12, 16].includes(Math.abs(f.tiles[n])))
    if (spot === undefined) return false
    s.focus = spot
    s.phase = 'inspect'
    s.left = ownerTiming(g.rules, o.kind, 'inspection')
  } else {
    // Approach a visible prop. Only the time spent next to it counts as repair.
    const options = jobs(g, f).sort(
      (a, b) => distance(o.enemy, pos(a[1])) - distance(o.enemy, pos(b[1])),
    )
    for (const [job, n] of options) {
      const q = pos(n),
        d = distance(o.enemy, q)
      const angle = Math.atan2(q.y - o.enemy.y, q.x - o.enemy.x)
      // The visible face of an opaque door is closer than its center.
      const face =
        job === 'closed' && g.generator >= 2
          ? Math.max(
              0,
              d -
                0.5 /
                  Math.max(
                    Math.abs(Math.cos(angle)),
                    Math.abs(Math.sin(angle)),
                  ),
            )
          : d
      if (g.ray(o, angle, Math.min(g.sight, face)) + 1e-8 < face) continue
      if (d > attribute(o.kind, 'reach')) {
        if (Math.cos(o.angle - angle) <= Math.cos(g.beam)) continue
        o.goalZ = o.ez
        o.target = n
        return false
      }
      s.focus = n
      s.job = job
      s.phase = 'repair'
      s.left = ownerTiming(g.rules, o.kind, 'repair')
      break
    }
    if (s.phase !== 'repair') return false
  }
  const q = pos(s.focus)
  o.angle = Math.atan2(q.y - o.enemy.y, q.x - o.enemy.x)
  return true
}

export function canFeed(g: Game) {
  const dog = g.neighborhood.dog
  return (
    g.kit.treat &&
    dog &&
    dog.z === g.z &&
    dog.phase !== 'eat' &&
    nearby(g.floor, g.p, behavior.treatRadius)(dog.p)
  )
}

export function feed(g: Game) {
  const dog = g.neighborhood.dog!
  dog.phase = 'eat'
  dog.left = behavior.eat
  dog.trail = g.neighborhood.serial
  dog.target = cell(dog.p.x, dog.p.y)
  dog.waypoint = -1
  g.kit.treat = false
  award(g, 'goodDog')
}

export function advanceNeighborhood(g: Game, players: Game[], dt: number) {
  const h = g.neighborhood
  for (const list of [h.tracks, h.scents]) {
    for (let i = list.length - 1; i >= 0; i--) {
      list[i].left -= dt
      if (list[i].left <= 0) list.splice(i, 1)
    }
  }
  const dog = h.dog
  if (!dog) return
  dog.cooldown = Math.max(0, dog.cooldown - dt)
  dog.left = Math.max(0, dog.left - dt)
  if (dog.left) return
  if (dog.phase === 'sleep') return
  if (dog.phase === 'wake') {
    dog.phase = 'sniff'
    // Investigate the sound even when the animal left no scent there.
    dog.trail = -1
  }
  const f = g.floors[dog.z]
  const here = cell(dog.p.x, dog.p.y)
  const local = players.filter((p) => p.z === dog.z)
  const close = nearby(f, dog.p, behavior.dogRange)
  if (
    !dog.cooldown &&
    local.some((p) => !p.hidden && p.ghost <= 0 && p.grace <= 0 && close(p.p))
  ) {
    dog.phase = 'bark'
    dog.left = behavior.bark
    dog.cooldown = behavior.barkCooldown
    for (const p of local) p.sound('bark')
    for (const o of g.owners) alert(o, here, dog.z)
    return
  }
  const scent = latest(
    h.scents,
    f,
    dog.p,
    dog.z,
    dog.trail,
    behavior.scentRange,
  )
  if (scent) {
    dog.trail = scent.id
    dog.phase = 'sniff'
    dog.target = cell(scent.x, scent.y)
  } else if (
    dog.phase !== 'sniff' ||
    (dog.trail !== -1 && !h.scents.some((t) => t.id === dog.trail))
  ) {
    if (dog.phase === 'sniff') dog.target = here
    dog.phase = 'patrol'
  }
  const stairs = !local.length && dog.phase === 'patrol'
  const up = players[0].z > dog.z
  if (stairs) dog.target = up ? f.up : f.down
  if (dog.waypoint < 0) dog.waypoint = paths(f.tiles, dog.target)[here]
  if (blocked(g, dog.z, dog.waypoint)) return
  if (f.fun.closed && [f.fun.door, f.fun.mate].includes(dog.waypoint)) return
  const q = pos(dog.waypoint),
    len = distance(dog.p, q)
  if (len < 0.025) {
    dog.p = q
    dog.waypoint = -1
    if (here !== dog.target) return
    if (stairs) {
      dog.z += up ? 1 : -1
      dog.p = pos(up ? g.floors[dog.z].down : g.floors[dog.z].up)
    }
    dog.phase = 'patrol'
    const loop = [cell(2, 2), cell(23, 2), start]
    dog.target = loop[(loop.indexOf(here) + 1) % loop.length]
    return
  }
  dog.angle = Math.atan2(q.y - dog.p.y, q.x - dog.p.x)
  const speed = dog.phase === 'sniff' ? behavior.sniffSpeed : behavior.dogSpeed
  const step = Math.min(len, speed * dt)
  dog.p.x += Math.cos(dog.angle) * step
  dog.p.y += Math.sin(dog.angle) * step
}
