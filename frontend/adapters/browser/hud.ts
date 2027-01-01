import type { Game } from '../../../shared/domain/game'
import { t } from './i18n'
import { actionLabel } from './interaction-labels'
import { timerBars } from './power-icons'
import { coinStatus, floorLabel, hintText, timerUrgency } from './hud-labels'
import { objects, traps, props } from './catalog.generated.ts'
const $ = (s: string) => document.querySelector<HTMLElement>(s)!
function label(id: string, value: string) {
  const el = $(id)
  if (el.textContent !== value) el.textContent = value
}
// What the HUD reads from the duo session; lobby() satisfies it.
export interface DuoHudState {
  readonly active: boolean
  readonly captured: boolean
  readonly rescue: boolean | undefined
}

function actionText(game: Game, duo: DuoHudState) {
  if (duo.active && duo.captured) return ''
  if (duo.rescue) return t('room.rescue')
  return actionLabel(game)
}

export function paintHud(game: Game, duo: DuoHudState, touch: boolean) {
  const actionButton = $('#action')

  const seconds = Math.ceil(game.time),
    action = actionText(game, duo)
  $('#coins').classList.toggle(
    'pop',
    game.flash > 0.45 && game.message === objects[game.items.coin.id].name,
  )
  $('#floor').classList.toggle('secret', game.secret)
  label('#score', game.score + ' / ' + game.total)
  label(
    '#time',
    Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'),
  )
  $('#time').className =
    'badge ' + timerUrgency(seconds)
  label('#floor', floorLabel(game.round, game.z, innerWidth, t))
  actionButton.hidden = !action
  label('#action', action)
  $('#action').classList.toggle('ready', !!action)
  const remaining = [...game.floor.items.values()].filter(
    (item) => item === 'coin',
  ).length
  const status = coinStatus(remaining, t)
  $('#hint').hidden = duo.active && duo.captured
  label('#hint', hintText(game, action, touch, status, t))
  const bars = timerBars(game)
    .map(
      ({ icon, left, maximum }) =>
        '<div style="--pct:' +
        Math.ceil((100 * left) / maximum) +
        '%">' +
        icon +
        ' ' +
        Math.ceil(left) +
        's</div>',
    )
    .join('')
  const inventory =
    (game.floor.key < 0 && !game.floor.unlocked
      ? objects[game.items.key.id].icon + ' '
      : '') +
    (game.kit.treat ? objects[game.items.treat.id].icon + ' ' : '') +
    (game.kit.toy ? props[game.items.toy.id].icon + ' ' : '') +
    (game.kit.soap ? traps[game.items.soap.id].icon + ' ' : '') +
    (game.bananas
      ? traps[game.items.banana.id].icon + game.bananas + ' '
      : '') +
    (game.slow > 0 ? traps[game.items.floor.id].icon : '')
  const content = bars + (inventory ? '<span>' + inventory + '</span>' : '')
  if ($('#effects').dataset.bars !== content) {
    $('#effects').innerHTML = content
    $('#effects').dataset.bars = content
  }
}
