// Mode numbers are stored in saves, records, duo frames and the API: never renumber them.
export const GameMode = {
  Easy: 0,
  Normal: 1,
  Hard: 2,
  Challenge: 3,
  Surprises: 4,
} as const
export type GameMode = (typeof GameMode)[keyof typeof GameMode]

export type ModeTraits = {
  floors: number
  // Row of the house table used before the challenge tiers.
  houseRow: number
  // Row whose weights pick the theme of an automatic house.
  themeRow: number
  events: boolean
  duel: boolean
  // Shown in the duel lobby; Challenge cannot be a duel.
  duelCoins: number
  duoRecords: boolean
}

export const modeTraits: Readonly<Record<GameMode, ModeTraits>> = {
  [GameMode.Easy]: {
    floors: 1,
    houseRow: 0,
    themeRow: 0,
    events: false,
    duel: true,
    duelCoins: 20,
    duoRecords: false,
  },
  [GameMode.Normal]: {
    floors: 2,
    houseRow: 1,
    themeRow: 1,
    events: false,
    duel: true,
    duelCoins: 40,
    duoRecords: false,
  },
  [GameMode.Hard]: {
    floors: 3,
    houseRow: 2,
    themeRow: 2,
    events: false,
    duel: true,
    duelCoins: 60,
    duoRecords: false,
  },
  [GameMode.Challenge]: {
    floors: 4,
    houseRow: 3,
    themeRow: 4,
    events: true,
    duel: false,
    duelCoins: 0,
    duoRecords: false,
  },
  [GameMode.Surprises]: {
    floors: 2,
    houseRow: 3,
    themeRow: 3,
    events: true,
    duel: true,
    duelCoins: 40,
    duoRecords: true,
  },
}

// The four fixed rows of the balance and house tables, in display order.
export const rowModes = [
  GameMode.Easy,
  GameMode.Normal,
  GameMode.Hard,
  GameMode.Surprises,
] as const

// Unknown numbers have no traits, so callers can reject them without a crash.
export function traitsOf(mode: number): ModeTraits | undefined {
  return Object.values(GameMode).includes(mode as GameMode)
    ? modeTraits[mode as GameMode]
    : undefined
}
