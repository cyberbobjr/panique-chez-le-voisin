import type { Game } from '../../../shared/domain/game.ts'
import {
  activePower,
  timers,
  powerFor,
  type PowerId,
} from '../../../shared/domain/supplies.ts'
import { powers } from './catalog.generated.ts'

export const powerIcon = (token: PowerId) => powers[powerFor(token).id].icon

export function timerBars(game: Game) {
  return timers.flatMap((timer) => {
    const left = game[timer]
    if (left <= 0) return []
    const power = activePower(game.powerSources, timer)
    return [{ icon: powers[power.id].icon, left, maximum: power.seconds }]
  })
}
