import type { residents } from './catalog.generated.ts'
import type { Kind } from './neighbors.ts'
import type { Repair } from './interactions.ts'
import { pos, cell, type Point } from './grid.ts'

type Resident = (typeof residents)[keyof typeof residents]
type Phase = 'idle' | Extract<Resident, { role: 'owner' }>['phases'][number]
export type Job = '' | Repair

// The patrol state of one owner. Rules in behavior.ts change it, saves keep it.
export function newSpecial() {
  return {
    phase: 'idle' as Phase,
    left: 0,
    cooldown: 0,
    focus: -1,
    job: '' as Job,
    trail: 0,
    escaped: false,
  }
}
export type Special = ReturnType<typeof newSpecial>

export class Owner {
  kind: Kind = 'classic'
  special = newSpecial()
  enemy: Point
  angle: number
  target: number
  ez = 0
  goalZ = 0
  hunt = 0
  notice = 0
  heard = 0
  route?: Int16Array
  destination = -1
  waypoint = -1
  slip = 0
  second: boolean
  constructor(second = false) {
    this.second = second
    this.enemy = pos(cell(second ? 23 : 2, 2))
    this.angle = second ? Math.PI : 0
    this.target = cell(second ? 2 : 23, 2)
  }
}
