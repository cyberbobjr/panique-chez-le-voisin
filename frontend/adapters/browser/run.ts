import type { Game } from '../../../shared/domain/game'
import type { GameMode } from '../../../shared/domain/modes.ts'
import type { Session } from '../../application/session.ts'
import { encodeUsage, type Usage } from '../../../shared/application/usage.ts'
import { resultOutcome } from '../../../shared/domain/feedback.ts'
import type { Art } from './art'
import type { lobby } from './lobby'
import type { ScreenState } from './screen-machine.ts'
import type { Progression } from './progression'
import { paintHud } from './hud'
import { closeBriefing, showBriefing } from './briefing'
import { report } from './exploits'
import { t } from './i18n'
import { $ } from './dom'
import { paintEnd } from './end-screen'

type Duo = ReturnType<typeof lobby>

export type RunPorts = {
  session: Session
  menu: { level: number; setLevel(mode: number): void }
  show: (next: ScreenState) => void
  state: () => ScreenState
  art: Art
  view: HTMLElement
  duo: Duo
  touch: boolean
  usage: (data: Usage) => unknown
  progression: Progression
  sound: (name: string) => void
  unlock: () => void
  syncMusic: () => void
  input: { release(): void }
  board: { fit(): void; leaveOverview(): void }
  restartClock: () => void
}

// The solo and duo game lifecycle: start, resume, pause, finish and their buttons.
export function createRun(ports: RunPorts) {
  const { session, menu, show, art, view, duo, touch, progression, sound, board } = ports
  let game: Game | undefined
  let mounted = false
  const current = (): Game => {
    if (!game) throw new Error('No game in progress')
    return game
  }
  function mountView() {
    if (!mounted) {
      art.mount(view)
      mounted = true
    }
  }
  function checkpoint() {
    if (!session.invalidSave) $('#saveError').textContent = t('save.unavailable')
    const ok = session.checkpoint(current())
    $('#saveError').hidden = ok
    return ok
  }
  function hud() {
    if (!duo.duel) progression.progress(current(), duo.active)
    paintHud(current(), duo, touch)
  }
  function enterGame() {
    show('play')
    ports.unlock()
    board.fit()
    art.draw(current())
    hud()
    ports.restartClock()
  }
  function startGame(saved: Game | null = null) {
    if (ports.state() === 'pause') return enterGame()
    const pending = saved ?? session.start(menu.level)
    function begin() {
      closeBriefing()
      const started = pending
      game = started
      menu.setLevel(started.mode)
      mountView()
      board.leaveOverview()
      void ports.usage({
        mode: encodeUsage('solo', started.mode as GameMode),
        event: !saved || !started.elapsed ? 'start' : 'resume',
      })
      progression.encounter(started)
      started.onReward = progression.reward
      started.sound = sound
      checkpoint()
      enterGame()
    }
    if (pending.started || pending.elapsed > 0) begin()
    else
      showBriefing(pending, begin, false, () => {
        closeBriefing()
        show('menu')
      })
  }
  // A duo room hands over its game: the first encounter is the host's alone.
  function playDuel(g: Game) {
    mountView()
    game = g
    if (!duo.duel) progression.encounter(g)
    else $('#toast').hidden = true
    board.leaveOverview()
    show('play')
    board.fit()
    hud()
    ports.restartClock()
  }
  function interact() {
    if (duo.active) duo.input(0, 0, true)
    else current().action()
  }
  function pause() {
    if (duo.active) {
      duo.pause()
      return
    }
    if (ports.state() === 'play') {
      progression.progress(current())
      checkpoint()
      show('pause')
    }
  }
  function escape() {
    if (ports.state() === 'pause') $('#go').click()
    else pause()
  }
  function finish() {
    const finished = current()
    void ports.usage({
      mode: encodeUsage('solo', menu.level as GameMode),
      event: resultOutcome(finished.result),
    })
    const { record, saved } = session.finish(finished)
    $('#saveError').hidden = saved
    show('end')
    report($('#report'), finished)
    paintEnd(finished, record, sound)
  }
  return {
    game: () => game,
    current,
    mounted: () => mounted,
    checkpoint,
    hud,
    startGame,
    playDuel,
    interact,
    pause,
    escape,
    finish,
    // Buttons and page events that start, pause or leave a game.
    bind() {
      const replace = $('#replace') as HTMLDialogElement
      $('#cancel').onclick = () => replace.close()
      $('#new').onclick = () => {
        replace.close()
        startGame()
      }
      $('#continue').onclick = () => {
        if (session.saved) startGame(session.saved)
      }
      $('#go').onclick = () => {
        if (ports.state() === 'menu' && session.saved) {
          replace.showModal()
          $('#cancel').focus()
          return
        }
        startGame(ports.state() === 'end' && current().cleared ? session.saved : null)
      }
      $('#home').onclick = () => {
        if (ports.state() === 'pause') checkpoint()
        show('menu')
      }
      $('#pause').onclick = pause
      window.addEventListener('pagehide', pause)
      window.onblur = pause
      document.onvisibilitychange = () => {
        if (document.hidden) pause()
        ports.syncMusic()
      }
    },
  }
}
