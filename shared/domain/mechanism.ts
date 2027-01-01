// A device placed on a floor. Its kind decides what it does (device-rules) and
// how it is placed (device-traits); this module holds only the saved state.
import type { devices } from './catalog.generated.ts'
import type { Point } from './grid.ts'

export type Device = keyof typeof devices
export type Mechanism = {
  kind: Device
  n: number
  cells: number[]
  p: Point
  angle: number
  phase: (typeof devices)[Device]['phases'][number]
  t: number
  pulse: number
  temporary?: boolean
  trips?: number
}
