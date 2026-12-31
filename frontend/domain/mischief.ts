import type { Game } from './game.ts'
import { alert } from './behavior.ts'

export const missions = [
  'Ramasse 10 pièces',
  'Cache-toi 2 fois',
  'Fais 3 bêtises',
  'Piège un voisin',
]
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

export function trick(g: Game, n: number) {
  const f = g.floor.fun
  if (n === f.gold) return 'Trésor'
  if ((n === f.tv || g.floor.tvSpots.includes(n)) && !f.screen)
    return 'Allumer la TV'
  if (n === f.alarm && !f.ring) return 'Régler le réveil'
  if (n === f.box) return 'Se déguiser'
  if (n === f.soap && !g.kit.soap) return 'Prendre le savon'
  if (n === f.toy && !g.kit.toy) return 'Prendre la peluche'
  if ((n === f.door || n === f.mate) && !f.closed) return 'Fermer'
  return ''
}

export function drop(g: Game, n: number) {
  const f = g.floor.fun
  if (n === f.decoy || n === f.puddle || g.floor.peels.has(n)) return ''
  if (g.kit.toy && f.decoy < 0) return 'Poser la peluche'
  if (g.kit.soap && f.puddle < 0) return 'Savonner'
  return ''
}

function attract(g: Game, z: number, n: number) {
  for (const o of g.owners) if (o.ez === z) alert(o, n)
}

export function perform(g: Game, n: number, what: string) {
  const f = g.floor.fun
  switch (what) {
    case 'Allumer la TV':
      f.screen = 6
      attract(g, g.z, g.floor.tvSpots[0] ?? f.tv)
      break
    case 'Régler le réveil':
      f.ring = 3
      break
    case 'Fermer':
      f.closed = 2.5
      break
    case 'Se déguiser':
      g.kit.box = true
      break
    case 'Quitter le carton':
      g.kit.box = false
      return true
    case 'Prendre le savon':
      g.kit.soap = true
      f.soap = -1
      return true
    case 'Prendre la peluche':
      g.kit.toy = true
      f.toy = -1
      return true
    case 'Poser la peluche':
      g.kit.toy = false
      f.decoy = n
      break
    case 'Savonner':
      g.kit.soap = false
      f.puddle = n
      f.victims = 0
      f.bubbles = 8
      break
    case 'Trésor':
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
