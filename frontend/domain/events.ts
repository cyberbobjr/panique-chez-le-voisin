import { events, devices } from './catalog.generated.ts'
import { fast } from './neighbors.ts'
import { addDog, award } from './behavior.ts'
import { cell, distance, pos, start, W } from './grid.ts'
import type { Game } from './game.ts'
import { addVacuum } from './placement.ts'
import { settings } from './settings.ts'
import { eventLimit } from './supplies.ts'
import type { Decide } from './pickups.ts'

export const eventKinds = Object.values(events).map((e) => e.id)
export type EventKind = (typeof eventKinds)[number]
export type Calendar = {
  kind: EventKind
  phase: 'off' | 'calm' | 'warning' | 'active'
  left: number
  duration: number
  serial: number
  earned: number
  collected: number
  lived: boolean
  darkFinish: boolean
  items: { z: number; n: number; taken: boolean; pop: number }[]
}
export function eventDuration(kind: EventKind, seconds: number) {
  const duration = events[kind].duration
  return duration === 'duration' ? seconds : duration
}
function options(g: Game) {
  const { events: flags } = settings(g)
  return eventKinds.filter(
    (kind, i) =>
      flags[i] &&
      !(
        (events[kind].effect === 'dog' && g.neighborhood.dog) ||
        g.owners.length > events[kind].maxOwners ||
        (events[kind].excludeFast && g.owners.some((o) => fast(o.kind)))
      ),
  )
}

export function newCalendar(g: Game): Calendar {
  const enabled =
    g.generator >= 2 && (g.mode === 4 || g.mode === 3) && options(g).length > 0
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
  let state = seed ^ Math.imul(ordinal, 0x85ebca6b)
  return (length: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * length)
  }
}
function places(g: Game, z: number, players: Game[]) {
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
    [1, -1, W, -W].every(
      (d) => ![5, 6, 7, 12, 16].includes(Math.abs(f.tiles[n + d])),
    )
      ? [n]
      : [],
  )
}

function activate(g: Game, players: Game[]) {
  const c = g.calendar,
    random = stream(g.seed ^ 0x167abc, c.serial)
  c.phase = 'active'
  c.lived = true
  c.collected = 0
  g.sound('event')
  for (let z = 0; z < g.floors.length; z++) {
    if (
      events[c.kind].effect === 'blackout' ||
      (events[c.kind].effect === 'dog' && z)
    )
      break
    const free = places(g, z, players)
    const take = () => free.splice(random(free.length), 1)[0]
    if (events[c.kind].effect === 'dog') {
      if (g.neighborhood.dog || free.length < 2) continue
      const gap = (n: number) =>
        Math.min(...players.map((p) => distance(p.p, pos(n))))
      const spawn = free.reduce((best, n) => (gap(n) > gap(best) ? n : best))
      free.splice(free.indexOf(spawn), 1)
      addDog(g)
      const dog = g.neighborhood.dog as Game['neighborhood']['dog']
      if (dog) dog.p = pos(spawn)
      g.neighborhood.treat = take()
    } else if (events[c.kind].effect === 'clean') {
      const existing = g.mechanisms[z].filter(
        (m) => devices[m.kind].effect === 'vacuum',
      ).length
      const count =
        Math.min(4, Math.max(3, Math.floor(free.length / 35))) - existing
      for (let i = 0; i < count && free.length; i++) addVacuum(g, z, take())
    } else {
      const limit = eventLimit(g.generator, g.theme, settings(g).density)
      for (let i = 0; i < limit && free.length; i++) {
        const n = take()
        c.items.push({ z, n, taken: false, pop: 0 })
        if (g.generator >= 3)
          for (let j = free.length - 1; j >= 0; j--)
            if (distance(pos(free[j]), pos(n)) < 2) free.splice(j, 1)
      }
    }
  }
}

function cleanup(g: Game, players: Game[]) {
  const c = g.calendar
  if (c.phase === 'active' && events[c.kind].effect === 'dog') {
    g.neighborhood.dog = null
    g.neighborhood.treat = -1
    g.neighborhood.scents.length = 0
    for (const p of players) p.kit.treat = false
  }
  if (events[c.kind].effect === 'clean')
    for (const list of g.mechanisms)
      for (let i = list.length - 1; i >= 0; i--)
        if (list[i].temporary) list.splice(i, 1)
  c.items.length = 0
}
export function endEvents(players: Game[]) {
  const g = players[0],
    c = g.calendar
  c.darkFinish = c.phase === 'active' && events[c.kind].effect === 'blackout'
  cleanup(g, players)
  c.phase = 'off'
  c.left = 0
}

// One simulation clock per house. Carry fractional time across every transition.
export function advanceEvents(
  players: Game[],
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
    award(
      g,
      events[c.kind].effect === 'rain' ? 'pockets' : 'birthday',
      ++c.collected,
    )
    g.sound(events[c.kind].sound)
  }
}
