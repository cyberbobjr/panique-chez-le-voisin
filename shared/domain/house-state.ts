// The state the players of one house share: generated floors, patrols, the
// district, the calendar and the features found. Each player keeps its own
// seat (player.ts); a Scene is one player seated in this house.
import type { Calendar } from './calendar.ts'
import type { Feats } from './feats.ts'
import type { Floor } from './floor.ts'
import type { Interactions } from './interactions.ts'
import type { Layout } from './layout.ts'
import type { Mechanism } from './mechanism.ts'
import type { Owner } from './owner.ts'
import type { DogSites, Neighborhood } from './neighborhood.ts'
import type { Player } from './player.ts'
import type { Rules } from './rules.ts'

export interface HouseState {
  readonly seed: number
  readonly mode: number
  readonly round: number
  readonly difficulty: number
  readonly generator: number
  readonly rules: Rules
  readonly layout: Layout
  readonly items: Interactions
  readonly secret: boolean
  readonly dogSites: DogSites
  theme: number
  floors: Floor[]
  owners: Owner[]
  mechanisms: Mechanism[][]
  calendar: Calendar
  neighborhood: Neighborhood
  feats: Feats
}

// A player seated in a house. The seat's patrol step moves the owners that
// player works for; `other` is the partner's seat when it is still playing.
export type Scene = Player &
  HouseState & {
    readonly floor: Floor
    readonly total: number
    peer?: Scene
    advancePatrols(dt: number, other?: Scene): void
  }
