import { milestones } from './achievements.ts'
import { missions as dailies } from './catalog.generated.ts'
import { Action, type ActionId, type Interaction } from './actions.ts'
import type { HouseState, Scene } from './house-state.ts'
import { alert, wakeDog } from './hearing.ts'
import type { Feats } from './feats.ts'

// Saves store the mission index. Keep this order stable.
const objectives = Object.values(dailies)
export const missions = objectives.map((e) => `mission.${e.id}` as const)

export const daily = (time: number) =>
  Math.floor(time / 86400000) % missions.length
export function goals(f: Feats, score: number) {
  const keys: string[] = []
  const counts = { ...f, score }
  const objective = objectives[f.mission]
  if (objective && counts[objective.signal] >= objective.threshold)
    keys.push('daily')
  for (const entry of milestones)
    if (counts[entry.signal] >= entry.threshold) keys.push(entry.id)
  return keys
}


export function trick(g: Scene, n: number): Interaction {
  const f = g.floor.fun
  if (n === f.gold) return Action.takeTreasure
  if ((n === f.tv || g.floor.tvSpots.includes(n)) && !f.screen)
    return Action[g.items.tv.use]
  if (n === f.alarm && !f.ring) return Action[g.items.alarm.use]
  if (n === f.box) return Action[g.items.box.use]
  for (const item of [g.items.soap, g.items.toy]) {
    const key = item.inventory
    if (n === f[key] && !g.kit[key]) return Action[item.pickup]
  }
  if ((n === f.door || n === f.mate) && !f.closed)
    return Action[g.items.door.use]
  return ''
}

export function drop(g: Scene, n: number): Interaction {
  const f = g.floor.fun
  if (n === f.decoy || n === f.puddle || g.floor.peels.has(n)) return ''
  if (g.kit.toy && f.decoy < 0) return Action[g.items.toy.use]
  if (g.kit.soap && f.puddle < 0) return Action[g.items.soap.use]
  return ''
}

function attract(g: Scene, z: number, n: number, radius: number) {
  wakeDog(g, z, n, radius)
  for (const o of g.owners) if (o.ez === z) alert(o, n)
}

export function propSound(
  g: Pick<HouseState, 'items'>,
  what: ActionId,
) {
  for (const item of Object.values(g.items)) {
    if (!('sound' in item)) continue
    if (
      what === Action[item.use] ||
      ('pickup' in item && what === Action[item.pickup]) ||
      ('release' in item && what === Action[item.release])
    )
      return item.sound
  }
  return 'action'
}

export function perform(g: Scene, n: number, what: ActionId) {
  const f = g.floor.fun
  for (const item of [g.items.soap, g.items.toy]) {
    if (what === Action[item.pickup]) {
      g.kit[item.inventory] = true
      f[item.inventory] = -1
      return true
    }
    if (what === Action[item.use]) g.kit[item.inventory] = false
  }
  switch (what) {
    case Action.turnOnTv:
      f.screen = g.items.tv.seconds
      attract(g, g.z, g.floor.tvSpots[0] ?? f.tv, g.items.tv.wake)
      break
    case Action.setAlarm:
      f.ring = g.items.alarm.seconds
      break
    case Action.closeDoor:
      f.closed = g.items.door.seconds
      break
    case Action.wearBox:
      g.kit.box = true
      break
    case Action.leaveBox:
      g.kit.box = false
      return true
    case Action.dropToy:
      f.decoy = n
      break
    case Action.spreadSoap:
      f.puddle = n
      f.victims = 0
      f.bubbles = g.items.soap.lifetime
      break
    case Action.takeTreasure:
      f.gold = -1
      g.feats.treasures++
      g.bonusCoins += g.items.treasure.reward
      g.onReward('treasure', g.items.treasure.reward)
      return true
    default:
      return false
  }
  g.feats.tricks++
  return true
}

// Called once per house tick, even when two players are on separate floors.
export function advanceProps(g: Scene, dt: number) {
  for (const [z, floor] of g.floors.entries()) {
    const f = floor.fun
    if (f.ring && f.ring <= dt) {
      attract(g, z, f.alarm, g.items.alarm.wake)
      if (z === g.z) g.sound('bonus')
    }
    for (const k of ['ring', 'screen', 'closed', 'bubbles'] as const)
      if (f[k]) f[k] = Math.max(0, f[k] - dt)
    if (!f.bubbles) f.puddle = -1
  }
}
