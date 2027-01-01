import { W, H, pos } from '../../../shared/domain/game'
import type { Game } from '../../../shared/domain/game'
import { S } from './brush'
import { houseArt } from './house-art'
import { events, props, traps } from './catalog.generated.ts'
import type { Paint } from './paint'

// A ringing alarm pulses around its size; reduced motion freezes the pulse.
function alarmScale(ring: number, frozen: boolean, elapsed: number) {
  if (!ring) return 1
  return 1 + 0.14 * Math.sin((frozen ? 0 : elapsed) * 23)
}

export function drawEmblems(p: Paint, g: Game, t: number) {
  const { stamp, reduce } = p
  for (let col = 1; col < W - 1; col += 5) {
    const bob = reduce.matches ? 0 : Math.round(2 * Math.sin(t * 3 + col))
    stamp(houseArt(g.theme).emblem, (col + 0.5) * S, 19 + bob, 0.8, 0.8)
    if (col !== 11)
      stamp(
        houseArt(g.theme).emblem,
        (col + 0.5) * S,
        H * S - 20 - bob,
        0.8,
        0.8,
      )
  }
}

export function drawEventItems(p: Paint, g: Game, t: number) {
  const { stamp, reduce } = p
  const { kind, phase, items, left, duration } = g.calendar
  if (phase !== 'active') return
  for (const item of items) {
    if (item.z !== g.z || (item.taken && !item.pop)) continue
    const x = ((item.n % W) + 0.5) * S,
      y = (Math.floor(item.n / W) + 0.5) * S
    if (item.taken) {
      const scale = reduce.matches ? 1.8 : 2.4 - item.pop * 2
      stamp('confetti', x, y, scale, scale, Math.min(1, item.pop * 4))
    } else {
      const scale = reduce.matches
        ? 1
        : Math.min(1, 0.45 + left * 2, 0.45 + (duration - left) * 2)
      const bob = reduce.matches ? 0 : Math.round(3 * Math.sin(t * 4 + item.n))
      stamp(events[kind].style, x, y + bob, scale, scale)
    }
  }
}

export function drawPickups(p: Paint, g: Game, t: number) {
  const { stamp, reduce } = p
  for (const [n, item] of g.floor.items) {
    const x = ((n % W) + 0.5) * S,
      y =
        (Math.floor(n / W) + 0.5) * S +
        (reduce.matches ? 0 : 2 * Math.sin(t * 4 + n))
    if (item === 'coin') {
      stamp(
        item,
        x,
        y,
        reduce.matches ? 1 : 0.87 + 0.13 * Math.cos((t + n) * 3),
      )
      if (!reduce.matches && Math.sin((t + n) * 3) > 0.32)
        stamp('sparkle', x + 10, y - 11)
    } else stamp(item, x, y)
  }
}

export function drawTricks(p: Paint, g: Game) {
  const { stamp, reduce } = p
  const f = g.floor.fun
  function put(n: number, sprite: string, scale = 1) {
    if (n < 0) return
    const at = pos(n)
    stamp(sprite, at.x * S, at.y * S, scale, scale)
  }
  if (g.floor.tvSpots.length) {
    put(f.tv, 'remote')
    if (f.screen) {
      const at = pos(g.floor.tiles.indexOf(14))
      stamp(
        'screen',
        (at.x + 0.5) * S,
        at.y * S,
        1,
        0.85 + 0.15 * Math.sin((reduce.matches ? 0 : g.elapsed) * 11),
      )
    }
  } else put(f.tv, f.screen ? 'tvOn' : 'tv')
  put(
    f.alarm,
    props[g.items.alarm.id].sprite,
    alarmScale(f.ring, reduce.matches, g.elapsed),
  )
  put(f.toy, props[g.items.toy.id].sprite)
  put(f.soap, traps[g.items.soap.id].sprite)
  put(f.box, props[g.items.box.id].sprite)
  for (const n of [f.door, f.mate]) put(n, f.closed ? 'shut' : 'open')
  put(f.decoy, props[g.items.toy.id].sprite, 1.22)
  put(f.puddle, 'puddle')
  if (!g.z) put(g.neighborhood.treat, 'biscuit')
  put(f.gold, 'gold')
  if (f.gold >= 0) {
    const at = pos(f.gold)
    stamp(
      'sparkle',
      at.x * S + 13,
      at.y * S - 16 + 4 * Math.sin((reduce.matches ? 0 : g.elapsed) * 5),
    )
  }
}

export function drawNightAndBlackout(p: Paint, g: Game, px: number, py: number) {
  if (g.night) p.stamp('shade', px, py, 5, 5)
  if (
    g.calendar.phase === 'active' &&
    events[g.calendar.kind].style === 'blackout'
  ) {
    const { left, duration } = g.calendar
    p.stamp('outage', px, py, 10, 10, Math.min(1, left, duration - left))
  }
}
