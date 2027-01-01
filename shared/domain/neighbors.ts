import { residents } from './catalog.generated.ts'
import { GameMode } from './modes.ts'

const entries = Object.values(residents)
export type Kind = keyof typeof residents
export const kinds = entries.map((e) => e.id)
export const tracker = entries.find((e) => e.role === 'tracker')!
export const fast = (id: Kind) => residents[id].fast
export const personality = (id: Kind) => residents[id].behavior

// The first implementation of a behavior owns its shared dashboard controls.
type Keys<T> = T extends unknown ? keyof T : never
type TimingKey = Keys<(typeof entries)[number]['timing']>
const originals = entries.filter(
  (e, i) => entries.findIndex((other) => other.behavior === e.behavior) === i,
)
type Attribute = Keys<(typeof entries)[number]['tuning']>
export const attributes = Object.assign(
  {},
  ...originals.map((e) => e.tuning),
) as Record<Attribute, number>
export function attribute(id: Kind, key: Attribute) {
  const values: Partial<typeof attributes> = residents[id].tuning
  return values[key] ?? attributes[key]
}
const controls = Object.assign({}, ...originals.map((e) => e.timing)) as Record<
  TimingKey,
  readonly [number, number, number]
>
type Key = keyof typeof controls
const controlKeys = Object.keys(controls) as Key[]
export const limits = Object.fromEntries(
  controlKeys.map((k) => [k, controls[k].slice(1)]),
) as Record<Key, number[]>
export type Balance = {
  weights: number[][]
  from: number[]
  seconds: Record<Key, number>
}
const modes = ['easy', 'normal', 'hard', 'challenge'] as const
export const standard: Balance = {
  weights: modes.map((mode) => entries.map((e) => e.weights[mode])),
  from: entries.map((e) => e.from),
  seconds: Object.fromEntries(
    controlKeys.map((k) => [k, controls[k][0]]),
  ) as Balance['seconds'],
}
// The rows of the rules that timing and casting read.
type BalanceRules = { neighbors?: Balance }
export const timing = (rules: BalanceRules) =>
  (rules.neighbors ?? standard).seconds
export function ownerTiming(rules: BalanceRules, id: Kind, key: Key) {
  const values: Partial<typeof controls> = residents[id].timing
  return (
    rules.neighbors?.seconds[key] ?? values[key]?.[0] ?? standard.seconds[key]
  )
}

export function validBalance(b: Balance) {
  const validRow = (r: number[], min: number, max: number) =>
    Array.isArray(r) &&
    Array.isArray(b.from) &&
    r.length === b.from.length &&
    r.length >= 7 &&
    r.length <= kinds.length &&
    Array.from(r).every(
      (_, i) => Number.isInteger(r[i]) && r[i] >= min && r[i] <= max,
    )
  return (
    !!b &&
    Object.keys(b).length === 3 &&
    validRow(b.from, 1, 9999) &&
    Array.isArray(b.weights) &&
    b.weights.length === 4 &&
    Array.from(b.weights).every(
      (row, mode) =>
        validRow(row, 0, 100) &&
        row.some(
          (w, i) =>
            w > 0 &&
            i !== tracker.slot &&
            (mode !== GameMode.Challenge || b.from[i] === 1),
        ),
    ) &&
    !!b.seconds &&
    Object.keys(b.seconds).length === Object.keys(limits).length &&
    (Object.keys(limits) as Array<keyof typeof limits>).every((key) => {
      const value = b.seconds[key]
      const [min, max] = limits[key]
      return (
        Number.isFinite(value) &&
        Number.isInteger(value * 10) &&
        value >= min &&
        value <= max
      )
    })
  )
}

export function cast(
  rules: BalanceRules,
  difficulty: number,
  round: number,
  seed: number,
  count: number,
  previous: Kind[] = [],
) {
  const { weights, from } = rules.neighbors ?? standard
  const row = weights[round ? 3 : difficulty].map((w, i) =>
    round && round < from[i] ? 0 : w,
  )
  // Separate stream, mixed even for adjacent seeds. Never consume a floor draw.
  let state = seed ^ Math.imul(round + 1, 0x9e3779b9)
  function random() {
    state = (state + 0x6d2b79f5) | 0
    let x = Math.imul(state ^ (state >>> 15), 1 | state)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
  const available = kinds.filter((k, i) => k !== tracker.id && row[i] > 0)
  const result: Kind[] = []
  const dog =
    count <= 2 &&
    random() * 100 < row[tracker.slot] &&
    !previous.includes(tracker.id)
  const weight = (k: Kind) =>
    row[residents[k].slot] * (previous.includes(k) ? 0.18 : 1)
  for (let i = 0; i < count; i++) {
    // Only one fast pursuer in a pair. With the dog, prefer slower owners.
    const distinct = available.filter((k) => !result.includes(k))
    const pool = distinct.length ? distinct : available
    const gentle = pool.filter((k) => !fast(k))
    const options = gentle.length && (dog || result.some(fast)) ? gentle : pool
    let draw = random() * options.reduce((total, k) => total + weight(k), 0)
    result.push(options.find((k) => (draw -= weight(k)) < 0) ?? options[0])
  }
  if (dog) result.push(tracker.id)
  return result
}
