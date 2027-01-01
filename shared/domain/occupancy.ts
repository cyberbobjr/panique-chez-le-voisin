import { pos, type Point } from './grid.ts'
import type { HouseState } from './house-state.ts'
import type { Walker } from './walker.ts'

// A square is occupied when a player, the dog or an owner overlaps it.
export function occupied(
  g: Pick<HouseState, 'neighborhood' | 'owners'> &
    Pick<Walker, 'z' | 'p'> & { peer?: Pick<Walker, 'z' | 'p'> },
  z: number,
  n: number,
) {
  const q = pos(n)
  const overlaps = (p: Point) =>
    Math.abs(q.x - p.x) < 0.76 && Math.abs(q.y - p.y) < 0.76
  const dog = g.neighborhood.dog
  return (
    (g.z === z && overlaps(g.p)) ||
    (g.peer?.z === z && overlaps(g.peer.p)) ||
    (dog?.z === z && overlaps(dog.p)) ||
    g.owners.some((o) => o.ez === z && overlaps(o.enemy))
  )
}
