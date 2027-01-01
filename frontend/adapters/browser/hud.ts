import type { Game } from '../../domain/game'
import type { lobby } from './lobby'
import { t } from './i18n'
import { actionLabel } from './interaction-labels'
import { timerBars } from './power-icons'
import { objects, traps, props } from './catalog.generated.ts'
const $ = (s: string) => document.querySelector<HTMLElement>(s)!
function label(id: string, value: string) {
  const el = $(id)
  if (el.textContent !== value) el.textContent = value
}
export function paintHud(
  game: Game,
  duo: ReturnType<typeof lobby>,
  touch: boolean,
) {
  const actionButton = $('#action')

  const seconds = Math.ceil(game.time),
    action =
      duo.active && duo.captured
        ? ''
        : duo.rescue
          ? t('room.rescue')
          : actionLabel(game)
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
    'badge ' + (seconds <= 30 ? 'urgent' : seconds <= 60 ? 'warn' : '')
  label(
    '#floor',
    game.round
      ? (innerWidth < 510
          ? t('house.title')[0] + game.round
          : t('house.title') + ' ' + game.round) +
          ' · ' +
          (game.z ? t('floor.title')[0] + game.z : t('floor.short'))
      : game.z
        ? t('floor.title') + ' ' + game.z
        : innerWidth > 720
          ? t('floor.ground')
          : t('floor.short'),
  )
  actionButton.hidden = !action
  label('#action', action)
  $('#action').classList.toggle('ready', !!action)
  const remaining = [...game.floor.items.values()].filter(
    (item) => item === 'coin',
  ).length
  const status =
    remaining === 0
      ? t('floor.change')
      : remaining === 1
        ? t('floor.lastCoin')
        : remaining + ' ' + t('floor.coins')
  $('#hint').hidden = duo.active && duo.captured
  label(
    '#hint',
    game.hidden
      ? t('hud.hidden')
      : game.chased
        ? t('hud.run')
        : action && !touch
          ? t('hud.space') + ' · ' + action
          : game.heard
            ? t('hud.heard')
            : game.quiet && game.moving
              ? t('hud.quiet')
              : game.elapsed < 6 && !game.moving
                ? touch
                  ? t('hud.move')
                  : t('hud.keys')
                : game.round
                  ? game.points + ' ' + t('score.short') + ' · ' + status
                  : status,
  )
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
