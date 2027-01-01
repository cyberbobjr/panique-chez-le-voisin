import QRCode from 'qrcode'
import QrScanner from 'qr-scanner'
import {
  isRoomCode,
  type RoomSession,
  type RoomUi,
} from '../../application/room-session.ts'
import type { DuoFrame } from '../../../shared/domain/duo.ts'
import type { Game } from '../../../shared/domain/game'
import { themeChoices, type Profile } from '../../../shared/domain/profile'
import { GameMode, traitsOf } from '../../../shared/domain/modes'
import type { Rules } from '../../../shared/domain/rules'
import { closeBriefing, showBriefing, waitingBriefing } from './briefing'
import { duelHud, objective, setDuel, showDuelResult } from './duel-view'
import { report as renderReport } from './exploits'
import { t, modes, textKey } from './i18n'
import { hosted } from './online'

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.querySelector<T>('#' + id)!
const label = (key: string) => (key ? t(textKey(key)) : '')

function trapLabel(captured: boolean, otherCaptured: boolean) {
  if (captured) return t('room.captured')
  return otherCaptured ? t('room.trapped') + ' · ' : ''
}
function floorLabelOf(captured: boolean, otherZ: number) {
  if (captured) return ''
  return otherZ ? t('floor.title') + ' ' + otherZ : t('floor.short')
}

export type RoomViewOptions = {
  session: () => RoomSession
  profile: Profile
  records: (night: boolean) => number[]
  settings: () => Rules
}

