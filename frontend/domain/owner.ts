import type { Kind } from './neighbors.ts'
import { newSpecial } from './behavior.ts'
import { pos, cell, type Point } from './grid.ts'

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
