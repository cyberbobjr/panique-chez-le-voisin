import { validBalance, type Balance } from './neighbors.ts'
import { validSettings, type HouseSettings } from './settings.ts'
import { GameMode } from './modes.ts'
export type Stage = { from: number; owners: number; seconds: number }
export type ModeRules = {
  owners: number
  seconds: number
  chasePercent: number
}
export const duelLimits = {
  seconds: [15, 1800],
  respawn: [1, 30],
  immunity: [1, 30],
  reconnect: [1, 60],
} as const
export type DuelSettings = Record<keyof typeof duelLimits, number>
export const duelFields = Object.keys(duelLimits) as (keyof DuelSettings)[]
const defaultDuel: DuelSettings = Object.freeze({
  seconds: 180,
  respawn: 5,
  immunity: 3,
  reconnect: 60,
})

export type Rules = {
  chasePercent: number
  stages: Stage[]
  modes?: ModeRules[]
  neighbors?: Balance
  houses?: HouseSettings[]
  surprises?: ModeRules
  duel?: DuelSettings
}

// Keep older rules readable without adding fields to an existing save.
export function duelSettings(rules: Rules): DuelSettings {
  return rules.duel ?? defaultDuel
}

export function validDuelSettings(value: unknown): value is DuelSettings {
  const d = value as DuelSettings
  return (
    !!d &&
    typeof d === 'object' &&
    !Array.isArray(d) &&
    Object.keys(d).length === duelFields.length &&
    duelFields.every((key) => {
      const [min, max] = duelLimits[key]
      return Object.hasOwn(d, key) && between(d[key], min, max)
    }) &&
    d.respawn + d.immunity < d.seconds
  )
}

// Saves and cached settings from 1.4 and earlier only have the shared chase speed.
export function modeFor(rules: Rules, difficulty: number): ModeRules {
  if (difficulty === GameMode.Surprises)
    return rules.surprises ?? modeFor(rules, GameMode.Normal)
  return (
    rules.modes?.[difficulty] ?? {
      owners: 1,
      seconds: 180,
      chasePercent: rules.chasePercent,
    }
  )
}

export const defaults: Rules = {
  chasePercent: 100,
  stages: [
    { from: 1, owners: 1, seconds: 180 },
    { from: 11, owners: 2, seconds: 180 },
  ],
}

export function between(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
}

export function validRules(value: unknown): value is Rules {
  const r = value as Rules
  return (
    !!r &&
    Object.keys(r).length ===
      2 + Number(r.modes !== undefined) + Number(r.neighbors !== undefined) +
        Number(r.houses !== undefined) + Number(r.surprises !== undefined) +
        Number(r.duel !== undefined) &&
    (r.duel === undefined || validDuelSettings(r.duel)) &&
    (r.houses === undefined || validSettings(r.houses)) &&
    (r.surprises === undefined || (
      !!r.surprises && Object.keys(r.surprises).length === 3 &&
      between(r.surprises.owners, 1, 8) &&
      between(r.surprises.seconds, 15, 1800) &&
      between(r.surprises.chasePercent, 25, 200)
    )) &&
    (r.neighbors === undefined || validBalance(r.neighbors)) &&
    (r.modes === undefined ||
      (Array.isArray(r.modes) &&
        r.modes.length === 3 &&
        Array.from(r.modes).every(
          (m) =>
            m &&
            Object.keys(m).length === 3 &&
            between(m.owners, 1, 8) &&
            between(m.seconds, 15, 1800) &&
            between(m.chasePercent, 25, 200),
        ))) &&
    between(r.chasePercent, 25, 200) &&
    Array.isArray(r.stages) &&
    between(r.stages.length, 1, 100) &&
    r.stages.every(
      (s, i) =>
        !!s &&
        Object.keys(s).length === 3 &&
        between(s.from, 1, 9999) &&
        (i === 0 ? s.from === 1 : s.from > r.stages[i - 1].from) &&
        between(s.owners, 1, 8) &&
        between(s.seconds, 15, 1800),
    )
  )
}

export function stageFor(rules: Rules, house: number) {
  return rules.stages.reduce(
    (current, s) => (s.from <= house ? s : current),
    rules.stages[0],
  )
}
