// Owner patrols: routes between floors, sight and decoys, alerts and chases.
import type { HouseState, Scene } from './house-state.ts'
import { grant } from './achievements.ts'
import {
  asleep,
  award,
  intervention,
  pace,
  profile,
  rest,
  track,
} from './behavior.ts'
import { at, cell, distance, paths, pos, W, H } from './grid.ts'
import type { Floor } from './floor.ts'
import { MessageId } from './feedback.ts'
import { blocked } from './barriers.ts'
import { sheltered } from './device-geometry.ts'
import type { Owner } from './owner.ts'
import { modeFor } from './rules.ts'
import { slipSeconds } from './interactions.ts'
import { canSee, castRay } from './sight.ts'

// Advances one owner by dt. `draw` is the seeded generator of the player it
// works for, so both players of a duo keep their own random sequence.
export function patrolOwner(
  g: Scene,
  o: Owner,
  dt: number,
  players: Scene[],
  draw: (limit: number) => number,
) {
  o.slip -= dt
  if (o.slip > 0 || rest(g, o, dt)) return
  const fun = g.floors[o.ez].fun
  if (triggerSlip(g, o, at(o.enemy))) {
    g.feats.traps++
    o.slip = slipSeconds
    o.notice = 0
    o.hunt = 0
    o.heard = 0
    intervention(g, o, dt, false, players)
    grant(g, 'slip', 0, g.feats.traps)
    if (g.z === o.ez) {
      g.notify(MessageId.slip)
      g.sound('bonus')
    }
    return
  }
  const seen = canSee(g, o)
  if (!seen) o.notice = 0
  if (intervention(g, o, dt, seen, players)) return
  if (!seen && o.hunt <= 0 && fun.decoy >= 0 && !profile(o.kind).ignoresDecoy) {
    const toy = pos(fun.decoy)
    const angle = Math.atan2(toy.y - o.enemy.y, toy.x - o.enemy.x)
    const dist = distance(o.enemy, toy)
    if (
      Math.cos(o.angle - angle) > Math.cos(g.beam) &&
      castRay(g, o, angle) >= dist
    ) {
      o.target = fun.decoy
      o.goalZ = o.ez
      o.heard = g.items.toy.seconds
      fun.decoy = -1
    }
  }
  o.notice = seen ? o.notice + dt : 0
  if (seen && (o.hunt > 0 || o.notice >= 0.7 - g.alertness * 0.52)) {
    if (o.hunt <= 0) g.sound('alert')
    o.heard = 0
    o.hunt = 3
    o.goalZ = g.z
    o.target = at(g.p)
  }
  const factor = pace(g, o, dt)
  track(g, o, seen)
  if (o.notice > 0 && o.hunt <= 0) return
  const map = g.floors[o.ez]
  if (
    !profile(o.kind).searchesFloors &&
    o.heard <= 0 &&
    o.goalZ !== g.z &&
    (o.hunt <= 0 || at(o.enemy) === o.target)
  ) {
    o.goalZ = g.z
    o.target = cell(13, 12)
  }
  const dest = destinationOf(o, map)
  if (o.destination !== dest) {
    o.route = paths(map.tiles, dest)
    o.destination = dest
  }
  const here = at(o.enemy)
  if (o.waypoint < 0) o.waypoint = o.route![here]
  // Automatic gates are not player tricks. The handyman waits like other owners.
  if (blocked(g, o.ez, o.waypoint)) return
  if (
    fun.closed &&
    [fun.door, fun.mate].some((n) => n === here || n === o.waypoint)
  )
    return
  const q = pos(o.waypoint),
    len = distance(o.enemy, q)
  if (len < 0.025) {
    o.enemy = q
    o.waypoint = -1
    if (here !== dest) return
    if (o.goalZ !== o.ez) {
      const up = o.goalZ > o.ez
      o.ez += up ? 1 : -1
      o.enemy = pos(up ? g.floors[o.ez].down : g.floors[o.ez].up)
      o.destination = -1
    } else if (!seen) {
      // A detective without clues tours all floors, regardless of player location.
      if (profile(o.kind).searchesFloors && g.floors.length > 1) {
        o.goalZ = (o.ez + 1) % g.floors.length
        o.target = cell(13, 12)
      } else {
        do {
          o.target = draw(W * H)
        } while (map.tiles[o.target])
      }
      o.hunt = 0
    }
    return
  }
  o.angle = Math.atan2(q.y - o.enemy.y, q.x - o.enemy.x)
  const patrol = 1.55 + g.alertness * 1.53
  let speed = patrol
  if (o.hunt > 0) {
    const percent = g.round
      ? g.rules.chasePercent
      : modeFor(g.rules, g.mode).chasePercent
    speed = ((patrol + 1.12) * percent) / 100
  }
  const move = Math.min(len, dt * speed * factor)
  o.enemy.x += Math.cos(o.angle) * move
  o.enemy.y += Math.sin(o.angle) * move
}

// The player who patrols an owner: the one who sees it, or the nearer one when
// both do. Out of sight, an owner follows the other player on its floor.
export function patrolTarget(
  g: Scene,
  other: Scene | undefined,
  o: Owner,
): Scene {
  if (!other) return g
  const followOther =
    (canSee(other, o) &&
      (!canSee(g, o) || distance(other.p, o.enemy) < distance(g.p, o.enemy))) ||
    (!canSee(g, o) && other.z === o.ez && g.z !== o.ez)
  return followOther ? other : g
}

// An owner that is close enough, awake and on the player's floor catches them.
export function caughtBy(g: Scene) {
  return (
    !g.hidden &&
    !g.motion.jump &&
    !sheltered(g) &&
    g.ghost <= 0 &&
    g.grace <= 0 &&
    g.owners.some(
      (o) =>
        !asleep(o) &&
        o.slip <= 0 &&
        o.ez === g.z &&
        distance(g.p, o.enemy) < 0.68,
    )
  )
}

// Owners that fled out of sight pay their escape reward once. A chase that
// ends with nobody caught counts as one escape for the house.
export function settleEscapes(
  g: Scene,
  other: Scene | undefined,
  fleeing: boolean,
) {
  for (const o of g.owners) {
    if (!o.special.escaped || o.hunt > 0 || o.special.phase === 'track')
      continue
    o.special.escaped = false
    if (!caughtBy(g) && !(other && caughtBy(other))) {
      award(g, profile(o.kind).trails ? 'noTracks' : 'outRun')
      if (profile(o.kind).trails && (g.motion.floured || other?.motion.floured))
        award(g, 'flour')
    }
    if (profile(o.kind).trails) {
      g.motion.floured = false
      if (other) other.motion.floured = false
    }
  }
  if (
    fleeing &&
    !g.owners.some((o) => o.hunt > 0) &&
    !caughtBy(g) &&
    !(other && caughtBy(other))
  )
    g.feats.escapes++
}

// An owner on its own floor walks to its target. Otherwise it heads for the stairs to its goal floor.
function destinationOf(o: Owner, map: Floor) {
  if (o.goalZ === o.ez) return o.target
  return o.goalZ > o.ez ? map.up : map.down
}


// An owner that steps on a puddle or peel slips, once per puddle and owner.
export function triggerSlip(
  g: Pick<HouseState, 'floors' | 'owners'>,
  owner: Owner,
  n: number,
) {
  const floor = g.floors[owner.ez]
  const f = floor.fun
  if (floor.peels.delete(n)) return true
  if (f.puddle !== n) return false
  const bit = 1 << g.owners.indexOf(owner)
  if (f.victims & bit) return false
  f.victims |= bit
  return true
}
