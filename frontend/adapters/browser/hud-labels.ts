import type { TextKey } from './i18n'

// Pure label selection for the HUD. No DOM, so it can be tested in Node.
export type Translate = (key: TextKey) => string

export interface HintState {
  readonly hidden: boolean
  readonly chased: boolean
  readonly heard: boolean
  readonly quiet: boolean
  readonly moving: boolean
  readonly elapsed: number
  readonly round: number
  readonly points: number
}

export function timerUrgency(seconds: number) {
  if (seconds <= 30) return 'urgent'
  if (seconds <= 60) return 'warn'
  return ''
}

export function coinStatus(remaining: number, tr: Translate) {
  if (remaining === 0) return tr('floor.change')
  if (remaining === 1) return tr('floor.lastCoin')
  return remaining + ' ' + tr('floor.coins')
}

function houseFloorLabel(
  round: number,
  z: number,
  width: number,
  tr: Translate,
) {
  const house =
    width < 510 ? tr('house.title')[0] + round : tr('house.title') + ' ' + round
  const floor = z ? tr('floor.title')[0] + z : tr('floor.short')
  return house + ' · ' + floor
}

export function floorLabel(
  round: number,
  z: number,
  width: number,
  tr: Translate,
) {
  if (round) return houseFloorLabel(round, z, width, tr)
  if (z) return tr('floor.title') + ' ' + z
  return width > 720 ? tr('floor.ground') : tr('floor.short')
}

export function hintText(
  game: HintState,
  action: string,
  touch: boolean,
  status: string,
  tr: Translate,
) {
  if (game.hidden) return tr('hud.hidden')
  if (game.chased) return tr('hud.run')
  if (action && !touch) return tr('hud.space') + ' · ' + action
  if (game.heard) return tr('hud.heard')
  if (game.quiet && game.moving) return tr('hud.quiet')
  if (game.elapsed < 6 && !game.moving) {
    return tr(touch ? 'hud.move' : 'hud.keys')
  }
  if (!game.round) return status
  return game.points + ' ' + tr('score.short') + ' · ' + status
}
