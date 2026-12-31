import type { Game } from './game.ts'
import type { Rules } from './rules.ts'

export const bounds = {
  density: [1, 3],
  speed: [50, 150],
  range: [3, 7],
  cycle: [4, 12],
  slide: [10, 60],
  jet: [10, 70],
  sticky: [40, 90],
  steps: [2, 12],
  delay: [8, 90],
  warning: [3, 8],
  rest: [8, 90],
  duration: [6, 25],
  reward: [1, 5],
}
export type HouseSettings = Record<keyof typeof bounds, number> & {
  from: number
  weights: number[]
  events: number[]
}
export const fields = Object.keys(bounds) as Array<keyof typeof bounds>

function preset(from: number, level: number, events: number[]): HouseSettings {
  return {
    from,
    weights: [1, 1, 1, 1, 1, 1],
    events,
    density: level,
    speed: 50 + level * 20,
    range: 3 + level,
    cycle: 10 - level,
    slide: 10 + level * 10,
    jet: 10 + level * 10,
    sticky: 90 - level * 10,
    steps: 2 + level * 2,
    delay: 24 - level * 3,
    warning: 4,
    rest: 26 - level * 3,
    duration: 12,
    reward: 1,
  }
}
// First four rows: Easy, Normal, Hard, Surprises. Then increasing Challenge tiers.
export const presets = [
  preset(0, 1, [0, 0, 0, 0, 0]),
  preset(0, 2, [0, 0, 0, 0, 0]),
  preset(0, 3, [0, 0, 0, 0, 0]),
  preset(0, 2, [1, 1, 1, 1, 1]),
  preset(1, 1, [0, 0, 0, 0, 0]),
  preset(3, 2, [0, 1, 0, 0, 1]),
  preset(5, 2, [1, 1, 0, 1, 1]),
  preset(8, 3, [1, 1, 1, 1, 1]),
]
export function validSettings(rows: HouseSettings[]) {
  const valid = (v: number, lo: number, hi: number) =>
    Number.isInteger(v) && v >= lo && v <= hi
  const list = (a: number[], length: number, max: number) =>
    Array.isArray(a) &&
    a.length === length &&
    Array.from(a).every((x) => valid(x, 0, max))
  return (
    Array.isArray(rows) &&
    rows.length === presets.length &&
    Array.from(rows).every(
      (r, i) =>
        !!r &&
        Object.keys(r).length === fields.length + 3 &&
        (i < 5
          ? r.from === presets[i].from
          : valid(r.from, rows[i - 1].from + 1, 9999)) &&
        list(r.weights, 6, 100) &&
        r.weights.some(Boolean) &&
        list(r.events, 5, i < 3 ? 0 : 1) &&
        fields.every((k) => valid(r[k], bounds[k][0], bounds[k][1])),
    )
  )
}

function tier(rules: Rules, round: number) {
  const rows = rules.houses ?? presets
  for (let i = rows.length - 1; i > 4; i--)
    if (round >= rows[i].from) return rows[i]
  return rows[4]
}
export function settings(g: Game) {
  return g.round
    ? tier(g.rules, g.round)
    : (g.rules.houses ?? presets)[g.mode === 4 ? 3 : g.mode]
}
export function chooseTheme(
  rules: Rules,
  mode: number,
  requested: number,
  seed: number,
  last = -1,
) {
  if (requested !== 6) return requested
  const { weights } = (rules.houses ?? presets)[
    mode === 3 ? 4 : mode === 4 ? 3 : mode
  ]
  return weighted(weights, last, seed)
}
export function rotateTheme(
  rules: Rules,
  last: number,
  seed: number,
  round: number,
) {
  const { weights } = tier(rules, round)
  // Equal weights tour all six environments before repeating.
  const order = [0, 1, 4, 5, 2, 3]
  if (weights.every((w) => w === weights[0]))
    return order[(order.indexOf(last) + 1) % 6]
  return weighted(weights, last, seed ^ round)
}
function weighted(weights: number[], last: number, seed: number) {
  const sum = weights.reduce((n, w, i) => n + (i === last ? 0 : w), 0)
  if (!sum) return last
  let ticket = ((Math.imul(seed, 0x9e3779b9) >>> 0) / 4294967296) * sum
  return weights.findIndex((w, i) => i !== last && (ticket -= w) < 0)
}
