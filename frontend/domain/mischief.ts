import { Action, type ActionId, type Interaction } from './actions.ts'
import type { Game } from './game.ts'
import { alert, wakeDog } from './behavior.ts'

// Saves store the mission index. Keep this order stable.
export const missions = [
  'mission.coins',
  'mission.hides',
  'mission.tricks',
  'mission.trap',
] as const
export const daily = (time: number) =>
  Math.floor(time / 86400000) % missions.length
export function newFeats() {
  return { hides: 0, escapes: 0, traps: 0, tricks: 0, treasures: 0, mission: 0 }
}
export type Feats = ReturnType<typeof newFeats>
export function goals(f: Feats, score: number) {
  const keys: string[] = []
  if ([score >= 10, f.hides >= 2, f.tricks >= 3, f.traps >= 1][f.mission])
    keys.push('daily')
  if (f.hides >= 2) keys.push('sneak')
  if (f.escapes >= 1) keys.push('escape')
  if (f.tricks >= 3) keys.push('joker')
  if (f.treasures >= 1) keys.push('secret')
  return keys
}

// Choose among unused squares without consuming the generator's random stream.
export function props(
  free: number[],
  doors: number[],
  width: number,
  secret: boolean,
  seed: number,
) {
  const take = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return free.splice(seed % free.length, 1)[0]
  }
  const door = doors[seed % doors.length]
  const mate = [1, -1, width, -width]
    .map((d) => door + d)
    .find((n) => doors.includes(n))!
  const tv = take()
  const alarm = take()
  // Keep the 1.6.0 draw order so existing seeds still place every other prop correctly.
  take()
  return {
    tv,
    alarm,
    box: take(),
    toy: take(),
    soap: take(),
    gold: secret ? take() : -1,
    door,
    mate,
    screen: 0,
    ring: 0,
    closed: 0,
    decoy: -1,
    puddle: -1,
    bubbles: 0,
    victims: 0,
  }
}
export type Props = ReturnType<typeof props>

export function trick(g: Game, n: number): Interaction {
  const f = g.floor.fun
  if (n === f.gold) return Action.takeTreasure
  if ((n === f.tv || g.floor.tvSpots.includes(n)) && !f.screen)
    return Action.turnOnTv
  if (n === f.alarm && !f.ring) return Action.setAlarm
  if (n === f.box) return Action.wearBox
  if (n === f.soap && !g.kit.soap) return Action.takeSoap
  if (n === f.toy && !g.kit.toy) return Action.takeToy
  if ((n === f.door || n === f.mate) && !f.closed) return Action.closeDoor
  return ''
}

export function drop(g: Game, n: number): Interaction {
  const f = g.floor.fun
  if (n === f.decoy || n === f.puddle || g.floor.peels.has(n)) return ''
  if (g.kit.toy && f.decoy < 0) return Action.dropToy
  if (g.kit.soap && f.puddle < 0) return Action.spreadSoap
  return ''
}

function attract(g: Game, z: number, n: number) {
  wakeDog(g, z, n, 6)
  for (const o of g.owners) if (o.ez === z) alert(o, n)
}

export function perform(g: Game, n: number, what: ActionId) {
  const f = g.floor.fun
  switch (what) {
    case Action.turnOnTv:
      f.screen = 6
      attract(g, g.z, g.floor.tvSpots[0] ?? f.tv)
      break
    case Action.setAlarm:
      f.ring = 3
      break
    case Action.closeDoor:
      f.closed = 2.5
      break
    case Action.wearBox:
      g.kit.box = true
      break
    case Action.leaveBox:
      g.kit.box = false
      return true
    case Action.takeSoap:
      g.kit.soap = true
      f.soap = -1
      return true
    case Action.takeToy:
      g.kit.toy = true
      f.toy = -1
      return true
    case Action.dropToy:
      g.kit.toy = false
      f.decoy = n
      break
    case Action.spreadSoap:
      g.kit.soap = false
      f.puddle = n
      f.victims = 0
      f.bubbles = 8
      break
    case Action.takeTreasure:
      f.gold = -1
      g.feats.treasures++
      g.bonusCoins += 10
      g.onReward('treasure', 10)
      return true
    default:
      return false
  }
  g.feats.tricks++
  return true
}

// Called once per house tick, even when two players are on separate floors.
export function advanceProps(g: Game, dt: number) {
  for (const [z, floor] of g.floors.entries()) {
    const f = floor.fun
    if (f.ring && f.ring <= dt) {
      attract(g, z, f.alarm)
      if (z === g.z) g.sound('bonus')
    }
    for (const k of ['ring', 'screen', 'closed', 'bubbles'] as const)
      if (f[k]) f[k] = Math.max(0, f[k] - dt)
    if (!f.bubbles) f.puddle = -1
  }
}

export function soaped(g: Game, owner: Game['owners'][number], n: number) {
  const f = g.floors[owner.ez].fun
  if (f.puddle !== n) return false
  const bit = 1 << g.owners.indexOf(owner)
  if (f.victims & bit) return false
  f.victims |= bit
  return true
}
