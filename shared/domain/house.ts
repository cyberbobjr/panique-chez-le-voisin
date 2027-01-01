// The state the players of one house share: generated floors, patrols, the
// district, the calendar and the features found. Each player keeps its own
// position, clock, score, kit and random stream.
import { newFeats, type Feats } from './feats.ts'
import {
  newNeighborhood,
  type DogSites,
  type Neighborhood,
} from './neighborhood.ts'
import { interactions, type Interactions } from './interactions.ts'
import type { Layout } from './layout.ts'
import type { Floor } from './floor.ts'
import type { Owner } from './owner.ts'
import type { Mechanism } from './mechanism.ts'
import type { Calendar } from './calendar.ts'
import type { Rules } from './rules.ts'
import type { HouseState } from './house-state.ts'
import { GameMode } from './modes.ts'
import { houseDifficulty } from './house-factory.ts'

export type HouseInput = {
  difficulty: number
  seed: number
  round: number
  rules: Rules
  theme: number
  generator: number
  limits: Layout
}

// Fields set by the generator are filled in after construction, in the order
// the generator needs them. Their values are then read-only by convention.
export class House implements HouseState {
  readonly seed: number
  // The mode is the player's chosen difficulty; the round is zero outside Challenge.
  readonly mode: number
  readonly round: number
  readonly difficulty: number
  readonly generator: number
  readonly rules: Rules
  readonly layout: Layout
  readonly items: Interactions
  theme: number
  // Random stream state once the floors are generated. Each player starts here.
  start = 0
  floors: Floor[] = []
  owners: Owner[] = []
  mechanisms: Mechanism[][] = []
  calendar!: Calendar
  neighborhood: Neighborhood = newNeighborhood()
  feats: Feats = newFeats()
  dogSites!: DogSites

  constructor({
    difficulty,
    seed,
    round,
    rules,
    theme,
    generator,
    limits,
  }: HouseInput) {
    this.mode = difficulty
    this.round = difficulty === GameMode.Challenge ? round : 0
    this.difficulty = houseDifficulty(difficulty, this.round)
    this.seed = seed
    this.rules = structuredClone(rules)
    this.theme = theme
    this.generator = generator
    this.layout = limits
    this.items = interactions(seed, limits)
  }

  get secret() {
    return this.round > 0 && this.round % 5 === 0
  }
}
