import type { Layout } from './layout.ts'
import { objects, props, traps } from './catalog.generated.ts'
import type { Game } from './game.ts'

// A variant occupies the same physical slot on every floor, so carried items
// retain their rules upstairs. No additional draw from the layout stream.
function bySlot<T extends { id: string; slot: number }, K extends string>(
  entries: T[],
  key: (e: T) => K,
) {
  const groups = new Map<K, T[]>()
  for (const entry of entries) {
    const slot = key(entry)
    const list = groups.get(slot) ?? []
    list.push(entry)
    groups.set(slot, list)
  }
  return (seed: number, limit: number) =>
    Object.fromEntries(
      [...groups].map(([key, entries]) => {
        const list = entries.filter((item) => item.slot < limit)
        return [key, list[(seed >>> 0) % list.length]]
      }),
    )
}
const chooseProps = bySlot(Object.values(props), (e) => e.effect)
const chooseTraps = bySlot(Object.values(traps), (e) => e.source)
const chooseObjects = bySlot(Object.values(objects), (e) => e.effect)
type Slots<
  E extends Record<string, { id: string }>,
  K extends keyof E[keyof E],
> = {
  [S in E[keyof E][K] & string]: Extract<E[keyof E], Record<K, S>>
}
export function interactions(seed: number, limits: Layout) {
  return {
    ...(chooseProps(seed, limits.props) as Slots<typeof props, 'effect'>),
    ...(chooseTraps(seed, limits.traps) as Slots<typeof traps, 'source'>),
    ...(chooseObjects(seed, limits.objects) as Slots<typeof objects, 'effect'>),
  }
}
export const slipSeconds = 2.5
export type Interactions = ReturnType<typeof interactions>
export type Repair = Exclude<
  (
    (typeof props)[keyof typeof props] | (typeof traps)[keyof typeof traps]
  )['repair'],
  false
>
export function repairable(items: Interactions, job: Repair) {
  return Object.values(items).some(
    (item) => 'repair' in item && item.repair === job,
  )
}

export function triggerSlip(g: Game, owner: Game['owners'][number], n: number) {
  const floor = g.floors[owner.ez]
  const f = floor.fun
  if (floor.peels.delete(n)) return true
  if (f.puddle !== n) return false
  const bit = 1 << g.owners.indexOf(owner)
  if (f.victims & bit) return false
  f.victims |= bit
  return true
}
