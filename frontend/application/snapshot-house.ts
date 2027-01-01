import { houseBadges } from '../../shared/domain/achievements.ts'
import { events, devices } from '../../shared/domain/catalog.generated.ts'
import { addDog } from '../../shared/domain/behavior.ts'
import { behavior, newNeighborhood } from '../../shared/domain/neighborhood.ts'
import { eventKinds, eventDuration } from '../../shared/domain/events.ts'
import { W, H, cell, type Game } from '../../shared/domain/game.ts'
import { GameMode } from '../../shared/domain/modes.ts'
import { tracker } from '../../shared/domain/neighbors.ts'
import { settings } from '../../shared/domain/settings.ts'
import { eventLimit } from '../../shared/domain/supplies.ts'
import { check, scalars } from './snapshot-check.ts'
import type { SaveGame, SaveNeighborhood } from './snapshot-format.ts'

const specs = Object.values(devices)
const motionLimits = {
  jump: Math.max(...specs.map((d) => ('jump' in d ? d.jump : 0))),
  sticky: Math.max(...specs.map((d) => ('sticky' in d ? d.sticky : 0))),
  jet: Math.max(...specs.map((d) => (d.effect === 'jet' ? d.immunity : 0))),
  immunity: Math.max(...specs.map((d) => ('bump' in d ? d.immunity : 0))),
  bump: Math.max(...specs.map((d) => ('bump' in d ? d.bump : 0))),
}

// Restores the dog, tracks, scents and awards. Saves from schema 4 on.
export function restoreNeighborhood(
  g: Game,
  data: SaveNeighborhood,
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
    check(open(p, z) && tracker.phases.includes(phase))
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
  const allowed: string[] = houseBadges.map((b) => b.id)
  check(
    Array.isArray(data.awards) &&
      data.awards.length <= allowed.length &&
      data.awards.every((id) => allowed.includes(id)),
  )
  h.awards = [...new Set(data.awards)]
}

// Restores calendar, motion and mechanisms. Only schema 5 saves store them.
export function restoreHouse(g: Game, s: SaveGame) {
  const c = s.calendar,
    cfg = settings(g)
  if (
    g.generator === 1 ||
    g.mode < GameMode.Challenge ||
    !cfg.events.some(Boolean)
  )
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
          (g.mode === GameMode.Challenge ||
            g.mode === GameMode.Surprises) &&
          c.left > 0 &&
          c.left <= 90,
  )
  if (active || c.phase === 'warning') {
    check(cfg.events[eventKinds.indexOf(c.kind)] && c.serial > 0)
    check(c.duration === eventDuration(c.kind, cfg.duration))
    check(c.left <= (active ? c.duration : cfg.warning))
    if (active && events[c.kind].effect === 'dog') check(g.neighborhood.dog)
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
        events[c.kind].reward &&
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
  check(
    g.motion.jump >= 0 &&
      g.motion.jump <= motionLimits.jump &&
      count(g.motion.flour, 12),
  )
  const r = g.motion
  check(
    r.sticky >= 0 &&
      r.sticky <= motionLimits.sticky &&
      r.jet >= 0 &&
      r.jet <= motionLimits.jet &&
      r.immunity >= 0 &&
      r.immunity <= motionLimits.immunity &&
      r.bump >= 0 &&
      r.bump <= motionLimits.bump,
  )
  if (r.jump)
    check(
      g.mechanisms[g.z].some(
        (m) =>
          devices[m.kind].effect === 'spring' &&
          m.n === r.from &&
          m.cells.at(-1) === r.to,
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
        Object.hasOwn(devices, m.kind) &&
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
          (!('cycle' in devices[m.kind]) || m.t <= 12) &&
          Number.isFinite(m.p.x) &&
          m.p.x >= 0 &&
          m.p.x < W &&
          Number.isFinite(m.p.y) &&
          m.p.y >= 0 &&
          m.p.y < H &&
          open(z, cell(m.p.x, m.p.y)) &&
          (devices[m.kind].phases as readonly string[]).includes(m.phase),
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
            events[c.kind].effect === 'clean' &&
            m.temporary === true &&
            m.kind === 'vacuum' &&
            m.cells[0] === m.n &&
            m.cells.length >= 2,
        )
      list[i] = m
    })
  })
}
