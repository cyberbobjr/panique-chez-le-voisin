import type { Game } from '../../../shared/domain/game.ts'
import { cell } from '../../../shared/domain/grid.ts'
import { props, traps, objects, devices } from './catalog.generated.ts'
import { t, textKey } from './i18n.ts'

type Item = Game['items'][keyof Game['items']]

function itemArt(item: Item): Record<string, string> {
  if ('source' in item) return traps[item.id]
  if ('use' in item) return props[item.id]
  return objects[item.id]
}

export function actionLabel(game: Game) {
  const action = game.interaction()
  if (!action) return ''
  const field = action.slice('action.'.length)
  for (const item of Object.values(game.items)) {
    const art = itemArt(item)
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
