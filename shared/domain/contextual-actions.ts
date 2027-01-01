// The contextual action button: what the player can do where they stand, and
// what happens when the button is pressed.
import type { Scene } from './house-state.ts'
import { Action, type Interaction } from './actions.ts'
import { grant } from './achievements.ts'
import { canFeed, feed, leaving, profile } from './behavior.ts'
import { at, distance, isHidingTile, neighbors, pos } from './grid.ts'
import { MessageId } from './feedback.ts'
import {
  mechanicAction,
  mechanicInteraction,
  resetCrossing,
} from './mechanics.ts'
import { drop, perform, propSound, trick } from './mischief.ts'
import { canSee } from './sight.ts'

// Nearest cell that can hide the player, or -1 when none is next to them.
export function nearbySpot(g: Scene) {
  const n = at(g.p)
  return (
    neighbors.map((d) => n + d).find((k) => isHidingTile(g.floor.tiles[k])) ??
    -1
  )
}

// The action offered now, by priority. An empty string means nothing to do.
export function interactionAt(g: Scene): Interaction {
  if (g.motion.jump > 0) return ''
  if (g.hidden) return Action.leaveHiding
  if (g.kit.box) return Action[g.items.box.release]
  const n = at(g.p)
  const mechanic = mechanicInteraction(g, n)
  if (mechanic) return mechanic
  if (g.z < g.difficulty && distance(g.p, pos(g.floor.up)) < 1.15)
    return Action.goUp
  if (g.z > 0 && distance(g.p, pos(g.floor.down)) < 1.15) return Action.goDown
  if (g.floor.vents.some((n) => distance(g.p, pos(n)) < 0.8))
    return Action.useVent
  if (canFeed(g)) return Action.feedDog
  const special = trick(g, n)
  if (special) return special
  if (nearbySpot(g) >= 0) return Action.hide
  const { closed, door, mate } = g.floor.fun
  if (!closed && neighbors.some((d) => n + d === door || n + d === mate))
    return Action[g.items.door.use]
  const item = drop(g, n)
  if (item) return item
  if (g.bananas && !g.floor.peels.has(at(g.p)))
    return Action[g.items.banana.use]
  return ''
}

// Runs the action offered at the player's position.
export function performAction(g: Scene) {
  if (g.result) return
  const what = interactionAt(g)
  if (!what) return
  if (mechanicAction(g, what)) return
  if (perform(g, at(g.p), what)) {
    if (what === Action.takeTreasure) g.notify(`object.${g.items.treasure.id}`)
    g.sound(propSound(g, what))
    return
  }
  if (what === Action.feedDog) {
    feed(g)
    g.notify(MessageId.thanks)
  } else if (what === Action.useVent) {
    resetCrossing(g)
    const [a, b] = g.floor.vents
    g.p = pos(distance(g.p, pos(a)) < 0.8 ? b : a)
    g.grace = 0.9
    g.pulse = 0
    g.stride = 0
    g.notify(`object.${g.items.vent.id}`)
    grant(g, 'vent')
  } else if (what === Action.dropPeel) {
    g.floor.peels.add(at(g.p))
    g.bananas--
    g.notify(MessageId.placed)
  } else if (what === Action.hide || what === Action.leaveHiding) {
    if (!g.hidden && g.owners.some((o) => o.hunt > 0 && canSee(g, o))) {
      g.notify(MessageId.seen)
      return
    }
    if (g.hidden) leaving(g)
    g.hidingSpot = g.hidden ? -1 : nearbySpot(g)
    g.hidden = !g.hidden
    if (g.hidden) {
      g.feats.hides++
      grant(g, 'hide', 0, g.feats.hides)
    }
    if (!g.hidden) g.grace = 0.6
  } else if (what === Action.goUp || what === Action.goDown) {
    const up = what === Action.goUp
    for (const o of g.owners) {
      if (o.ez !== g.z) continue
      if (profile(o.kind).followsStairs && canSee(g, o)) {
        o.goalZ = g.z + (up ? 1 : -1)
        o.target = up ? g.floor.up : g.floor.down
        o.special.trail = g.neighborhood.serial
        o.special.phase = 'idle'
      }
      o.heard = 0
    }
    g.pulse = 0
    g.stride = 0
    resetCrossing(g)
    g.z += up ? 1 : -1
    g.p = pos(up ? g.floor.down : g.floor.up)
    g.grace = 1.2
    g.notify(g.z ? MessageId.floor : MessageId.ground)
  }
  g.sound('action')
}
