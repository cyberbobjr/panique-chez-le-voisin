// Device effects on the player: blocking, interactions, crossings and the
// movement each device adds. The rules live in device-rules; this module asks
// them in the order the simulation needs.
import { barrier, blocked } from './barriers.ts'
import { devices } from './catalog.generated.ts'
import { Action, type ActionId, type Interaction } from './actions.ts'
import { at, isInterior, last } from './device-geometry.ts'
import { ruleOf } from './device-rules.ts'
import type { Stride } from './device-types.ts'
import { occupied } from './occupancy.ts'
import { pos, type Point } from './grid.ts'
import { award } from './behavior.ts'
import { settings } from './settings.ts'
import { traitsOf } from './device-traits.ts'
import type { HouseState, Scene } from './house-state.ts'
import type { Walker, Motion } from './walker.ts'

const here = (g: Pick<HouseState, 'mechanisms'> & Pick<Walker, 'z'>) =>
  g.mechanisms[g.z]

export function opaque(
  g: Pick<HouseState, 'floors' | 'mechanisms' | 'generator'>,
  z: number,
  n: number,
) {
  const { closed, door, mate } = g.floors[z].fun
  if (g.generator >= 2 && closed && (n === door || n === mate)) return true
  for (const m of g.mechanisms[z]) {
    const traits = traitsOf(m.kind)
    if (
      (traits.interior && isInterior(m, n)) ||
      (traits.shade && barrier(m, n))
    )
      return true
  }
  return false
}

export function mechanicInteraction(
  g: Pick<HouseState, 'mechanisms'> & Pick<Walker, 'z'>,
  n: number,
): Interaction {
  for (const m of here(g)) {
    const found = ruleOf(m.kind).interact?.(m, n)
    if (found) return found
  }
  return ''
}

export function resetCrossing(g: Pick<Walker, 'motion'>) {
  const r = g.motion
  r.scan = r.entry = r.crossing = r.patch = -1
  r.noisy = r.spotted = false
  r.vx = r.vy = 0
}

export function mechanicAction(g: Scene, what: ActionId) {
  if (
    what !== Action.revealPassage &&
    what !== Action.crossPassage &&
    what !== Action.jump
  )
    return false
  const n = at(g.p)
  const m = here(g).find((m) => m.cells.includes(n))!
  const target = n === m.n ? last(m) : m.n
  resetCrossing(g)
  const outcome = ruleOf(m.kind).act?.(g, m, devices[m.kind], {
    what,
    n,
    target,
    clear: () =>
      !occupied(g, g.z, target) &&
      !blocked(g, g.z, target) &&
      !g.floor.tiles[target],
  })
  if (!outcome) return false
  if (outcome === 'silent') return true
  m.pulse = 0.6
  g.sound(devices[m.kind].sound)
  return true
}

export function moveJump(g: Scene, dt: number) {
  const r = g.motion
  r.jump = Math.max(0, r.jump - dt)
  const a = pos(r.from),
    b = pos(r.to)
  // 100 ms of compression then half a second aloft. Only the marker
  // is reserved. The flight follows an entirely walkable straight lane.
  const fraction = Math.max(0, 1 - r.jump / 0.5)
  g.p.x = a.x + (b.x - a.x) * fraction
  g.p.y = a.y + (b.y - a.y) * fraction
  if (r.jump > 1e-9) return
  r.jump = 0
  g.p = b
  r.from = r.to = -1
  g.grace = 0.35
  award(g, 'jump')
  g.sound('land')
}

export function advanceMotion(g: { motion: Motion }, dt: number) {
  const r = g.motion
  r.sticky = Math.max(0, r.sticky - dt)
  r.bump = Math.max(0, r.bump - dt)
  r.immunity = Math.max(0, r.immunity - dt)
  r.jet = Math.max(0, r.jet - dt)
}

export function modifyMotion(
  g: Scene,
  x: number,
  y: number,
  dt: number,
  preview: boolean,
) {
  const r = g.motion,
    cfg = settings(g)
  let s: Stride = {
    x,
    y,
    speed: Math.min(r.sticky ? cfg.sticky / 100 : 1, r.bump ? 0.45 : 1),
  }
  if (x || y) {
    const n = at(g.p)
    for (const m of here(g)) {
      if (!m.cells.includes(n)) continue
      const drive = ruleOf(m.kind).drive
      if (drive) s = drive(g, m, devices[m.kind], s, dt)
    }
  }
  if (!preview) {
    r.vx = s.x
    r.vy = s.y
  }
  return { x: s.x * s.speed, y: s.y * s.speed }
}

export function contact(g: Scene, before: Point) {
  const old = at(before),
    n = at(g.p),
    r = g.motion
  const entered = r.patch !== n
  r.patch = n
  for (const m of here(g)) {
    const rule = ruleOf(m.kind),
      spec = devices[m.kind]
    rule.scan?.(g, m, spec)
    if (g.moving) rule.cross?.(g, m, spec, old, n)
    if (m.n !== n) continue
    rule.touch?.(g, m, spec, { old, n, entered })
  }
}

export function advanceMechanisms(players: Scene[], dt: number) {
  const g = players[0]
  for (let z = 0; z < g.mechanisms.length; z++) {
    for (const m of g.mechanisms[z]) {
      if (m.pulse) m.pulse = Math.max(0, m.pulse - dt)
      ruleOf(m.kind).advance?.({ g, m, spec: devices[m.kind], z, players, dt })
    }
  }
}
