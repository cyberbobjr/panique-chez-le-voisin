import { resultOutcome } from '../../shared/domain/feedback.ts'
import {
  canRescue,
  type DuoFrame,
  type Partner,
  type PlayStyle,
} from '../../shared/domain/duo.ts'
import { Game } from '../../shared/domain/game.ts'
import { GameMode, traitsOf } from '../../shared/domain/modes.ts'
import { applyFrame, partnerOf, type ServerMessage } from '../../shared/application/duo-protocol.ts'
import type { RoomCreate, RoomPort } from './ports.ts'
import { encodeUsage, type Usage, type UsageEvent } from '../../shared/application/usage.ts'

// Room codes avoid look-alike characters; the Worker accepts the same alphabet.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const isRoomCode = (code: string) => /^[A-Z2-9]{6}$/.test(code)
const DUEL_WINDOW_MS = 300000
const COOP_WINDOW_MS = 60000
const SMOOTH_DISTANCE = 0.45
const SMOOTH_WEIGHT = 0.55
const INPUT_GAP_MS = 45
const REPEAT_GAP_MS = 500

// Where a lost link resumes: the lifecycle phase that was live when it dropped.
export type Resumable = 'waiting' | 'briefing' | 'playing' | 'settled'

// The room lifecycle. Game data (house, partner, seat) lives beside it.
export type RoomPhase =
  | { name: 'idle' }
  | { name: 'connecting' }
  | { name: 'waiting' }
  | { name: 'briefing' }
  | { name: 'playing' }
  | { name: 'settled' }
  | { name: 'reconnecting'; resumeAs: Resumable }

// What the screen and the host must do, in order. Texts are keys that the
// view resolves.
export type RoomUi =
  | { kind: 'display'; message: string; waiting: boolean; resume: boolean }
  | { kind: 'labels' }
  | { kind: 'menu' }
  | { kind: 'status'; message: string }
  | { kind: 'confirm' }
  | { kind: 'closeBriefing' }
  | { kind: 'closePanel' }
  | { kind: 'present'; game: Game; frame: DuoFrame; ready: boolean }
  | { kind: 'seated'; mode: number }
  | { kind: 'hideWaiting' }
  | { kind: 'setDuel'; active: boolean }
  | { kind: 'partner'; game: Game; frame: DuoFrame }
  | { kind: 'partnerHidden' }
  | { kind: 'stopCamera' }
  | { kind: 'pay'; match: string; seat: number; earned: number }
  | { kind: 'play'; game: Game }
  | { kind: 'progress'; game: Game }
  | { kind: 'sound'; name: string }
  | { kind: 'usage'; data: Usage }
  | { kind: 'ready'; label: string }
  | { kind: 'duelResult'; frame: DuoFrame; rematch: boolean }
  | { kind: 'result'; game: Game }
  | { kind: 'home' }

// What the session reads from the page: the lobby panel, the tab and the clock.
export type RoomEnv = {
  panelOpen(): boolean
  hidden(): boolean
  now(): number
}

export type RoomDeps = {
  port: RoomPort
  env: RoomEnv
  ui(effect: RoomUi): void
}

const gameFrom = (frame: DuoFrame) =>
  new Game({
    difficulty: frame.mode,
    seed: frame.seed,
    round: frame.round,
    bank: frame.bank,
    rules: frame.rules,
    theme: frame.self.theme,
  })

const randomRoom = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => alphabet[n % 32],
  ).join('')

// The state of one seat in a room. It follows the room and reads the page
// only through its environment.
export class RoomSession {
  private readonly port: RoomPort
  private readonly env: RoomEnv
  private readonly ui: (effect: RoomUi) => void
  private phase: RoomPhase = { name: 'idle' }
  private roomCode = ''
  private matchId = ''
  private playing = ''
  private styleValue: PlayStyle = 'coop'
  private modeValue: number = GameMode.Easy
  private seatValue = 0
  private gameValue: Game | undefined
  private partnerValue: Partner | undefined
  private capturedValue = false
  private confirming = false
  private lastInput = ''
  private sent = 0

  constructor(deps: RoomDeps) {
    this.port = deps.port
    this.env = deps.env
    this.ui = deps.ui
  }

  get room() {
    return this.roomCode
  }
  get style() {
    return this.styleValue
  }
  get mode() {
    return this.modeValue
  }
  get seat() {
    return this.seatValue
  }
  get active() {
    return !!this.gameValue
  }
  get duel() {
    return !!this.gameValue && this.styleValue === 'duel'
  }
  get other() {
    return this.partnerValue
  }
  get captured() {
    return this.capturedValue
  }
  get admitted() {
    return this.phase.name !== 'idle' && this.phase.name !== 'connecting'
  }
  get introducing() {
    return this.isIn('briefing')
  }
  get settled() {
    return this.isIn('settled')
  }
  get rescue() {
    return (
      !!this.gameValue &&
      !!this.partnerValue &&
      canRescue(this.gameValue, this.partnerValue)
    )
  }

