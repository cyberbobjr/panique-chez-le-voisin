import type { Game } from '../../../shared/domain/game'
import { t } from './i18n'
import { $ } from './dom'

// End-screen summary: house progress and points, or the coins of a free run.
function houseSummary(game: Game) {
  const progress = game.cleared ? '' : t('house.title') + ' ' + game.round + ' · '
  return progress + game.points + ' ' + t('score.points')
}

function freeRunSummary(game: Game) {
  const time =
    game.score === game.total
      ? ' · ' + Math.ceil(game.time) + ' ' + t('time.remaining')
      : ''
  return game.score + ' / ' + game.total + ' ' + t('score.coins') + time
}

function sparkle() {
  for (let i = 0; i < 36; i++) {
    const spark = document.createElement('i')
    spark.className = 'spark'
    spark.style.left = Math.random() * 96 + '%'
    spark.style.animationDelay = Math.random() * 0.55 + 's'
    spark.style.background = ['#ffcd19', '#67ffe4', '#ff829b'][i % 3]
    $('#menu').append(spark)
    setTimeout(() => spark.remove(), 2700)
  }
}

// Writes the result of a finished game and plays its jingle, with sparks for a record or a perfect run.
export function paintEnd(game: Game, record: boolean, sound: (name: string) => void) {
  $('h1').textContent = game.cleared
    ? t('house.completed', game.round)
    : t(game.result)
  if (game.cleared) $('#go').textContent = t('house.next')
  $('#result').textContent =
    (record ? t('score.record') + ' ' : '') +
    (game.round ? houseSummary(game) : freeRunSummary(game))
  if (game.bonusCoins)
    $('#result').textContent +=
      ' · +' + game.bonusCoins + ' 🪙 ' + t('score.inShop')
  sound(record || game.score === game.total ? 'win' : 'end')
  if (
    (record || game.score === game.total) &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    sparkle()
}
