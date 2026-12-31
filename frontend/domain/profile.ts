import { kinds, type Kind } from './neighbors.ts'

// Stable indices for the collection, saved games and duo frames.
export const animals = [
  { name: 'animal.raccoon', price: 0 },
  { name: 'animal.mouse', price: 10 },
  { name: 'animal.monkey', price: 20 },
  { name: 'animal.fox', price: 30 },
  { name: 'animal.rabbit', price: 40 },
  { name: 'animal.panda', price: 50 },
] as const
export const costumes = [
  { name: 'costume.classic', price: 0 },
  { name: 'costume.ninja', price: 10 },
  { name: 'costume.crown', price: 25 },
  { name: 'costume.cap', price: 40 },
  { name: 'costume.pilot', price: 60 },
  { name: 'costume.chef', price: 15 },
  { name: 'costume.frog', price: 25 },
  { name: 'costume.explorer', price: 35 },
  { name: 'costume.dj', price: 45 },
  { name: 'costume.dino', price: 55 },
  { name: 'costume.astronaut', price: 75 },
] as const
export const themes = [
  'theme.villa',
  'theme.robots',
  'theme.castle',
  'theme.aquarium',
  'theme.bakery',
  'theme.toys',
] as const
// Only concrete themes count for exploration. The last preference is a draw.
export const themeChoices = [...themes, 'theme.auto'] as const

const awardIds = [
  'coin',
  'hide',
  'vent',
  'slip',
  'chest',
  'night',
  'clear',
  'challenge',
  'sneak',
  'escape',
  'joker',
  'secret',
  'tiptoe',
  'noTracks',
  'outRun',
  'unseen',
  'worksite',
  'goodDog',
  'district',
  'pair',
  'quietFloor',
  'sleepDog',
  'laser',
  'royal',
  'armor',
  'fish',
  'chocolate',
  'flour',
  'train',
  'jump',
  'stars',
  'pockets',
  'birthday',
  'explorer',
  'surprise',
] as const
export const awards = awardIds.map(
  (id) => [id, `award.${id}`, `award.tip.${id}`] as const,
)

export class Profile {
  album = Object.fromEntries(
    kinds.map((kind) => [kind, { met: 0, won: 0 }]),
  ) as Record<Kind, { met: number; won: number }>
  previous: Kind[] = []
  coins = 0
  animals = [0]
  animal = 0
  owned = [0]
  equipped = 0
  unlocked: string[] = []
  visited: number[] = []
  duelUpdated: Record<string, number> = {}
  duelReceipts: Record<string, number> = {}
  receipts: Record<string, number> = {}
  theme = 0
  night = false
  #readable = true
  get readable() {
    return this.#readable
  }
  constructor(raw?: string | null) {
    if (raw == null) return
    try {
      const data = JSON.parse(raw)
      if (
        !data ||
        typeof data !== 'object' ||
        Array.isArray(data) ||
        ['owned', 'animals', 'unlocked', 'visited', 'previous'].some(
          (key) => key in data && !Array.isArray(data[key]),
        ) ||
        ('coins' in data &&
          (!Number.isSafeInteger(data.coins) || data.coins < 0))
      )
        throw Error('Invalid collection')
      if (Number.isSafeInteger(data.coins) && data.coins >= 0)
        this.coins = data.coins
      if (Array.isArray(data.animals)) {
        this.animals = animals.flatMap((_, i) =>
          i === 0 || data.animals.includes(i) ? [i] : [],
        )
        if (this.animals.includes(data.animal)) this.animal = data.animal
      }
      this.owned = costumes.flatMap((_, i) =>
        i === 0 || data.owned?.includes(i) ? [i] : [],
      )
      if (this.owned.includes(data.equipped)) this.equipped = data.equipped
      this.unlocked = awards
        .map(([key]) => key)
        .filter((key) => data.unlocked?.includes(key))
      if (Number.isInteger(data.theme) && themeChoices[data.theme])
        this.theme = data.theme
      if (Array.isArray(data.visited))
        this.visited = [...new Set<number>(data.visited)].filter(
          (id) => Number.isInteger(id) && id >= 0 && id < themes.length,
        )
      if (data.duelReceipts && typeof data.duelReceipts === 'object')
        this.duelReceipts = Object.fromEntries(
          Object.entries<number>(data.duelReceipts).filter(
            ([id, value]) =>
              /^[a-f0-9-]{36}:[01]$/.test(id) &&
              Number.isSafeInteger(value) &&
              value > 0,
          ),
        )
      for (const id of Object.keys(this.duelReceipts)) {
        const updated = data.duelUpdated?.[id]
        if (Number.isSafeInteger(updated)) this.duelUpdated[id] = updated
      }
      if (
        data.receipts &&
        typeof data.receipts === 'object' &&
        !Array.isArray(data.receipts)
      )
        this.receipts = Object.fromEntries(
          Object.entries<number>(data.receipts)
            .filter(
              ([id, value]) =>
                /^\d+-\d+-\d+$/.test(id) &&
                Number.isSafeInteger(value) &&
                value > 0,
            )
            .slice(-16),
        )
      this.night = data.night === true
      for (const kind of kinds) {
        const stats = data.album?.[kind]
        if (
          stats &&
          Number.isSafeInteger(stats.met) &&
          Number.isSafeInteger(stats.won) &&
          stats.won >= 0 &&
          stats.met >= stats.won
        )
          this.album[kind] = { met: stats.met, won: stats.won }
      }
      if (Array.isArray(data.previous))
        this.previous = kinds.filter((k) => data.previous.includes(k))
    } catch {
      this.#readable = false
    }
  }
  get completeAlbum() {
    return kinds.every((kind) => this.album[kind].met > 0)
  }
  private unlock(
    i: number,
    catalog: readonly { price: number }[],
    owned: number[],
  ) {
    const item = catalog[i]
    if (!Number.isInteger(i) || !item) return false
    if (!owned.includes(i)) {
      if (this.coins < item.price) return false
      this.coins -= item.price
      owned.push(i)
    }
    return true
  }
  chooseAnimal(i: number) {
    if (!this.unlock(i, animals, this.animals)) return false
    this.animal = i
    return true
  }
  equip(i: number) {
    if (!this.unlock(i, costumes, this.owned)) return false
    this.equipped = i
    return true
  }
  reward(event: string, amount: number) {
    this.coins += amount
    const badge = awards.find(([key]) => key === event)
    if (!badge || this.unlocked.includes(event)) return ''
    this.unlocked.push(event)
    return badge[1]
  }
}
