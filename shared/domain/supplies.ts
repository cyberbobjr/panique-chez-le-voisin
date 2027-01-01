import { powers, objects } from './catalog.generated.ts'
import { house } from './houses.ts'
import { distance, pos } from './grid.ts'

// Wire tokens are independent of artwork. The first four slots belong to
// generators 1–3, even when additional variants join themed pools.
export type PowerName = keyof typeof powers
type Definition = (typeof powers)[PowerName]
export type PowerId = Definition['token']
export type Pickup = 'coin' | PowerId
export const Power = Object.fromEntries(
  Object.values(powers).map((p) => [p.id, p.token]),
) as {
  [K in PowerName]: (typeof powers)[K]['token']
}
const tokens = new Map(Object.values(powers).map((p) => [p.token, p]))
export const powerIds = [...tokens.keys()]
export const legacyDraw = powerIds.slice(0, 4)
export const coinsPerFloor = objects.coin.count

export function powerFor(token: PowerId) {
  const entry = tokens.get(token)
  if (!entry) throw Error('Unknown power')
  return entry
}
type Timed = Extract<Definition, { effect: { timer: string } }>
export type Timer = Timed['effect']['timer']
export type Sources = Partial<Record<Timer, PowerName>>
const base = new Map<Timer, Timed>()
for (const p of Object.values(powers)) {
  if ('timer' in p.effect && !base.has(p.effect.timer))
    base.set(p.effect.timer, p as Timed)
}
export const timers = [...base.keys()]
export function activePower(sources: Sources | undefined, timer: Timer) {
  const id = sources?.[timer]
  return id ? powers[id] : base.get(timer)!
}

export function eventLimit(generator: number, theme: number, density: number) {
  if (generator < 3) return 6
  return Math.max(3, house(theme).extras - (density === 3 ? 1 : 0))
}

// Thin only the optional slots after the legacy draws. Keep every coin,
// the feather, the geometry and the random stream for later floors.
// The pickups and traps of one floor. floor.ts depends on this file.
export function balanceSupplies(
  f: { items: Map<number, Pickup>; webs: Set<number> },
  theme: number,
  difficulty: number,
  z: number,
  limit: number,
  gap: number,
  seed: number,
) {
  const { powers: pool, web } = house(theme)
  const ordered = pool.filter((id) => powers[id].slot < limit)
  // Extra entries can exceed the number of floors. Vary only the start
  // of extended pools, keeping floor rotation and legacy draws unchanged.
  const offset = ordered.length > 3 ? (seed >>> 0) % ordered.length : 0
  const slots: number[] = []
  const kept: number[] = []
  for (const [n, item] of f.items) {
    if (item === Power.feather) kept.push(n)
    else if (item !== 'coin') {
      slots.push(n)
      f.items.delete(n)
    }
  }
  const separation = (n: number) =>
    Math.min(...kept.map((m) => distance(pos(m), pos(n))))
  const count = Math.min(ordered.length, 3 - difficulty)
  for (let i = 0; i < count; i++) {
    const n = slots.reduce((a, b) => (separation(a) >= separation(b) ? a : b))
    slots.splice(slots.indexOf(n), 1)
    f.items.set(n, Power[ordered[(offset + z + i) % ordered.length]])
    kept.push(n)
  }
  const trap = web ? [...f.webs].find((n) => separation(n) > gap) : undefined
  f.webs.clear()
  if (trap !== undefined) f.webs.add(trap)
}
