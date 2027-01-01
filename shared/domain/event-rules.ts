import { events } from './catalog.generated.ts'
import type { HouseSignal } from './achievements.ts'
import { addDog } from './behavior.ts'
import { traitsOf } from './device-traits.ts'
import { distance, pos } from './grid.ts'
import type { Scene } from './house-state.ts'
import type { Calendar } from './calendar.ts'
import type { Dog } from './neighborhood.ts'
import { addVacuum } from './placement.ts'

// One entry per event effect. Events without an entry fail to compile.
export type EventEffect = (typeof events)[keyof typeof events]['effect']

// `free` lists the squares this floor can still use, `take` draws one.
export type Spawn = {
  g: Scene
  z: number
  players: Scene[]
  free: number[]
  take: () => number
}

export type EventRule = {
  // Floors that receive the event: none, the ground floor or all of them.
  floors: 'none' | 'ground' | 'all'
  excluded?: (g: Scene) => boolean
  darkFinish?: true
  // Collectibles are scattered unless `spawn` places something else.
  // Each one collected is awarded under this signal.
  items?: HouseSignal
  spawn?: (s: Spawn) => void
  cleanup?: (g: Scene, players: Scene[], c: Calendar) => void
}

function spawnDog({ g, players, free, take }: Spawn) {
  if (g.neighborhood.dog || free.length < 2) return
  const gap = (n: number) =>
    Math.min(...players.map((p) => distance(p.p, pos(n))))
  const spawn = free.reduce((best, n) => (gap(n) > gap(best) ? n : best))
  free.splice(free.indexOf(spawn), 1)
  addDog(g)
  const dog = g.neighborhood.dog as Dog | null
  if (dog) dog.p = pos(spawn)
  g.neighborhood.treat = take()
}

function endDog(g: Scene, players: Scene[], c: Calendar) {
  if (c.phase !== 'active') return
  g.neighborhood.dog = null
  g.neighborhood.treat = -1
  g.neighborhood.scents.length = 0
  for (const p of players) p.kit.treat = false
}

function spawnCleaners({ g, z, free, take }: Spawn) {
  const existing = g.mechanisms[z].filter(
    (m) => traitsOf(m.kind).cleaning,
  ).length
  const count =
    Math.min(4, Math.max(3, Math.floor(free.length / 35))) - existing
  for (let i = 0; i < count && free.length; i++) addVacuum(g, z, take())
}

function removeCleaners(g: Scene) {
  for (const list of g.mechanisms)
    for (let i = list.length - 1; i >= 0; i--)
      if (list[i].temporary) list.splice(i, 1)
}

export const eventRules: { [E in EventEffect]: EventRule } = {
  blackout: { floors: 'none', darkFinish: true },
  rain: { floors: 'all', items: 'pockets' },
  dog: {
    floors: 'ground',
    excluded: (g) => !!g.neighborhood.dog,
    spawn: spawnDog,
    cleanup: endDog,
  },
  clean: {
    floors: 'all',
    spawn: spawnCleaners,
    cleanup: (g) => removeCleaners(g),
  },
  party: { floors: 'all', items: 'birthday' },
}
