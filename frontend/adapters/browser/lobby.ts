import { showBriefing, closeBriefing, waitingBriefing } from './briefing'
import { themeChoices, type Profile } from '../../domain/profile'
import { report as renderReport } from './exploits'
import QRCode from 'qrcode'
import QrScanner from 'qr-scanner'
import { Game } from '../../domain/game'
import { canRescue, type DuoFrame, type Partner } from '../../domain/duo'
import type { Usage } from '../../application/ports.ts'
import { hosted } from './online'
import { t } from './i18n'

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.querySelector<T>('#' + id)!
const modes = ['Facile', 'Normal', 'Difficile', 'Défi', 'Surprises']
const usageMode = (mode: number) => mode === 4 ? 9 : mode + 4
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const valid = (s: string) => /^[A-Z2-9]{6}$/.test(s)
export function lobby(
  play: (game: Game) => void,
  home: () => void,
  report: (data: Usage) => void,
  progress: (g: Game) => void,
  profile: Profile,
  sound: (name: string) => void,
  records: (night: boolean) => number[],
  lastTheme: () => number,
) {
  const panel = get<HTMLDialogElement>('lobby'),
    code = get<HTMLInputElement>('roomCode')
  const status = get('duoStatus'),
    ready = get('ready'),
    video = get<HTMLVideoElement>('camera')
  const buttons = [
    ...panel.querySelectorAll<HTMLButtonElement>('#duoModes button'),
  ]
  const labels = [...panel.querySelectorAll<HTMLElement>('[data-duo]')].map(
    (e) => [e, e.textContent!.trim().replace(/\s+/g, ' ')] as const,
  )
  let mode = 0,
    room = '',
    token = '',
    seat = 0
  const usage = (data: Usage) => report(seat ? { ...data, guest: true } : data)
  let socket: WebSocket | undefined, scanner: QrScanner | undefined
  let game: Game | undefined,
    other: Partner | undefined,
    captured = false
  let lastInput = '',
    sent = 0,
    retryUntil = 0,
    retry = 0,
    attempts = 0,
    monitor = 0,
    deadline = 0,
    admitted = false,
    introducing = false
  const stopCamera = () => {
    scanner?.destroy()
    scanner = undefined
    video.hidden = true
  }
  function display(message: string, waiting = false, resume = false) {
    closeBriefing()
    stopCamera()
    get('duoReport').hidden = true
    get('invite').hidden = waiting
    get('waiting').hidden = !waiting || !!game
    ready.hidden = !resume
    status.textContent = t(message)
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
  }
  function clearRetry() {
    clearTimeout(retry)
    clearTimeout(deadline)
    retryUntil = attempts = 0
  }
  function disconnect() {
    clearRetry()
    clearInterval(monitor)
    introducing = false
    closeBriefing()
    admitted = false
    lastInput = ''
    const old = socket
    socket = undefined
    if (old?.readyState === WebSocket.OPEN) old.send('leave')
    old?.close()
    stopCamera()
    get('partner').hidden = true
    other = undefined
    if (game) {
      game = undefined
      home()
    }
  }
  function quit() {
    disconnect()
    panel.close()
  }
  function choose(n: number) {
    mode = n
    const details = [t(themeChoices[profile.theme]), t(profile.night ? '🌙 Nuit' : '☀️ Jour')]
    if (mode === 4) {
      const [previous, best] = records(profile.night)
      details.push(t('Normal avec des événements'), t('Dernier score') + ' ' + previous, t('Record') + ' ' + best)
    }
    get('duoDetails').textContent = details.join(' · ')
    buttons.forEach((b, i) => {
      b.textContent = t(modes[i])
      b.setAttribute('aria-pressed', String(i === mode))
    })
  }
  buttons.forEach((b, i) => (b.onclick = () => choose(i)))
  function open() {
    choose(mode)
    get('duoTitle').textContent = t('Jouer à deux')
    labels.forEach(([e, key]) => (e.textContent = t(key)))
    display('')
  }
  function present(frame: DuoFrame, ready: boolean) {
    introducing = true
    if (panel.open) panel.close()
    closeBriefing()
    const preview = new Game(
      frame.mode,
      frame.seed,
      frame.round,
      frame.bank,
      frame.rules,
      [],
      frame.self.theme,
    )
    Object.assign(preview, frame.self)
    frame.owners.forEach((o, i) => Object.assign(preview.owners[i], o))
    showBriefing(
      preview,
      () => {
        if (socket?.readyState !== 1) return
        socket.send('begin')
        waitingBriefing()
      },
      true,
      quit,
    )
    if (ready) waitingBriefing()
  }
  function receive(frame: DuoFrame) {
    if (introducing) closeBriefing()
    introducing = false
    const changed =
      !game || game.seed !== frame.seed || game.round !== frame.round
    if (changed)
      game = new Game(
        frame.mode,
        frame.seed,
        frame.round,
        frame.bank,
        frame.rules,
        [],
        frame.self.theme,
      )
    const g = game!
    Object.assign(g, frame.self)
    const { items, peels, webs, ...floor } = frame.floor
    Object.assign(g.floor, floor, {
      items: new Map(items),
      peels: new Set(peels),
      webs: new Set(webs),
    })
    frame.owners.forEach((o, i) => Object.assign(g.owners[i], o))
    other = frame.partner
    captured = frame.captured
    const indicator = get('partner')
    indicator.hidden = false
    indicator.textContent =
      (seat ? '①' : '②') +
      ' · ' +
      (captured
        ? t('Tu es capturé !')
        : other.captured
          ? t('À libérer') + ' · '
          : '') +
      (captured ? '' : other.z ? t('Étage') + ' ' + other.z : t('RDC'))
    if (panel.open) panel.close()
    if (changed) {
      play(g)
      // The first player can have put the tablet to sleep while waiting.
      if (document.hidden && socket?.readyState === 1) socket.send('pause')
      usage({ mode: usageMode(frame.mode), event: 'start' })
    }
    frame.sounds.forEach(sound)
    progress(g)
    if (g.result) {
      usage({
        mode: usageMode(frame.mode),
        event:
          g.result === 'Attrapé !'
            ? 'caught'
            : g.result === 'Temps écoulé !'
              ? 'timeout'
              : 'win',
      })
      const result = t(g.result) + ' · ' + g.points + ' ' + t('points')
      if (g.cleared) {
        display('', true, true)
        ready.textContent = t('Maison suivante ›')
      } else {
        disconnect()
        choose(mode)
        display('')
      }
      status.textContent = result
      renderReport(get('duoReport'), g)
    }
  }
  function reconnect() {
    if (!retryUntil) {
      retryUntil = Date.now() + 60000
      deadline = window.setTimeout(() => {
        disconnect()
        display('Salon fermé.')
      }, 60000)
    }
    display('Reconnexion…', true)
    clearTimeout(retry)
    if (navigator.onLine)
      retry = window.setTimeout(
        () => connect(false, true),
        Math.min(1000 * 2 ** attempts++, 5000),
      )
  }
  function interrupted(ws: WebSocket) {
    if (ws !== socket) return
    socket = undefined
    clearInterval(monitor)
    ws.close(4001)
    if (admitted) reconnect()
    else {
      disconnect()
      display('Salon complet, expiré ou indisponible.')
    }
  }
  function connect(create = false, rejoining = false) {
    if (socket || (rejoining && (!retryUntil || Date.now() >= retryUntil)))
      return
    if (!rejoining) {
      token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('')
      display('Connexion…', true)
      get('waiting').hidden = true
    }
    const url = new URL('/api/room', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    url.searchParams.set('room', room)
    url.searchParams.set('live', '1')
    url.searchParams.set('intro', '1')
    url.searchParams.set('houses', '1')
    if (rejoining) url.searchParams.set('resume', '1')
    else {
      url.searchParams.set('animal', String(profile.animal))
      url.searchParams.set('costume', String(profile.equipped))
    }
    if (create) {
      url.searchParams.set('create', String(mode))
      url.searchParams.set('theme', String(profile.theme))
      if (profile.theme === 6 && lastTheme() >= 0)
        url.searchParams.set('lastTheme', String(lastTheme()))
      url.searchParams.set('night', profile.night ? '1' : '0')
    }
    const ws = new WebSocket(url, ['raton', token])
    socket = ws
    let live = false,
      lastReply = Date.now()
    monitor = window.setInterval(() => {
      if (ws !== socket) return
      if (Date.now() - lastReply >= 7000) return interrupted(ws)
      if (live && ws.readyState === WebSocket.OPEN) ws.send('ping')
    }, 2000)
    ws.onmessage = (e) => {
      if (ws !== socket) return
      const msg = JSON.parse(e.data)
      if (msg.event === 'pong') lastReply = Date.now()
      if (msg.preview) {
        present(msg.preview, msg.ready)
        return
      }
      if (msg.frame) {
        receive(msg.frame)
        return
      }
      if (msg.event === 'pause') {
        display('Pause', true, true)
        ready.textContent = t('Reprendre à deux')
      } else if (msg.event === 'lost') display('Reconnexion…', true)
      else if (typeof msg.seat === 'number') {
        if (retryUntil && game && !introducing)
          usage({ mode: usageMode(msg.mode), event: 'resume' })
        clearRetry()
        admitted = true
        live = !!msg.live
        lastReply = Date.now()
        lastInput = ''
        if (!live) clearInterval(monitor)
        seat = msg.seat
        get('shareCode').textContent = room
        get('duoMode').textContent = t(modes[msg.mode])
        void QRCode.toCanvas(
          get<HTMLCanvasElement>('qr'),
          location.origin + '/#duo=' + room,
          { width: 240, margin: 4 },
        )
        display('En attente de ton ami…', true)
      }
    }
    ws.onclose = (e) => {
      if (ws !== socket) return
      clearInterval(monitor)
      socket = undefined
      if (admitted && e.code !== 1000 && e.code !== 1008) return reconnect()
      disconnect()
      display(
        e.code === 1000
          ? 'Salon fermé.'
          : 'Salon complet, expiré ou indisponible.',
      )
    }
  }
  function join() {
    room = code.value.toUpperCase().trim()
    if (!valid(room)) {
      status.textContent = t('Code invalide.')
      return
    }
    connect()
  }
  function showDuo() {
    get('duo').hidden = !hosted || !import.meta.env.PROD || !navigator.onLine
  }
  showDuo()
  window.addEventListener('offline', () => {
    showDuo()
    clearTimeout(retry)
    if (socket) interrupted(socket)
  })
  window.addEventListener('online', () => {
    showDuo()
    if (retryUntil && !socket) {
      clearTimeout(retry)
      connect(false, true)
    }
  })
  get('duo').onclick = open
  get('createRoom').onclick = () => {
    room = Array.from(
      crypto.getRandomValues(new Uint8Array(6)),
      (n) => alphabet[n % 32],
    ).join('')
    connect(true)
  }
  get('enterRoom').onclick = join
  code.onkeydown = (e) => {
    if (e.key === 'Enter') join()
  }
  get('quitDuo').onclick = quit
  panel.oncancel = (e) => {
    e.preventDefault()
    quit()
  }
  ready.onclick = () => {
    if (socket?.readyState === 1) socket.send('resume')
  }
  get('scanRoom').onclick = async () => {
    if (scanner) {
      stopCamera()
      return
    }
    try {
      video.hidden = false
      scanner = new QrScanner(
        video,
        (result) => {
          const prefix = location.origin + '/#duo='
          if (
            !result.data.startsWith(prefix) ||
            !valid(result.data.slice(prefix.length))
          )
            return
          code.value = result.data.slice(prefix.length)
          stopCamera()
          join()
        },
        { returnDetailedScanResult: true },
      )
      await scanner.start()
    } catch {
      stopCamera()
      status.textContent = t('Caméra indisponible. Entre le code.')
    }
  }
  const invite = location.hash.match(/^#duo=([A-Z2-9]{6})$/)
  return {
    openInvitation() {
      if (!hosted || !invite) return
      history.replaceState(null, '', '/')
      code.value = invite[1]
      open()
    },
    get active() {
      return !!game
    },
    get other() {
      return other
    },
    get seat() {
      return seat
    },
    get captured() {
      return captured
    },
    get paused() {
      return panel.open || introducing
    },
    get rescue() {
      return game && other && canRescue(game, other)
    },
    pause() {
      if (game && !introducing && !panel.open && socket?.readyState === 1)
        socket.send('pause')
    },
    input(x: number, y: number, action = false) {
      if (introducing || panel.open || socket?.readyState !== 1 || captured)
        return
      const now = performance.now()
      const data = JSON.stringify({ x, y, action })
      if (
        !action &&
        (now - sent < 45 || (lastInput === data && now - sent < 500))
      )
        return
      socket.send(data)
      sent = now
      lastInput = data
    },
  }
}
