import { cell, type Point } from './grid.ts'
import type { Mechanism } from './mechanism.ts'
import type { Walker } from './walker.ts'
import type { HouseState } from './house-state.ts'
import { traitsOf } from './device-traits.ts'

export const at = (p: Point) => cell(p.x, p.y)
export const last = (m: Mechanism) => m.cells[m.cells.length - 1]

// Cells between the two ends of a device that can be entered from inside.
export function isInterior(m: Mechanism, n: number) {
  return m.n !== n && last(m) !== n && m.cells.includes(n)
}

// The player stands inside an interior device on its floor.
export function sheltered(
  g: Pick<Walker, 'p' | 'z'> & Pick<HouseState, 'mechanisms'>,
) {
  return g.mechanisms[g.z].some(
    (m) => !!traitsOf(m.kind).interior && isInterior(m, at(g.p)),
  )
}
