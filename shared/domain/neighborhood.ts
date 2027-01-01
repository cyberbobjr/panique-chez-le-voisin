// The district around the player's house: the tracker dog, the clue trails it
// follows and the awards of the house. Owners and the dog read these through
// the types below; the rules that act on them live in behavior.ts.
import { residents } from './catalog.generated.ts'
import type { Point } from './grid.ts'
import { attributes } from './neighbors.ts'

export const behavior = {
  ...attributes,
  trailLimit: 18,
  alert: 2.2,
}

type Resident = (typeof residents)[keyof typeof residents]
export type Dog = {
  p: Point
  z: number
  angle: number
  phase: Extract<Resident, { role: 'tracker' }>['phases'][number]
  left: number
  cooldown: number
  target: number
  waypoint: number
  trail: number
}
export type Trace = {
  x: number
  y: number
  z: number
  id: number
  left: number
  life: number
  flour?: boolean
}
export type DogSites = { treat: number; spawn: number; bed: number }

export function newNeighborhood() {
  return {
    dog: null as Dog | null,
    tracks: [] as Trace[],
    scents: [] as Trace[],
    treat: -1,
    awards: [] as string[],
    serial: 0,
  }
}
export type Neighborhood = ReturnType<typeof newNeighborhood>
