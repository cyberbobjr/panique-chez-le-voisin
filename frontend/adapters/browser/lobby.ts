import { decodeFrame } from '../../application/feedback-codec.ts'
import { GameResult } from '../../domain/feedback.ts'
import { automatic } from '../../domain/houses.ts'
import { showBriefing, closeBriefing, waitingBriefing } from './briefing'
import { themeChoices, type Profile } from '../../domain/profile'
import { report as renderReport } from './exploits'
import QRCode from 'qrcode'
import QrScanner from 'qr-scanner'
import { Game } from '../../domain/game'
import { canRescue, type DuoFrame, type Partner } from '../../domain/duo'
import type { Usage } from '../../application/ports.ts'
import { hosted } from './online'
import type { Rules } from '../../domain/rules'
import type { PlayStyle } from '../../domain/duo'
import { roomTicket } from '../storage/room'
import { duelHud, objective, setDuel, showDuelResult } from './duel-view'
import { t, modes, textKey, type TextKey } from './i18n'

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.querySelector<T>('#' + id)!
const usageMode = (mode: number) => (mode === 4 ? 9 : mode + 4)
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
  settings: () => Rules,
  pay: (match: string, seat: number, earned: number) => void,
) {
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
  let style: PlayStyle = 'coop'
  let match = '',
    playing = '',
    seq = 0
  let settled = false,
    confirming = false
  let mode = 0,
    room = '',
    token = '',
    seat = 0
  const usage = (data: Usage) =>
    style === 'coop' && report(seat ? { ...data, guest: true } : data)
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
  function send(
    type: 'begin' | 'input' | 'pause' | 'resume' | 'leave' | 'rematch',
    fields = {},
  ) {
    if (!match || socket?.readyState !== 1) return
    socket.send(JSON.stringify({ type, match, seq: ++seq, ...fields }))
  }
  const stopCamera = () => {
    scanner?.destroy()
    scanner = undefined
    video.hidden = true
  }
  function display(message: TextKey, waiting = false, resume = false) {
    closeBriefing()
    stopCamera()
    confirming = false
    quitButton.textContent = '✕'
    quitButton.ariaLabel = t('button.close')
    ready.disabled = false
    back.hidden = true
    rescue.hidden = style === 'duel'
    get('duoTitle').textContent = t('room.play')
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
    send('leave')
    roomTicket.clear()
    match = playing = ''
    settled = false
    setDuel(false)
    style = 'coop'
    choose(mode)
    const old = socket
    socket = undefined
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
    if (
      style === 'duel' &&
      game &&
      !settled &&
      !introducing &&
      socket?.readyState === 1
    ) {
      if (confirming) {
        send('leave')
        return
      }
      confirming = true
      status.textContent = t('duel.confirm')
      quitButton.textContent = t('duel.quit')
      quitButton.ariaLabel = t('duel.quit')
      return
    }
    disconnect()
    panel.close()
  }
  function choose(n: number) {
    const duel = style === 'duel'
    mode = duel && n === 3 ? 0 : n
    rescue.hidden = duel
    buttons[3].hidden = duel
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
      details.push([20, 40, 60, 0, 40][mode] + ' ' + t('score.coins'))
    } else if (mode === 4) {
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
  buttons.forEach((b, i) => (b.onclick = () => choose(i)))
  get('cooperate').onclick = () => {
    style = 'coop'
    choose(mode)
  }
  get('duel').onclick = () => {
    style = 'duel'
    choose(mode)
  }
  back.onclick = () => {
    disconnect()
    open()
  }
  function open() {
    style = 'coop'
    choose(mode)
    get('duoTitle').textContent = t('room.play')
    labels.forEach((e) => (e.textContent = t(textKey(e.dataset.duo))))
    display('')
  }
  function present(frame: DuoFrame, ready: boolean) {
    settled = false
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
        send('begin')
        waitingBriefing()
      },
      true,
      quit,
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
    if (ready) waitingBriefing()
  }
  function receive(frame: DuoFrame, rematch: boolean, closed: boolean) {
    if (introducing) closeBriefing()
    introducing = false
    const changed =
      !game ||
      playing !== match ||
      game.seed !== frame.seed ||
      game.round !== frame.round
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
    const previous = g.p
    const moving = g.moving
    const smooth =
      !changed &&
      !panel.open &&
      !captured &&
      !frame.captured &&
      !frame.self.hidden &&
      g.z === frame.self.z &&
      moving &&
      frame.self.moving &&
      Math.hypot(previous.x - frame.self.p.x, previous.y - frame.self.p.y) <
        0.45
    Object.assign(g, frame.self)
    if (smooth) {
      g.p.x += (previous.x - g.p.x) * 0.55
      g.p.y += (previous.y - g.p.y) * 0.55
    }
    const { items, peels, webs, ...floor } = frame.floor
    Object.assign(g.floor, floor, {
      items: new Map(items),
      peels: new Set(peels),
      webs: new Set(webs),
    })
    frame.owners.forEach((o, i) => Object.assign(g.owners[i], o))
    other = frame.partner
    captured = frame.captured
    if (changed) setDuel(!!frame.duel)
    const indicator = get('partner')
    indicator.hidden = false
    if (frame.duel) {
      duelHud(
        frame.duel,
        seat,
        g.total,
        other.z ? t('floor.title') + ' ' + other.z : t('floor.short'),
      )
      pay(match, seat, frame.duel.earned)
    } else
      indicator.textContent =
        (seat ? '①' : '②') +
        ' · ' +
        (captured
          ? t('room.captured')
          : other.captured
            ? t('room.trapped') + ' · '
            : '') +
        (captured
          ? ''
          : other.z
            ? t('floor.title') + ' ' + other.z
            : t('floor.short'))
    if (panel.open && !frame.duel?.result) panel.close()
    if (changed) {
      playing = match
      play(g)
      // The first player can have put the tablet to sleep while waiting.
      if (document.hidden && !frame.duel?.result) send('pause')
      usage({ mode: usageMode(frame.mode), event: 'start' })
    }
    frame.sounds.forEach(sound)
    if (frame.duel) {
      if (frame.duel.result) {
        settled = true
        display('', true, !closed)
        showDuelResult(frame, seat)
        back.hidden = false
        back.textContent = t('duel.room')
        ready.disabled = !!rematch
        ready.textContent = t(rematch ? 'room.waiting' : 'duel.again')
      }
      return
    }
    progress(g)
    if (g.result) {
      usage({
        mode: usageMode(frame.mode),
        event:
          g.result === GameResult.caught
            ? 'caught'
            : g.result === GameResult.timeout
              ? 'timeout'
              : 'win',
      })
      const result = t(g.result) + ' · ' + g.points + ' ' + t('score.points')
      if (g.cleared) {
        display('', true, true)
        ready.textContent = t('house.next')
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
      // After a Duel expires the room still holds the authoritative settlement.
      const windowMs = style === 'duel' ? 300000 : 60000
      retryUntil = Date.now() + windowMs
      deadline = window.setTimeout(() => {
        disconnect()
        display('room.closed')
      }, windowMs)
    }
    display('room.reconnecting', true)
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
      display('room.unavailable')
    }
  }
  function connect(create = false, rejoining = false) {
    if (socket || (rejoining && (!retryUntil || Date.now() >= retryUntil)))
      return
    if (!rejoining) {
      token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('')
      display('room.connecting', true)
      get('waiting').hidden = true
    }
    const url = new URL('/api/room', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    url.searchParams.set('room', room)
    url.searchParams.set('live', '1')
    url.searchParams.set('v', '2')
    url.searchParams.set('intro', '1')
    url.searchParams.set('houses', '1')
    if (rejoining) url.searchParams.set('resume', '1')
    else {
      url.searchParams.set('animal', String(profile.animal))
      url.searchParams.set('costume', String(profile.equipped))
    }
    if (create) {
      url.searchParams.set('style', style)
      url.searchParams.set('create', String(mode))
      url.searchParams.set('theme', String(profile.theme))
      if (profile.theme === automatic && lastTheme() >= 0)
        url.searchParams.set('lastTheme', String(lastTheme()))
      url.searchParams.set('night', profile.night ? '1' : '0')
    }
    const ws = new WebSocket(url, ['raton', token])
    socket = ws
    let renewAt = 0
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
      if (msg.event === 'pong') {
        lastReply = Date.now()
        if (style === 'duel' && admitted && lastReply >= renewAt) {
          roomTicket.keep(room, token)
          renewAt = lastReply + 30000
        }
      }
      if (typeof msg.seat === 'number' || msg.preview) {
        match = msg.match
        style = msg.style
      }
      if (msg.preview) {
        present(decodeFrame(msg.preview), msg.ready)
        return
      }
      if (msg.frame) {
        if (match === msg.match)
          receive(decodeFrame(msg.frame), msg.rematch, msg.closed)
        return
      }
      if (msg.event === 'pause') {
        display('menu.pause', true, true)
        ready.textContent = t('room.resume')
      } else if (msg.event === 'lost') display('room.reconnecting', true)
      else if (typeof msg.seat === 'number') {
        if (retryUntil && game && !introducing)
          usage({ mode: usageMode(msg.mode), event: 'resume' })
        clearRetry()
        seq = 0
        admitted = true
        if (style === 'duel') {
          roomTicket.keep(room, token)
          renewAt = Date.now() + 30000
        }
        live = !!msg.live
        lastReply = Date.now()
        lastInput = ''
        if (!live) clearInterval(monitor)
        seat = msg.seat
        get('shareCode').textContent = room
        get('duoMode').textContent =
          t(style === 'duel' ? 'duel.title' : 'duel.coop') +
          ' · ' +
          t(modes[msg.mode])
        void QRCode.toCanvas(
          get<HTMLCanvasElement>('qr'),
          location.origin + '/#duo=' + room,
          { width: 240, margin: 4 },
        )
        display('room.waiting', true)
      }
    }
    ws.onclose = (e) => {
      if (ws !== socket) return
      clearInterval(monitor)
      socket = undefined
      if (admitted && e.code !== 1000 && e.code !== 1008) return reconnect()
      disconnect()
      display(e.code === 1000 ? 'room.closed' : 'room.unavailable')
    }
  }
  function join() {
    room = code.value.toUpperCase().trim()
    if (!valid(room)) {
      status.textContent = t('room.invalid')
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
    send(settled ? 'rematch' : 'resume')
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
      status.textContent = t('room.camera')
    }
  }
  const invite = location.hash.match(/^#duo=([A-Z2-9]{6})$/)
  return {
    openInvitation() {
      if (!hosted) return
      if (!invite) {
        const saved = roomTicket.read()
        if (saved) {
          open()
          room = saved.room
          token = saved.token
          style = 'duel'
          admitted = true
          reconnect()
        }
        return
      }
      history.replaceState(null, '', '/')
      code.value = invite[1]
      open()
    },
    get duel() {
      return !!game && style === 'duel'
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
        send('pause')
    },
    input(x: number, y: number, action = false) {
      if (introducing || panel.open || socket?.readyState !== 1 || captured)
        return
      const now = performance.now()
      const data = JSON.stringify({ x, y, action })
      const stop = !x && !y && data !== lastInput
      if (
        !action &&
        !stop &&
        (now - sent < 45 || (lastInput === data && now - sent < 500))
      )
        return
      send('input', { x, y, action })
      sent = now
      lastInput = data
    },
  }
}