  // Leaves the room, if any, and returns to the menu.
  back() {
    this.disconnect()
    this.open()
  }

  // Opens the lobby menu on a co-op room.
  open() {
    this.styleValue = 'coop'
    this.select(this.modeValue)
    this.emit({ kind: 'labels' })
    this.show('')
  }

  // Picks a house; a Duel only takes houses that have Duel rules.
  select(mode: number) {
    this.modeValue =
      this.styleValue === 'duel' && !traitsOf(mode)?.duel ? GameMode.Easy : mode
    this.emit({ kind: 'menu' })
  }

  setStyle(style: PlayStyle) {
    this.styleValue = style
    this.select(this.modeValue)
  }

  join(code: string) {
    const room = code.toUpperCase().trim()
    if (!isRoomCode(room))
      return this.emit({ kind: 'status', message: 'room.invalid' })
    this.roomCode = room
    this.connectTo()
  }

  create() {
    this.roomCode = randomRoom()
    this.connectTo({ style: this.styleValue, mode: this.modeValue })
  }

  // Resumes a Duel from the saved ticket after a reload.
  restore(room: string, token: string) {
    this.roomCode = room
    this.port.adopt(room, token)
    this.styleValue = 'duel'
    this.reconnect()
  }

  begin() {
    if (!this.port.linked()) return false
    this.port.send('begin', this.matchId)
    return true
  }

  ready() {
    this.port.send(this.settled ? 'rematch' : 'resume', this.matchId)
  }

  pause() {
    if (
      this.gameValue &&
      !this.introducing &&
      !this.env.panelOpen() &&
      this.port.linked()
    )
      this.port.send('pause', this.matchId)
  }

  // A Duel asks once before leaving; a co-op room leaves at once.
  quit() {
    if (
      this.styleValue === 'duel' &&
      this.gameValue &&
      !this.settled &&
      !this.introducing &&
      this.port.linked()
    ) {
      if (this.confirming) return this.port.send('leave', this.matchId)
      this.confirming = true
      return this.emit({ kind: 'confirm' })
    }
    this.disconnect()
    this.emit({ kind: 'closePanel' })
  }

  input(x: number, y: number, action = false) {
    if (
      this.introducing ||
      this.env.panelOpen() ||
      !this.port.linked() ||
      this.capturedValue
    )
      return
    const now = this.env.now()
    const data = JSON.stringify({ x, y, action })
    const stop = !x && !y && data !== this.lastInput
    if (
      !action &&
      !stop &&
      (now - this.sent < INPUT_GAP_MS ||
        (this.lastInput === data && now - this.sent < REPEAT_GAP_MS))
    )
      return
    this.port.send('input', this.matchId, { x, y, action })
    this.sent = now
    this.lastInput = data
  }

  // The link dropped: an admitted seat waits for a rejoin, any other leaves.
  interrupted() {
    if (this.admitted) return this.reconnect()
    this.disconnect()
    this.show('room.unavailable')
  }

  closed(code: number) {
    if (this.admitted && code !== 1000 && code !== 1008) return this.reconnect()
    this.disconnect()
    this.show(code === 1000 ? 'room.closed' : 'room.unavailable')
  }

  expired() {
    this.disconnect()
    this.show('room.closed')
  }

  // One message from the room, already checked by the client.
  message(msg: ServerMessage, rejoining: boolean) {
    if (msg.kind === 'seat') return this.onSeat(msg, rejoining)
    if (msg.kind === 'preview') {
      this.matchId = msg.match
      this.styleValue = msg.style
      return this.present(msg.frame, msg.ready)
    }
    if (msg.kind === 'frame') {
      if (this.matchId === msg.match)
        this.receive(msg.frame, msg.rematch, msg.closed)
      return
    }
    if (msg.event === 'pause') {
      this.show('menu.pause', true, true)
      this.emit({ kind: 'ready', label: 'room.resume' })
    } else if (msg.event === 'lost') this.show('room.reconnecting', true)
  }

  private isIn(name: 'briefing' | 'settled') {
    const { phase } = this
    return (
      phase.name === name ||
      (phase.name === 'reconnecting' && phase.resumeAs === name)
    )
  }

  private emit(effect: RoomUi) {
    this.ui(effect)
  }

  private show(message: string, waiting = false, resume = false) {
    this.confirming = false
    this.emit({ kind: 'display', message, waiting, resume })
  }

  private connectTo(create?: RoomCreate) {
    if (!this.port.connect(this.roomCode, create)) return
    this.phase = { name: 'connecting' }
    this.show('room.connecting', true)
    this.emit({ kind: 'hideWaiting' })
  }

  private resumable(): Resumable {
    const { phase } = this
    if (phase.name === 'reconnecting') return phase.resumeAs
    if (phase.name === 'idle' || phase.name === 'connecting') return 'waiting'
    return phase.name
  }

