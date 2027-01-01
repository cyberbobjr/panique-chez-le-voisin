import type { Game } from '../../../shared/domain/game'
import type { Session } from '../../application/session.ts'
import { t } from './i18n'
import { report } from './exploits'
import { $ } from './dom'
import type { ScreenState } from './screen-machine.ts'

function goLabel(state: ScreenState, saved: unknown) {
  if (state === 'pause') return 'button.resume'
  if (state === 'end') return 'button.replay'
  return saved ? 'button.new' : 'button.play'
}

export type ScreenPorts = {
  screen: { go(next: ScreenState): ScreenState }
  session: Session
  game: () => Game
  audio: { sync(): void }
  input: { reset(): void }
  menu: { refresh(): void }
  identity: { retry(): void }
  renderMode: () => string
  fps: () => number
  resetSampling: () => void
}

// Shows one screen: toggles the panels of the page and writes the labels of the current state.
export function createScreenView({
  screen,
  session,
  game,
  audio,
  input,
  menu,
  identity,
  renderMode,
  fps,
  resetSampling,
}: ScreenPorts) {
  return function show(next: ScreenState) {
    const returning = screen.go(next) !== 'menu' && next === 'menu'
    audio.sync()
    $('#identity').hidden = $('#shop').hidden = next !== 'menu'
    if (next !== 'play') $('#toast').hidden = true
    $('#report').hidden = true
    input.reset()
    $('#play').hidden = next === 'menu'
    $('#menu').hidden = next === 'play'
    $('#menu').classList.toggle('overlay', next !== 'menu')
    $('#settings').hidden = $('#help').hidden = next !== 'menu'
    $('#home').hidden = next === 'menu'
    $('#result').hidden = next === 'menu'
    const saved = next === 'menu' && session.saved
    $('#preferences').hidden = next !== 'menu'
    $('#links').hidden = next !== 'menu'
    $('#continue').hidden = !saved
    $('#home').textContent = t(
      next === 'pause' && $('#saveError').hidden
        ? 'button.saveQuit'
        : 'button.menu',
    )
    $('#go').textContent = t(goLabel(next, saved))
    if (next === 'menu') {
      if (returning) identity.retry()
      const span = document.createElement('span')
      span.textContent = t('game.subtitle')
      $('h1').replaceChildren(t('game.title'), span)
      if (saved)
        $('#continue').textContent =
          t('button.resume') +
          ' · ' +
          (saved.round
            ? t('house.title') + ' ' + saved.round
            : saved.score + '/' + saved.total + ' 🪙')
    }
    $('#performance').hidden = next !== 'pause'
    if (next === 'play') resetSampling()
    if (next === 'pause') {
      const g = game()
      const mode = renderMode()
      $('#performance').textContent =
        (mode === 'render.software' ? t(mode) : mode) +
        ' · ' +
        (fps() ? fps() + ' FPS' : t('render.measuring'))
      report($('#report'), g)
      $('h1').textContent = t('menu.pause')
      $('#result').textContent = g.round
        ? t('mode.challenge') +
          ' · ' +
          t('house.title') +
          ' ' +
          g.round +
          ' · ' +
          g.points +
          ' ' +
          t('score.points')
        : g.score + ' / ' + g.total + ' ' + t('score.coins')
    }
    menu.refresh()
  }
}
