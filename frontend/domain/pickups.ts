import type { Game } from './game.ts'
import { at, distance, pos, type Point } from './grid.ts'
import type { Pickup } from './supplies.ts'

export type Claim = 'coin' | 'power' | 'event' | 'floor'
export type Decide = (kind: Claim, target: Point) => number

function atFeet(g: Game) {
  const f = g.floor
  const n = at(g.p)
  if (g.z === 0 && g.neighborhood.treat === n) {
    g.kit.treat = true
    g.neighborhood.treat = -1
    g.notify('Friandise !')
    g.sound('bonus')
  }
  if (f.key === n) {
    f.key = -1
    g.notify('Clé trouvée !')
    g.sound('bonus')
  }
  if (f.chest === n && !f.unlocked) {
    if (f.key === -1) {
      f.unlocked = true
      g.bonusCoins += 5
      g.notify('+5 boutique !')
      g.sound('win')
      g.onReward('chest', 5)
    } else g.notify('Cherche la clé !')
  }
  if (f.banana === n) {
    f.banana = -1
    g.bananas++
    g.notify('Banane !')
    g.sound('bonus')
  }
  if (f.webs.delete(n)) {
    g.slow = 2
    g.notify('Ça colle !')
  }
}

// Simultaneous contacts on the same square consume an object only once.
function onFloor(a: Game, b?: Game, decide?: Decide) {
  if (!b || !decide) return atFeet(a)
  const n = at(a.p),
    m = at(b.p),
    f = a.floor
  if (n !== m) {
    // Unlock the chest even if its key is found on this same tick.
    if (m === f.key) {
      atFeet(b)
      atFeet(a)
    } else {
      atFeet(a)
      atFeet(b)
    }
  } else if (
    n === f.banana ||
    n === f.key ||
    (n === f.chest && !f.unlocked) ||
    f.webs.has(n) ||
    (!a.z && n === a.neighborhood.treat)
  ) {
    atFeet(decide('floor', pos(n)) ? b : a)
  }
}

function reaches(g: Game, p: Point, item: Pickup) {
  return distance(g.p, p) <= (g.magnet > 0 && item === 'coin' ? 2.4 : 0.68)
}

// Solo and cooperation collect immediately. Duel waits for both moves before
// resolving contacts on a shared floor, including overlapping magnet ranges.
export function collect(g: Game, rival?: Game, decide?: Decide) {
  onFloor(g, rival, decide)
  for (const [n, item] of g.floor.items) {
    const target = pos(n)
    const here = reaches(g, target, item)
    const there = rival && reaches(rival, target, item)
    if (!here && !there) continue
    const winner =
      there && (!here || decide?.(item === 'coin' ? 'coin' : 'power', target))
        ? rival
        : g
    g.floor.items.delete(n)
    winner.receive(item)
  }
}