  private reconnect() {
    if (this.phase.name !== 'reconnecting')
      this.phase = { name: 'reconnecting', resumeAs: this.resumable() }
    this.show('room.reconnecting', true)
    this.port.rejoin(
      this.styleValue === 'duel' ? DUEL_WINDOW_MS : COOP_WINDOW_MS,
    )
  }

  // Moves the lifecycle on. During a lost link, the resume point moves instead.
  private advance(name: Resumable) {
    this.phase =
      this.phase.name === 'reconnecting'
        ? { name: 'reconnecting', resumeAs: name }
        : { name }
  }

  private usage(mode: number, event: UsageEvent) {
    if (this.styleValue !== 'coop') return
    const data = { mode: encodeUsage('coop', mode as GameMode), event }
    this.emit({
      kind: 'usage',
      data: this.seatValue ? { ...data, guest: true } : data,
    })
  }

  private disconnect() {
    this.emit({ kind: 'closeBriefing' })
    if (this.matchId) this.port.send('leave', this.matchId)
    this.port.forget()
    this.phase = { name: 'idle' }
    this.lastInput = ''
    this.matchId = ''
    this.playing = ''
    this.emit({ kind: 'setDuel', active: false })
    this.styleValue = 'coop'
    this.select(this.modeValue)
    this.port.unlink()
    this.emit({ kind: 'stopCamera' })
    this.partnerValue = undefined
    this.emit({ kind: 'partnerHidden' })
    if (this.gameValue) {
      this.gameValue = undefined
      this.emit({ kind: 'home' })
    }
  }

  private onSeat(
    msg: Extract<ServerMessage, { kind: 'seat' }>,
    rejoining: boolean,
  ) {
    const resume = rejoining && !!this.gameValue && !this.introducing
    this.matchId = msg.match
    this.styleValue = msg.style
    if (resume) this.usage(msg.mode, 'resume')
    this.lastInput = ''
    this.seatValue = msg.seat
    if (this.phase.name === 'connecting') this.phase = { name: 'waiting' }
    else if (this.phase.name === 'reconnecting')
      this.phase = { name: this.phase.resumeAs }
    this.emit({ kind: 'seated', mode: msg.mode })
    this.show('room.waiting', true)
  }

  private present(frame: DuoFrame, ready: boolean) {
    this.phase = { name: 'briefing' }
    const preview = gameFrom(frame)
    applyFrame(preview, frame)
    this.emit({ kind: 'closePanel' })
    this.emit({ kind: 'closeBriefing' })
    this.emit({ kind: 'present', game: preview, frame, ready })
  }

  private receive(frame: DuoFrame, rematch: boolean, closed: boolean) {
    if (this.introducing) this.emit({ kind: 'closeBriefing' })
    if (!this.settled) this.advance('playing')
    const changed =
      !this.gameValue ||
      this.playing !== this.matchId ||
      this.gameValue.seed !== frame.seed ||
      this.gameValue.round !== frame.round
    if (changed) this.gameValue = gameFrom(frame)
    const g = this.gameValue!
    const previous = { x: g.p.x, y: g.p.y }
    const smooth =
      !changed &&
      !this.env.panelOpen() &&
      !this.capturedValue &&
      !frame.captured &&
      !frame.self.hidden &&
      g.z === frame.self.z &&
      g.moving &&
      frame.self.moving &&
      Math.hypot(
        previous.x - frame.self.p.x,
        previous.y - frame.self.p.y,
      ) < SMOOTH_DISTANCE
    applyFrame(g, frame)
    if (smooth) {
      g.p.x += (previous.x - g.p.x) * SMOOTH_WEIGHT
      g.p.y += (previous.y - g.p.y) * SMOOTH_WEIGHT
    }
    this.partnerValue = partnerOf(frame)
    this.capturedValue = frame.captured
    if (changed) this.emit({ kind: 'setDuel', active: !!frame.duel })
    this.emit({ kind: 'partner', game: g, frame })
    if (frame.duel)
      this.emit({
        kind: 'pay',
        match: this.matchId,
        seat: this.seatValue,
        earned: frame.duel.earned,
      })
    if (!frame.duel?.result) this.emit({ kind: 'closePanel' })
    if (changed) {
      this.playing = this.matchId
      this.emit({ kind: 'play', game: g })
      if (this.env.hidden() && !frame.duel?.result)
        this.port.send('pause', this.matchId)
      this.usage(frame.mode, 'start')
    }
    for (const name of frame.sounds) this.emit({ kind: 'sound', name })
    if (frame.duel) {
      if (frame.duel.result) {
        this.advance('settled')
        this.show('', true, !closed)
        this.emit({ kind: 'duelResult', frame, rematch })
      }
      return
    }
    this.emit({ kind: 'progress', game: g })
    if (g.result) {
      this.usage(frame.mode, resultOutcome(g.result))
      if (g.cleared) {
        this.show('', true, true)
        this.emit({ kind: 'ready', label: 'house.next' })
      } else {
        this.disconnect()
        this.select(this.modeValue)
        this.show('')
      }
      this.emit({ kind: 'result', game: g })
    }
  }
}
