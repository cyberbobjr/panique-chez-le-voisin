// Who hears a sound. Owners within earshot turn toward it, and the tracker dog
// wakes when the noise reaches its floor within the radius.
import type { Owner } from './owner.ts'
import type { Player } from './player.ts'
import type { HouseState } from './house-state.ts'
import { pos } from './grid.ts'
import { nearby } from './floor.ts'
import { attribute } from './neighbors.ts'
import { behavior } from './neighborhood.ts'

// The listener's floor and cues, and the house the sound travels through.
export type Listening = Pick<Player, 'z' | 'sound'> &
  Pick<HouseState, 'floors' | 'neighborhood'>

export function alert(o: Owner, source: number, z = o.ez) {
  if (o.hunt > 0 || o.notice > 0 || o.slip > 0) return
  const s = o.special
  if (s.phase === 'sleep') {
    s.phase = 'wake'
    s.left = attribute(o.kind, 'wake')
  }
  o.heard = behavior.alert
  o.goalZ = z
  o.target = source
}

export function wakeDog(
  g: Listening,
  z: number,
  source: number,
  radius: number,
) {
  const dog = g.neighborhood.dog
  if (
    dog?.phase !== 'sleep' ||
    dog.z !== z ||
    !nearby(g.floors[z], dog.p, radius)(pos(source))
  )
    return
  dog.phase = 'wake'
  dog.left = behavior.wake
  dog.target = source
  dog.trail = g.neighborhood.serial
  if (g.z === z) g.sound('wake')
}
