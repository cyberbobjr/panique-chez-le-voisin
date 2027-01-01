import type { Game } from '../../domain/game.ts'
import { cell } from '../../domain/grid.ts'
import { props, traps, objects, devices } from './catalog.generated.ts'
import { t, textKey } from './i18n.ts'

export function actionLabel(game: Game) {
  const action = game.interaction()
  if (!action) return ''
  const field = action.slice('action.'.length)
  for (const item of Object.values(game.items)) {
    const art: Record<string, string> =
      'source' in item
        ? traps[item.id]
        : 'use' in item
          ? props[item.id]
          : objects[item.id]
    if (Object.hasOwn(art, field)) return t(textKey(art[field]))
  }
  const n = cell(game.p.x, game.p.y)
  for (const mechanism of game.mechanisms[game.z]) {
    if (!mechanism.cells.includes(n)) continue
    const art: Record<string, string> = devices[mechanism.kind]
    if (Object.hasOwn(art, field)) return t(textKey(art[field]))
  }
  return t(action)
}
