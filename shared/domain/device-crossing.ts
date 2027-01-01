import { award } from './behavior.ts'
import { isInterior, last } from './device-geometry.ts'
import type { Mechanism } from './mechanism.ts'
import type { Scene } from './house-state.ts'
import type { SpecOf } from './device-types.ts'
import type { DeviceEffect } from './device-traits.ts'

// Entry and exit are recorded only for actual movement. Teleports and
// floor changes clear the attempt and never count as a crossing.
export function tunnelCross(
  g: Scene,
  m: Mechanism,
  spec: SpecOf<'tunnel'>,
  before: number,
  n: number,
) {
  const r = g.motion
  if (n === m.n || n === last(m)) {
    if (r.crossing === m.n && r.entry !== n && isInterior(m, before)) {
      award(g, 'fish')
      g.sound(spec.sound)
    }
    r.crossing = m.n
    r.entry = n
  } else if (!isInterior(m, n)) r.crossing = -1
}

export type LineHooks<E extends DeviceEffect> = {
  enter?: (g: Scene, m: Mechanism, spec: SpecOf<E>, n: number) => void
  leave?: (g: Scene, m: Mechanism, spec: SpecOf<E>, n: number) => void
}

// A line device is entered on its anchor square and left from a square
// next to it. `leave` runs only when the walker moved on to a different square.
export function crossLine<E extends DeviceEffect>(
  g: Scene,
  m: Mechanism,
  spec: SpecOf<E>,
  before: number,
  n: number,
  hooks: LineHooks<E>,
) {
  const r = g.motion
  if (n === m.n) {
    if (before !== n) {
      r.entry = before
      r.crossing = n
      r.noisy = false
    }
    hooks.enter?.(g, m, spec, n)
  } else if (before === m.n && r.crossing === m.n) {
    if (r.entry !== n) hooks.leave?.(g, m, spec, n)
    r.crossing = -1
  }
}
