import { grant } from './achievements.ts'
import type { Scene } from './house-state.ts'
import { at, distance, pos, type Point } from './grid.ts'
import { collecting } from './behavior.ts'
import { activePower, powerFor, type Pickup } from './supplies.ts'

export type Claim = 'coin' | 'power' | 'event' | 'floor'
export type Decide = (kind: Claim, target: Point) => number

function atFeet(g: Scene) {
  const f = g.floor
  const n = at(g.p)
  if (g.z === 0 && g.neighborhood.treat === n) {
    g.kit.treat = true
    g.neighborhood.treat = -1
    g.notify(`object.${g.items.treat.id}`)
    g.sound('bonus')
  }
  if (f.key === n) {
    f.key = -1
    g.notify(`object.${g.items.key.id}`)
    g.sound('bonus')
  }
  if (f.chest === n && !f.unlocked) {
    if (f.key === -1) {
      f.unlocked = true
      g.bonusCoins += g.items.chest.reward
      g.notify(`object.${g.items.chest.id}`)
      g.sound('win')
      grant(g, 'chest', g.items.chest.reward)
    } else g.notify(`object.locked.${g.items.chest.id}`)
  }
  if (f.banana === n) {
    f.banana = -1
    g.bananas++
    g.notify(`trap.${g.items.banana.id}`)
    g.sound('bonus')
  }
  if (f.webs.delete(n)) {
    g.slow = g.items.floor.seconds
    g.notify(`trap.${g.items.floor.id}`)
  }
}

// Simultaneous contacts on the same square consume an object only once.
function onFloor(a: Scene, b?: Scene, decide?: Decide) {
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

function reaches(g: Scene, p: Point, item: Pickup) {
  const effect = activePower(g.powerSources, 'magnet').effect
  return (
    distance(g.p, p) <=
    (g.magnet > 0 && item === 'coin' && 'range' in effect ? effect.range : 0.68)
  )
}

// Solo and cooperation collect immediately. Duel waits for both moves before
// resolving contacts on a shared floor, including overlapping magnet ranges.
export function collect(g: Scene, rival?: Scene, decide?: Decide) {
  onFloor(g, rival, decide)
  for (const [n, item] of g.floor.items) {
    const target = pos(n)
    const here = reaches(g, target, item)
    const there = rival && reaches(rival, target, item)
    if (!here && !there) continue
    const kind = item === 'coin' ? 'coin' : 'power'
    const winner =
      there && (!here || decide?.(kind, target)) ? rival : g
    g.floor.items.delete(n)
    winner.receive(item)
  }
}

export function receivePickup(
  game: Scene,
  item: Pickup,
  resetStride: () => void,
) {
  if (item === 'coin') {
    game.score++
    collecting(game)
    grant(game, 'coin', game.items.coin.reward, game.score)
    if (game.night) grant(game, 'night', 0, game.score)
    game.notify(`object.${game.items.coin.id}`)
  } else {
    const power = powerFor(item)
    const effect = power.effect
    if ('instant' in effect) game.time += power.seconds
    else {
      const { timer } = effect
      game[timer] = power.seconds
      if (power.id !== activePower(undefined, timer).id)
        (game.powerSources ??= {})[timer] = power.id
      else if (game.powerSources) delete game.powerSources[timer]
      if (timer === 'silence') {
        game.pulse = 0
        resetStride()
      }
    }
    game.notify(`power.${power.id}`)
  }
  game.sound(item === 'coin' ? 'coin' : 'bonus')
}
