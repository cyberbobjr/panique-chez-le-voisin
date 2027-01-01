import type { Game } from '../../shared/domain/game.ts'
import { saveOf } from './snapshot-write.ts'
import { migrate } from './snapshot-migrations.ts'
import { restore } from './snapshot-restore.ts'

// The seed rebuilds immutable rooms and tiles. Patrol routes are recalculated
// on the next tick.
export function encode(game: Game) {
  return JSON.stringify(saveOf(game))
}

// Read path: parse, migrate to the current schema, then restore onto the house.
export function decode(raw: string) {
  const { origin, file } = migrate(JSON.parse(raw))
  return restore(origin, file)
}
