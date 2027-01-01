// The player's walking: speed, collisions with walls and barriers, footsteps
// that owners can hear, and the traces and contacts left along the way.
import type { Scene } from './house-state.ts'
import { leaveTraces } from './behavior.ts'
import { alert, wakeDog } from './hearing.ts'
import { at, cell, distance, paths, pos, W, H } from './grid.ts'
import { blocked } from './barriers.ts'
import { advanceMotion, contact, modifyMotion, moveJump } from './mechanics.ts'
import { newMotion } from './walker.ts'
import { collect } from './pickups.ts'
import type { Owner } from './owner.ts'
import { settings } from './settings.ts'
import { activePower, timers } from './supplies.ts'
import { Tile } from './tiles.ts'

// Tiles per second. The box, a slow floor and the speed power apply in that order.
export function walkSpeed(
  g: Pick<Scene, 'kit' | 'slow' | 'speed' | 'items' | 'powerSources'>,
): number {
  if (g.kit.box) return g.items.box.speed
  if (g.slow > 0) return g.items.floor.speed
  const boost = activePower(g.powerSources, 'speed').effect
  if (g.speed > 0 && 'speed' in boost) return boost.speed
  return 4.3
}

// The player's frame: timers run down, the jump or walk moves, then pickups are collected.
// Returns whether the player walked, so callers know a walk happened.
export function advancePlayer(
  g: Scene,
  dt: number,
  dx: number,
  dy: number,
  deferCollection = false,
): boolean {
  advanceClocks(g, dt)
  if (g.motion.jump > 0) {
    moveJump(g, dt)
    return false
  }
  if (g.hidden) {
    g.moving = false
    g.stride = 0
    return false
  }
  walk(g, dx, dy, dt)
  if (!deferCollection) collect(g)
  return true
}

// Timers the player runs on: time since the start, slow floors, flash, grace and pulse.
export function advanceClocks(g: Scene, dt: number) {
  g.elapsed += dt
  g.slow -= dt
  for (const timer of timers) {
    g[timer] -= dt
    if (g[timer] <= 0 && g.powerSources) delete g.powerSources[timer]
  }
  g.flash -= dt
  g.grace -= dt
  g.pulse -= dt
  advanceMotion(g, dt)
}

// Puts the player back at a cell on the ground floor, with no stride or jump left over.
export function respawn(g: Scene, n: number) {
  g.z = 0
  g.p = pos(n)
  g.motion = newMotion()
  g.stride = g.pulse = g.grace = 0
  g.moving = g.quiet = false
}

// Moves the player and, unless previewing, records the footsteps, traces and contacts.
export function walk(
  g: Scene,
  dx: number,
  dy: number,
  dt: number,
  preview = false,
) {
  const motion = modifyMotion(g, dx, dy, dt, preview)
  const p = g.p,
    step = (dt * walkSpeed(g)) / Math.max(1, Math.hypot(dx, dy))
  const before = { ...p }
  if (dx) g.facing = Math.sign(dx)
  displacePlayer(g, motion.x * step, motion.y * step)
  if (!preview) {
    footsteps(g, distance(before, p), dt)
    leaveTraces(g, before)
    contact(g, before)
  }
}

// Moves the player in small steps so that it never enters a wall or barrier.
export function displacePlayer(g: Scene, dx: number, dy: number) {
  const p = g.p
  const clear = (x: number, y: number) => {
    for (let i = -0.24; i <= 0.24; i += 0.48)
      for (let j = -0.24; j <= 0.24; j += 0.48) {
        const n = cell(x + i, y + j)
        if (g.floor.tiles[n] !== Tile.empty || blocked(g, g.z, n, g))
          return false
      }
    return true
  }
  // Keep fast belts, frame stalls and water impulses inside the same collision envelope.
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
  dx = Math.max(-W, Math.min(W, dx))
  dy = Math.max(-H, Math.min(H, dy))
  const count = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.22)
  for (let i = 0; i < count; i++) {
    if (dx && clear(p.x + dx / count, p.y)) p.x += dx / count
    if (dy && clear(p.x, p.y + dy / count)) p.y += dy / count
  }
}

// A slow walk is quiet. Each full stride wakes the neighbourhood and alerts owners in earshot.
function footsteps(g: Scene, travel: number, dt: number) {
  g.moving = travel > 0.00001
  g.quiet = g.moving && travel / dt < 2.6
  if (!g.moving || g.quiet || g.silence > 0 || g.grace > 0) {
    g.stride = 0
    return
  }
  g.stride += travel
  if (g.stride < 1.15) return
  g.stride -= 1.15
  g.pulse = 0.3
  g.sound('step')
  wakeDog(g, g.z, at(g.p), settings(g).range)
  for (const o of g.owners) listen(g, o)
}

function listen(g: Scene, o: Owner) {
  if (o.slip > 0 || g.z !== o.ez || o.hunt > 0 || o.notice > 0) return
  const boost = activePower(g.powerSources, 'speed').effect
  const hearing =
    g.hearing + (g.speed > 0 && 'hearing' in boost ? boost.hearing : 0)
  if (distance(o.enemy, g.p) > hearing) return
  // Sound travels through doorways. A wall lengthens the route.
  const source = at(g.p),
    route = paths(g.floor.tiles, source)
  let n = at(o.enemy)
  for (let i = 0; i < Math.floor(hearing) && n !== source; i++) n = route[n]
  if (n !== source) return
  alert(o, source)
}
