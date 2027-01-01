import { species, outfits, badges } from './catalog.generated.ts'
import { automatic, playable, isChoice, isHouse } from './houses.ts'
import { kinds, type Kind } from './neighbors.ts'

export const animals = Object.values(species).map(({ id, price }) => ({
  name: `animal.${id}` as const,
  price,
}))
export const costumes = Object.values(outfits).map(({ id, price }) => ({
  name: `costume.${id}` as const,
  price,
}))
export const themes = playable.map((h) => `theme.${h.id}` as const)
export const themeChoices: ((typeof themes)[number] | 'theme.auto')[] = [
  ...themes,
]
themeChoices.splice(automatic, 0, 'theme.auto')
export const awards = Object.values(badges).map(
  ({ id }) => [id, `award.${id}`, `award.tip.${id}`] as const,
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
      if (isChoice(data.theme)) this.theme = data.theme
      if (Array.isArray(data.visited))
        this.visited = [...new Set<number>(data.visited)].filter((id) =>
          isHouse(id),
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
      // Keep the unreadable copy: the repository refuses to overwrite it.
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
