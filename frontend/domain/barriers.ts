import { devices } from './catalog.generated.ts'
import type { Game } from './game.ts'
import type { Mechanism } from './placement.ts'
export function barrier(m: Mechanism, n: number) {
  return (
    m.phase === 'active' &&
    (devices[m.kind].effect === 'train'
      ? m.n === n
      : (devices[m.kind].effect === 'gate' ||
          devices[m.kind].effect === 'bridge') &&
        m.cells.includes(n))
  )
}

export function blocked(g: Game, z: number, n: number, mover?: Game) {
  for (const m of g.mechanisms[z]) if (barrier(m, n)) return true
  return (
    (g !== mover && g.z === z && g.motion.jump > 0 && g.motion.to === n) ||
    (g.peer !== mover &&
      g.peer?.z === z &&
      g.peer.motion.jump > 0 &&
      g.peer.motion.to === n)
  )
}
