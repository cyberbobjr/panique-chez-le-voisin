import type { Rules } from './rules.ts'

export const kinds = [
  'classic',
  'sleeper',
  'detective',
  'athlete',
  'grandma',
  'handyman',
  'dog',
] as const
export type Kind = (typeof kinds)[number]

export const limits = {
  sleep: [2, 15],
  sprint: [0.5, 2],
  recovery: [2, 10],
  tracks: [1, 10],
  scent: [2, 15],
  inspection: [2, 8],
  repair: [0.5, 3],
}
export type Balance = {
  weights: number[][]
  from: number[]
  seconds: Record<keyof typeof limits, number>
}
// Rows are Easy, Normal, Hard and Challenge. The final column is a
// probability, independent of the relative weights of the human owners.
export const standard: Balance = {
  weights: [
    [60, 40, 0, 0, 0, 0, 0],
    [20, 25, 20, 0, 20, 15, 12],
    [15, 15, 20, 15, 15, 20, 25],
    [20, 20, 15, 15, 15, 15, 22],
  ],
  from: [1, 2, 4, 7, 3, 5, 8],
  seconds: {
    sleep: 5,
    sprint: 1.2,
    recovery: 3,
    tracks: 4,
    scent: 7,
    inspection: 2.5,
    repair: 1.5,
  },
}
export const timing = (rules: Rules) => (rules.neighbors ?? standard).seconds

export function validBalance(b: Balance) {
  const validRow = (r: number[], min: number, max: number) =>
    Array.isArray(r) &&
    r.length === kinds.length &&
    kinds.every((_, i) => Number.isInteger(r[i]) && r[i] >= min && r[i] <= max)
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
            w > 0 && kinds[i] !== 'dog' && (mode !== 3 || b.from[i] === 1),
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
  rules: Rules,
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
  const available = kinds.filter((k, i) => k !== 'dog' && row[i] > 0)
  const result: Kind[] = []
  const dog = count <= 2 && random() * 100 < row[6] && !previous.includes('dog')
  const weight = (k: Kind) =>
    row[kinds.indexOf(k)] * (previous.includes(k) ? 0.18 : 1)
  for (let i = 0; i < count; i++) {
    // Only one fast pursuer in a pair. With the dog, prefer slower owners.
    const distinct = available.filter((k) => !result.includes(k))
    const pool = distinct.length ? distinct : available
    const gentle = pool.filter((k) => k !== 'athlete' && k !== 'detective')
    const options =
      gentle.length &&
      (dog || result.includes('athlete') || result.includes('detective'))
        ? gentle
        : pool
    let draw = random() * options.reduce((total, k) => total + weight(k), 0)
    result.push(options.find((k) => (draw -= weight(k)) < 0) ?? options[0])
  }
  if (dog) result.push('dog')
  return result
}
