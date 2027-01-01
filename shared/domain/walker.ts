// The player's body in a house: where it stands, how it walks and the short
// timers that mark its state. Movement and device rules depend on this slice,
// not on the whole Game.
import type { Point } from './grid.ts'

export function newMotion() {
  return {
    vx: 0,
    vy: 0,
    bump: 0,
    immunity: 0,
    sticky: 0,
    chocolate: false,
    flour: 0,
    floured: false,
    jet: 0,
    jump: 0,
    from: -1,
    to: -1,
    entry: -1,
    crossing: -1,
    noisy: false,
    scan: -1,
    spotted: false,
    patch: -1,
  }
}
export type Motion = ReturnType<typeof newMotion>

export interface Walker {
  p: Point
  z: number
  hidden: boolean
  moving: boolean
  quiet: boolean
  stride: number
  grace: number
  ghost: number
  silence: number
  pulse: number
  motion: Motion
}
