import { MessageId } from './feedback.ts'
import { houseBadges, type Badged, type HouseSignal } from './achievements.ts'
import { repairable } from './interactions.ts'
import {
  cell,
  distance,
  isHidingTile,
  paths,
  pos,
  start,
  W,
  type Point,
} from './grid.ts'
import { nearby, type Floor } from './floor.ts'
import {
  timing,
  ownerTiming,
  attribute,
  personality,
  type Kind,
} from './neighbors.ts'
import { blocked } from './barriers.ts'
import { behavior, type Trace } from './neighborhood.ts'
import { alert } from './hearing.ts'
import type { Job, Owner } from './owner.ts'
import type { HouseState, Scene } from './house-state.ts'

// Keyed by catalog behavior: a resident reusing a personality gets its profile.
// Only personalities that differ from the common owner have an entry.
// Hooks hold state machines; plain fields hold values.
export type Profile = {
  // Constant speed factor while patrolling.
  gait?: number
  nap?: (g: Pick<HouseState, 'rules'>, o: Owner, dt: number) => boolean
  sprint?: (g: Pick<HouseState, 'rules'>, o: Owner, dt: number) => number
  track?: (g: Scene, o: Owner, seen: boolean) => void
  // Which kind of visit the owner pays to a hiding spot or a prop.
  intervention?: 'inspect' | 'repair'
  // Leaves clue trails and escapes are reported as detective escapes.
  trails?: boolean
  followsStairs?: boolean
  // Without clues, tours the other floors instead of returning to the lounge.
  searchesFloors?: boolean
  ignoresDecoy?: boolean
}
const plain: Profile = {}
const profiles: Partial<Record<ReturnType<typeof personality>, Profile>> = {
  sleeper: { nap: napCycle },
  athlete: { sprint: sprintCycle },
  grandma: {
    gait: attribute('grandma', 'grandmaFactor'),
    intervention: 'inspect',
  },
  handyman: { intervention: 'repair', ignoresDecoy: true },
  detective: {
    track: followClues,
    trails: true,
    followsStairs: true,
    searchesFloors: true,
  },
}
export const profile = (id: Kind): Profile =>
  profiles[personality(id)] ?? plain
export function award(g: Badged, signal: HouseSignal, count = 1) {
  const { awards } = g.neighborhood
  for (const badge of houseBadges)
    if (
      badge.signal === signal &&
      count >= badge.threshold &&
      !awards.includes(badge.id)
    )
      awards.push(badge.id)
}

export function dogCells(g: Pick<HouseState, 'floors' | 'owners' | 'seed'>) {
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

export function addDog(
  g: Pick<HouseState, 'dogSites' | 'neighborhood'>,
  sleeping = false,
) {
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

// Count peaceful patrol time only. A sound starts the same waking delay as the timer.
export function rest(g: Scene, o: Owner, dt: number) {
  const nap = profile(o.kind).nap
  return nap ? nap(g, o, dt) : false
}

function napCycle(g: Pick<HouseState, 'rules'>, o: Owner, dt: number) {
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

export function pace(g: Scene, o: Owner, dt: number) {
  const p = profile(o.kind)
  return p.sprint ? p.sprint(g, o, dt) : (p.gait ?? 1)
}

function sprintCycle(g: Pick<HouseState, 'rules'>, o: Owner, dt: number) {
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

export function leaveTraces(g: Scene, before: Point) {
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
        (o) => profile(o.kind).trails && o.ez === g.z && o.hunt > 0,
      )
    )
      g.motion.floured = true
  }
  if (white || g.owners.some((o) => profile(o.kind).trails))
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
  p: Point,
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

export function track(g: Scene, o: Owner, seen: boolean) {
  const hook = profile(o.kind).track
  if (hook) hook(g, o, seen)
}

function followClues(g: Scene, o: Owner, seen: boolean) {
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

export function leaving(g: Scene) {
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

function jobs(g: Pick<HouseState, 'items'>, f: Floor): [Job, number][] {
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

export function collecting(g: Scene) {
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
  g: Scene,
  o: Owner,
  dt: number,
  seen: boolean,
  players: Scene[],
) {
  const mode = profile(o.kind).intervention
  if (!mode) return false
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
  if (mode === 'inspect') {
    if (s.cooldown) return false
    const spot = [1, -1, W, -W]
      .map((d) => here + d)
      .find((n) => isHidingTile(f.tiles[n]))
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

export function canFeed(g: Scene) {
  const dog = g.neighborhood.dog
  return (
    g.kit.treat &&
    dog &&
    dog.z === g.z &&
    dog.phase !== 'eat' &&
    nearby(g.floor, g.p, behavior.treatRadius)(dog.p)
  )
}

export function feed(g: Scene) {
  const dog = g.neighborhood.dog!
  dog.phase = 'eat'
  dog.left = behavior.eat
  dog.trail = g.neighborhood.serial
  dog.target = cell(dog.p.x, dog.p.y)
  dog.waypoint = -1
  g.kit.treat = false
  award(g, 'goodDog')
}

export function advanceNeighborhood(g: Scene, players: Scene[], dt: number) {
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
