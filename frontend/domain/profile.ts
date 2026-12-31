import { kinds, type Kind } from './neighbors.ts'

// Stable indices for the collection, saved games and duo frames.
export const animals = [
  { name: 'Raton laveur', price: 0 },
  { name: 'Souris', price: 10 },
  { name: 'Singe', price: 20 },
  { name: 'Renard', price: 30 },
  { name: 'Lapin', price: 40 },
  { name: 'Panda', price: 50 },
]
export const costumes = [
  { name: 'Classique', price: 0 },
  { name: 'Ninja', price: 10 },
  { name: 'Couronne', price: 25 },
  { name: 'Casquette', price: 40 },
  { name: 'Pilote', price: 60 },
  { name: 'Chef', price: 15 },
  { name: 'Grenouille', price: 25 },
  { name: 'Explorateur', price: 35 },
  { name: 'DJ', price: 45 },
  { name: 'Dino', price: 55 },
  { name: 'Astronaute', price: 75 },
]
export const themes = [
  '🏡 Villa',
  '🤖 Maison des robots',
  '🏰 Château',
  '🐠 Aquarium',
]
export const awards = [
  ['coin', 'Premier butin', 'Ramasse ta première pièce.'],
  ['hide', 'Cache-cache', 'Utilise une cachette.'],
  ['vent', 'Petit courant d’air', 'Traverse un conduit.'],
  ['slip', 'Patinage surprise', 'Fais glisser un propriétaire.'],
  ['chest', 'As des clés', 'Ouvre un coffre-fort.'],
  ['night', 'Oiseau de nuit', 'Ramasse 10 pièces dans une maison de nuit.'],
  ['clear', 'Sans en laisser une', 'Ramasse toutes les pièces d’une maison.'],
  ['challenge', 'Triplé', 'Termine la troisième maison du Défi.'],
  ['sneak', 'Ni vu ni connu', 'Cache-toi deux fois dans une maison.'],
  ['escape', 'Insaisissable', 'Sème tes poursuivants.'],
  ['joker', 'Farceur', 'Fais trois bêtises dans une maison.'],
  ['secret', 'Pépite', 'Trouve le trésor d’une maison secrète.'],
  [
    'tiptoe',
    'Sur la pointe des pieds',
    'Passe près du dormeur sans le réveiller.',
  ],
  ['noTracks', 'Sans laisser de traces', 'Sème le détective.'],
  ['outRun', 'À bout de souffle', 'Échappe au sprint du sportif.'],
  ['unseen', 'Pas vu, pas pris', 'Quitte ta cachette avant son inspection.'],
  [
    'worksite',
    'En plein chantier',
    'Prends une pièce pendant que le bricoleur désamorce un piège.',
  ],
  ['goodDog', 'Bon toutou', 'Donne une friandise au chien.'],
  ['district', 'Tout le quartier', 'Rencontre tous les personnages.'],
  ['pair', 'Sacré duo', 'Gagne face à deux voisins différents.'],
]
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
  theme = 0
  night = false
  constructor(raw?: string | null) {
    if (!raw) return
    try {
      const data = JSON.parse(raw)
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
      if (Number.isInteger(data.theme) && themes[data.theme])
        this.theme = data.theme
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
    } catch {}
  }
  get completeAlbum() {
    return kinds.every((kind) => this.album[kind].met > 0)
  }
  private unlock(i: number, catalog: typeof costumes, owned: number[]) {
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