// The lobby panel, the briefing and the duo status. It renders what the session
// decides and reports the player's taps back to it.
export function roomView({
  session,
  profile,
  records,
  settings,
}: RoomViewOptions) {
  const panel = get<HTMLDialogElement>('lobby'),
    code = get<HTMLInputElement>('roomCode')
  const status = get('duoStatus'),
    ready = get<HTMLButtonElement>('ready'),
    back = get('returnRoom'),
    rescue = panel.querySelector<HTMLElement>('.rescue')!,
    quitButton = get('quitDuo'),
    video = get<HTMLVideoElement>('camera')
  const buttons = [
    ...panel.querySelectorAll<HTMLButtonElement>('#duoModes button'),
  ]
  const labels = [...panel.querySelectorAll<HTMLElement>('[data-duo]')]
  let scanner: QrScanner | undefined

  function stopCamera() {
    scanner?.destroy()
    scanner = undefined
    video.hidden = true
  }

  function display(message: string, waiting: boolean, resume: boolean) {
    closeBriefing()
    stopCamera()
    quitButton.textContent = '✕'
    quitButton.ariaLabel = t('button.close')
    ready.disabled = false
    back.hidden = true
    rescue.hidden = session().style === 'duel'
    get('duoTitle').textContent = t('room.play')
    get('duoReport').hidden = true
    get('invite').hidden = waiting
    get('waiting').hidden = !waiting || session().active
    ready.hidden = !resume
    status.textContent = label(message)
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
  }

  function menu() {
    const { style, mode } = session()
    const duel = style === 'duel'
    rescue.hidden = duel
    buttons[GameMode.Challenge].hidden = duel
    for (const [id, key, selected] of [
      ['cooperate', 'duel.coop', !duel],
      ['duel', 'duel.title', duel],
    ] as const) {
      get(id).textContent = t(key)
      get(id).setAttribute('aria-pressed', String(selected))
    }
    const details = [
      t(themeChoices[profile.theme]),
      t(profile.night ? 'time.night' : 'time.day'),
    ]
    if (duel) {
      details.push(traitsOf(mode)!.duelCoins + ' ' + t('score.coins'))
    } else if (mode === GameMode.Surprises) {
      const [previous, best] = records(profile.night)
      details.push(
        t('mode.surprisesHint'),
        t('score.last') + ' ' + previous,
        t('score.best') + ' ' + best,
      )
    }
    get('duoDetails').textContent =
      details.join(' · ') + (duel ? '\n' + objective(settings()) : '')
    buttons.forEach((b, i) => {
      b.textContent = t(modes[i])
      b.setAttribute('aria-pressed', String(i === mode))
    })
  }

  function briefing(preview: Game, frame: DuoFrame, isReady: boolean) {
    showBriefing(
      preview,
      () => {
        if (session().begin()) waitingBriefing()
      },
      true,
      () => session().quit(),
      [
        t(frame.duel ? 'duel.title' : 'duel.coop') +
          ' · ' +
          t(modes[frame.mode]) +
          ' · ' +
          preview.total +
          ' ' +
          t('score.coins'),
        frame.duel
          ? objective(frame.rules)
          : t('duel.common', preview.total) + ' ' + t('room.rules'),
      ].join('\n'),
    )
    if (isReady) waitingBriefing()
  }

  function seated(mode: number) {
    const s = session()
    get('shareCode').textContent = s.room
    get('duoMode').textContent =
      t(s.style === 'duel' ? 'duel.title' : 'duel.coop') +
        ' · ' +
        t(modes[mode])
    void QRCode.toCanvas(
      get<HTMLCanvasElement>('qr'),
      location.origin + '/#duo=' + s.room,
      { width: 240, margin: 4 },
    )
  }

  function partner(game: Game, frame: DuoFrame) {
    const s = session()
    const other = s.other!
    const indicator = get('partner')
    indicator.hidden = false
    if (frame.duel)
      duelHud(
        frame.duel,
        s.seat,
        game.total,
        other.z ? t('floor.title') + ' ' + other.z : t('floor.short'),
      )
    else
      indicator.textContent =
        (s.seat ? '①' : '②') +
        ' · ' +
        trapLabel(s.captured, other.captured) +
        floorLabelOf(s.captured, other.z)
  }

  function duelResult(frame: DuoFrame, rematch: boolean) {
    showDuelResult(frame, session().seat)
    back.hidden = false
    back.textContent = t('duel.room')
    ready.disabled = rematch
    ready.textContent = t(rematch ? 'room.waiting' : 'duel.again')
  }

  function result(game: Game) {
    status.textContent =
      t(game.result) + ' · ' + game.points + ' ' + t('score.points')
    renderReport(get('duoReport'), game)
  }

  // Draws one effect of the session. Host effects (house, sound, usage) are
  // routed by the composition, not here.
  function apply(effect: RoomUi) {
    switch (effect.kind) {
      case 'display':
        return display(effect.message, effect.waiting, effect.resume)
      case 'labels':
        get('duoTitle').textContent = t('room.play')
        return labels.forEach(
          (e) => (e.textContent = t(textKey(e.dataset.duo))),
        )
      case 'menu':
        return menu()
      case 'status':
        return (status.textContent = label(effect.message))
      case 'confirm':
        status.textContent = t('duel.confirm')
        quitButton.textContent = t('duel.quit')
        quitButton.ariaLabel = t('duel.quit')
        return
      case 'closeBriefing':
        return closeBriefing()
      case 'closePanel':
        if (panel.open) panel.close()
        return
      case 'present':
        return briefing(effect.game, effect.frame, effect.ready)
      case 'seated':
        return seated(effect.mode)
      case 'hideWaiting':
        get('waiting').hidden = true
        return
      case 'setDuel':
        return setDuel(effect.active)
      case 'partner':
        return partner(effect.game, effect.frame)
      case 'partnerHidden':
        get('partner').hidden = true
        return
      case 'stopCamera':
        return stopCamera()
      case 'ready':
        return (ready.textContent = label(effect.label))
      case 'duelResult':
        return duelResult(effect.frame, effect.rematch)
      case 'result':
        return result(effect.game)
      default:
        return
    }
  }

  // Scanning a room's QR code fills the code field and joins at once.
  async function scanRoom() {
    if (scanner) return stopCamera()
    try {
      video.hidden = false
      scanner = new QrScanner(
        video,
        (found) => {
          const prefix = location.origin + '/#duo='
          if (
            !found.data.startsWith(prefix) ||
            !isRoomCode(found.data.slice(prefix.length))
          )
            return
          code.value = found.data.slice(prefix.length)
          stopCamera()
          session().join(code.value)
        },
        { returnDetailedScanResult: true },
      )
      await scanner.start()
    } catch {
      stopCamera()
      status.textContent = t('room.camera')
    }
  }

  return {
    apply,
    isOpen: () => panel.open,
    setCode(value: string) {
      code.value = value
    },
    showDuo() {
      get('duo').hidden = !hosted || !import.meta.env.PROD || !navigator.onLine
    },
    bind() {
      buttons.forEach((b, i) => (b.onclick = () => session().select(i)))
      get('cooperate').onclick = () => session().setStyle('coop')
      get('duel').onclick = () => session().setStyle('duel')
      back.onclick = () => session().back()
      get('duo').onclick = () => session().open()
      get('createRoom').onclick = () => session().create()
      get('enterRoom').onclick = () => session().join(code.value)
      code.onkeydown = (e) => {
        if (e.key === 'Enter') session().join(code.value)
      }
      get('quitDuo').onclick = () => session().quit()
      panel.oncancel = (e) => {
        e.preventDefault()
        session().quit()
      }
      ready.onclick = () => session().ready()
      get('scanRoom').onclick = () => void scanRoom()
    },
  }
}
