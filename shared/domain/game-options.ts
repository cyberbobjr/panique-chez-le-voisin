import type { Layout } from './layout.ts'
import type { Kind } from './neighbors.ts'
import type { Rules } from './rules.ts'

// Named construction options for Game. Omitted fields take the house defaults.
export type GameOptions = {
  difficulty: number
  seed?: number
  round?: number
  bank?: number
  rules?: Rules
  previous?: Kind[]
  theme?: number
  generator?: number
  limits?: Layout
}
