import { events } from './catalog.generated.ts'
import { fast } from './neighbors.ts'
import { award } from './behavior.ts'
import { cell, distance, isHidingTile, pos, start, W } from './grid.ts'
import type { Scene } from './house-state.ts'
import { settings } from './settings.ts'
import { eventLimit } from './supplies.ts'
import type { Decide } from './pickups.ts'
import { randomStream } from './random.ts'
import { traitsOf } from './modes.ts'
import { eventRules, type Spawn } from './event-rules.ts'
import type { Calendar, EventKind } from './calendar.ts'

export const eventKinds = Object.values(events).map((e) => e.id)

const ruleOf = (kind: EventKind) => eventRules[events[kind].effect]
export function eventDuration(kind: EventKind, seconds: number) {
  const duration = events[kind].duration
  return duration === 'duration' ? seconds : duration
}
function options(g: Scene) {
  const { events: flags } = settings(g)
  return eventKinds.filter(
    (kind, i) =>
      flags[i] &&
      !(
        ruleOf(kind).excluded?.(g) ||
        g.owners.length > events[kind].maxOwners ||
        (events[kind].excludeFast && g.owners.some((o) => fast(o.kind)))
      ),
  )
}

export function newCalendar(g: Scene): Calendar {
  const enabled =
    g.generator >= 2 &&
    !!traitsOf(g.mode)?.events &&
    options(g).length > 0
  return {
    phase: enabled ? 'calm' : 'off',
    kind: 'rain',
    left: enabled ? settings(g).delay : 0,
    duration: 0,
    serial: 0,
    earned: 0,
    collected: 0,
    items: [],
    lived: false,
    darkFinish: false,
  }
}

// Randomness depends only on the house and the ordinal, never on a frame rate.
function stream(seed: number, ordinal: number) {
  return randomStream(seed ^ Math.imul(ordinal, 0x85ebca6b))
}
function places(g: Scene, z: number, players: Scene[]) {
  const f = g.floors[z],
    a = f.fun
  const blocked = new Set([
    start,
    start - W,
    f.up,
    f.down,
    f.key,
    f.chest,
    f.banana,
    ...f.vents,
    ...f.webs,
    ...f.items.keys(),
    ...f.peels,
    ...f.tvSpots,
    a.alarm,
    a.toy,
    a.tv,
    a.soap,
    a.box,
    a.gold,
    a.decoy,
    a.puddle,
    ...g.mechanisms[z].flatMap((m) => [...m.cells, cell(m.p.x, m.p.y)]),
  ])
  if (!z) blocked.add(g.neighborhood.treat)
  const dog = g.neighborhood.dog
  if (dog?.z === z) blocked.add(cell(dog.p.x, dog.p.y))
  for (const o of g.owners)
    if (o.ez === z) blocked.add(cell(o.enemy.x, o.enemy.y))
  return f.tiles.flatMap((tile, n) =>
    !tile &&
    f.rooms[n] &&
    !blocked.has(n) &&
    players.every((p) => p.z !== z || distance(p.p, pos(n)) > 2) &&
    [1, -1, W, -W].every((d) => !isHidingTile(f.tiles[n + d]))
      ? [n]
      : [],
  )
}

function spawnItems(c: Calendar, { g, z, free, take }: Spawn) {
  const limit = eventLimit(g.generator, g.theme, settings(g).density)
  for (let i = 0; i < limit && free.length; i++) {
    const n = take()
    c.items.push({ z, n, taken: false, pop: 0 })
    if (g.generator >= 3)
      for (let j = free.length - 1; j >= 0; j--)
        if (distance(pos(free[j]), pos(n)) < 2) free.splice(j, 1)
  }
}

function activate(g: Scene, players: Scene[]) {
  const c = g.calendar,
    random = stream(g.seed ^ 0x167abc, c.serial),
    rule = ruleOf(c.kind)
  c.phase = 'active'
  c.lived = true
  c.collected = 0
  g.sound('event')
  const floors =
    rule.floors === 'none' ? 0 : rule.floors === 'ground' ? 1 : g.floors.length
  for (let z = 0; z < floors; z++) {
    const free = places(g, z, players)
    const take = () => free.splice(random(free.length), 1)[0]
    const spawn: Spawn = { g, z, players, free, take }
    if (rule.spawn) rule.spawn(spawn)
    else if (rule.items) spawnItems(c, spawn)
  }
}

function cleanup(g: Scene, players: Scene[]) {
  const c = g.calendar
  ruleOf(c.kind).cleanup?.(g, players, c)
  c.items.length = 0
}
export function endEvents(players: Scene[]) {
  const g = players[0],
    c = g.calendar
  c.darkFinish = c.phase === 'active' && !!ruleOf(c.kind).darkFinish
  cleanup(g, players)
  c.phase = 'off'
  c.left = 0
}

// One simulation clock per house. Carry fractional time across every transition.
export function advanceEvents(
  players: Scene[],
  dt: number,
  captured?: boolean[],
  decide?: Decide,
) {
  const g = players[0],
    c = g.calendar
  if (c.phase === 'off') return
  const cfg = settings(g)
  c.left -= dt
  while (c.left <= 1e-9) {
    // Drop positive floating point residue, carry any actual overshoot.
    c.left = Math.min(0, c.left)
    if (c.phase === 'calm') {
      let pool = options(g)
      if (!pool.length) {
        c.phase = 'off'
        return
      }
      if (c.serial && pool.length > 1) pool = pool.filter((k) => k !== c.kind)
      c.kind = pool[stream(g.seed, ++c.serial)(pool.length)]
      c.phase = 'warning'
      c.left += cfg.warning
      c.duration = eventDuration(c.kind, cfg.duration)
      g.sound('warning')
    } else if (c.phase === 'warning') {
      c.left += c.duration
      activate(g, players)
    } else {
      cleanup(g, players)
      c.phase = 'calm'
      c.left += cfg.rest
      g.sound('endEvent')
    }
  }
  const signal = ruleOf(c.kind).items
  for (const item of c.items) {
    if (item.taken) {
      item.pop = Math.max(0, item.pop - dt)
      continue
    }
    let winner = -1
    for (let i = 0; i < players.length; i++) {
      const p = players[i]
      if (
        captured?.[i] ||
        p.hidden ||
        p.motion.jump ||
        p.z !== item.z ||
        cell(p.p.x, p.p.y) !== item.n
      )
        continue
      winner = winner < 0 || !decide ? i : decide('event', pos(item.n))
      if (!decide) break
    }
    if (winner < 0) continue
    item.taken = true
    item.pop = 0.5
    c.earned += cfg.reward
    if (decide) players[winner].bonusCoins += cfg.reward
    if (signal) award(g, signal, ++c.collected)
    g.sound(events[c.kind].sound)
  }
}
