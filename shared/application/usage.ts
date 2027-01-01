import { GameMode } from '../domain/modes.ts'

export const usageEvents = [
  'start',
  'resume',
  'win',
  'caught',
  'timeout',
] as const
export type UsageEvent = (typeof usageEvents)[number]
export type UsageCount = { event: UsageEvent; mode: number; total: number }
export type Usage = {
  mode: number
  guest?: true
  event: UsageEvent
}

// Reported codes: 0–3 solo modes, 4–7 co-op modes, 8 solo Surprises, 9 co-op
// Surprises. Duel runs have no code: the ten values are all taken.
export type UsageStyle = 'solo' | 'coop'
export const usageCodes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type UsageCode = (typeof usageCodes)[number]
const usageSlots: readonly { style: UsageStyle; mode: GameMode }[] = [
  { style: 'solo', mode: GameMode.Easy },
  { style: 'solo', mode: GameMode.Normal },
  { style: 'solo', mode: GameMode.Hard },
  { style: 'solo', mode: GameMode.Challenge },
  { style: 'coop', mode: GameMode.Easy },
  { style: 'coop', mode: GameMode.Normal },
  { style: 'coop', mode: GameMode.Hard },
  { style: 'coop', mode: GameMode.Challenge },
  { style: 'solo', mode: GameMode.Surprises },
  { style: 'coop', mode: GameMode.Surprises },
]
export function encodeUsage(style: UsageStyle, mode: GameMode): UsageCode {
  return usageCodes[
    usageSlots.findIndex((s) => s.style === style && s.mode === mode)
  ]
}
export function decodeUsage(
  code: unknown,
): { style: UsageStyle; mode: GameMode } | null {
  if (!usageCodes.includes(code as UsageCode)) return null
  return usageSlots[code as UsageCode]
}
export function countUsage(
  rows: readonly UsageCount[],
  event: UsageEvent,
  mode?: number,
) {
  return rows.reduce(
    (n, r) =>
      n +
      (r.event === event && (mode === undefined || r.mode === mode)
        ? r.total
        : 0),
    0,
  )
}
