import { traitsOf } from './device-traits.ts'
import type { Mechanism } from './mechanism.ts'
import type { Motion } from './walker.ts'
import type { HouseState } from './house-state.ts'

// What blocking reads: the house's devices and each seat's jump.
type Blocking = Pick<HouseState, 'mechanisms'> & {
  z: number
  motion: Pick<Motion, 'jump' | 'to'>
  peer?: Blocking
}

export function barrier(m: Mechanism, n: number) {
  const closes = traitsOf(m.kind).barrier
  if (m.phase !== 'active' || !closes) return false
  return closes === 'anchor' ? m.n === n : m.cells.includes(n)
}

export function blocked(g: Blocking, z: number, n: number, mover?: Blocking) {
  for (const m of g.mechanisms[z]) if (barrier(m, n)) return true
  return (
    (g !== mover && g.z === z && g.motion.jump > 0 && g.motion.to === n) ||
    (g.peer !== mover &&
      g.peer?.z === z &&
      g.peer.motion.jump > 0 &&
      g.peer.motion.to === n)
  )
}
