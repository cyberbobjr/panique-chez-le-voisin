import type { Floor } from './floor.ts'
import { distance, pos } from './grid.ts'

// The values and legacy draw order are part of existing save files.
export const Power = {
  speed: '⚡',
  disguise: '🕶️',
  magnet: '🧲',
  clock: '⏰',
  feather: '🪶',
} as const
const { speed, disguise, magnet, clock, feather } = Power
export type PowerId = (typeof Power)[keyof typeof Power]
export type Pickup = 'coin' | PowerId
export const powerIds: readonly PowerId[] = [
  speed,
  disguise,
  magnet,
  clock,
  feather,
]

// Prefer patience and remote collection around timed crossings. Avoid
// speed boosts on wet tiles and webs on floors already slowing movement.
const supplies = [
  { powers: [disguise, speed, clock], web: true, extras: 5 }, // villa
  { powers: [disguise, clock], web: false, extras: 4 }, // robots
  { powers: [speed, clock, disguise], web: true, extras: 5 }, // castle
  { powers: [magnet, clock], web: false, extras: 4 }, // aquarium
  { powers: [speed, magnet, disguise], web: false, extras: 5 }, // bakery
  { powers: [clock, magnet], web: false, extras: 4 }, // toys
] as const

export function eventLimit(generator: number, theme: number, density: number) {
  if (generator < 3) return 6
  return Math.max(3, supplies[theme].extras - (density === 3 ? 1 : 0))
}

// Thin only the optional slots after the legacy draws. Keep every coin,
// the feather, the geometry and the random stream for later floors.
export function balanceSupplies(
  f: Floor,
  theme: number,
  difficulty: number,
  z: number,
) {
  const { powers, web } = supplies[theme]
  const slots: number[] = []
  const kept: number[] = []
  for (const [n, item] of f.items) {
    if (item === feather) kept.push(n)
    else if (item !== 'coin') {
      slots.push(n)
      f.items.delete(n)
    }
  }
  const separation = (n: number) =>
    Math.min(...kept.map((m) => distance(pos(m), pos(n))))
  const count = Math.min(powers.length, 3 - difficulty)
  for (let i = 0; i < count; i++) {
    const n = slots.reduce((a, b) => (separation(a) >= separation(b) ? a : b))
    slots.splice(slots.indexOf(n), 1)
    f.items.set(n, powers[(z + i) % powers.length])
    kept.push(n)
  }
  const trap = web ? [...f.webs].find((n) => separation(n) > 1.5) : undefined
  f.webs.clear()
  if (trap !== undefined) f.webs.add(trap)
}
