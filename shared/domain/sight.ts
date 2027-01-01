// Line of sight for owners: the player is seen inside a cone and beyond no wall.
import type { Scene } from './house-state.ts'
import { asleep } from './behavior.ts'
import { distance, W } from './grid.ts'
import { opaque } from './mechanics.ts'
import { sheltered } from './device-geometry.ts'
import type { Owner } from './owner.ts'

export function canSee(g: Scene, o: Owner) {
  if (
    asleep(o) ||
    o.ez !== g.z ||
    sheltered(g) ||
    g.motion.jump > 0 ||
    g.ghost > 0 ||
    g.grace > 0 ||
    g.hidden
  )
    return false
  const a = Math.atan2(g.p.y - o.enemy.y, g.p.x - o.enemy.x),
    dist = distance(g.p, o.enemy)
  return (
    dist < g.sight &&
    (!g.kit.box || dist < g.items.box.visible) &&
    (o.hunt > 0 || Math.cos(o.angle - a) > Math.cos(g.beam)) &&
    castRay(g, o, a, dist) >= dist
  )
}

// Ray along an angle, in radians.
export function castRay(
  g: Scene,
  o: Pick<Owner, 'ez' | 'enemy'>,
  a: number,
  limit = g.sight,
) {
  return castDistance(g, o, Math.cos(a), Math.sin(a), limit)
}

// Step between tile boundaries, using the same occlusion for sight and display.
export function castDistance(
  g: Scene,
  o: Pick<Owner, 'ez' | 'enemy'>,
  dx: number,
  dy: number,
  limit = g.sight,
) {
  const tiles = g.floors[o.ez].tiles,
    { x, y } = o.enemy
  const ix = Math.floor(x),
    iy = Math.floor(y)
  const stepX = dx < 0 ? -1 : 1,
    stepY = dy < 0 ? -W : W
  const tx = dx === 0 ? Infinity : Math.abs(1 / dx),
    ty = dy === 0 ? Infinity : Math.abs(1 / dy)
  let nx = (dx < 0 ? x - ix : ix + 1 - x) * tx,
    ny = (dy < 0 ? y - iy : iy + 1 - y) * ty
  let index = iy * W + ix
  while (Math.min(nx, ny) < limit) {
    if (nx < ny) {
      index += stepX
      if (tiles[index] || opaque(g, o.ez, index)) return nx
      nx += tx
    } else {
      index += stepY
      if (tiles[index] || opaque(g, o.ez, index)) return ny
      ny += ty
    }
  }
  return limit
}
