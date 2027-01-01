import {
  DUO_PARAMS,
  parseServerMessage,
  type ServerMessage,
} from '../../../shared/application/duo-protocol.ts'
import type {
  RoomCommand,
  RoomCreate,
  RoomPort,
} from '../../application/ports.ts'
import type { Input } from '../../../shared/domain/duo.ts'
import { automatic } from '../../../shared/domain/houses.ts'

// The socket and clock are injected so that the room link runs in Node tests.
export type RoomSocket = Pick<
  WebSocket,
  'readyState' | 'send' | 'close' | 'onmessage' | 'onclose'
>
export type RoomClock = {
  now(): number
  setTimeout(fn: () => void, ms: number): number
  clearTimeout(id: number): void
  setInterval(fn: () => void, ms: number): number
  clearInterval(id: number): void
}
export type RoomIdentity = {
  animal: number
  equipped: number
  theme: number
  night: boolean
}
export type RoomEvents = {
  message(msg: ServerMessage, rejoining: boolean): void
  interrupted(): void
  closed(code: number): void
  expired(): void
}
export type RoomClientOptions = {
  base: string
  socket: (url: URL, protocols: string[]) => RoomSocket
  clock: RoomClock
  online: () => boolean
  profile: () => RoomIdentity
  lastTheme: () => number
  ticket: { keep(room: string, token: string): void; clear(): void }
  renewable: () => boolean
  events: RoomEvents
}

const OPEN = 1
const SILENCE_MS = 7000
const PING_MS = 2000
const RENEW_MS = 30000
const MAX_RETRY_MS = 5000

// The socket, heartbeat, renewal and retry timers of one room link.
export class RoomClient implements RoomPort {
  private readonly options: RoomClientOptions
  private room = ''
  private token = ''
  private socket: RoomSocket | undefined
  private seq = 0
  private monitor = 0
  private retry = 0
  private deadline = 0
  private retryUntil = 0
  private attempts = 0

  constructor(options: RoomClientOptions) {
    this.options = options
  }

  connect(room: string, create?: RoomCreate) {
    this.room = room
    return this.open(false, create)
  }

  adopt(room: string, token: string) {
    this.room = room
    this.token = token
  }

  linked() {
    return this.socket?.readyState === OPEN
  }

  send(command: RoomCommand, match: string, fields?: Input) {
    const socket = this.socket
    if (!match || !socket || socket.readyState !== OPEN) return
    socket.send(
      JSON.stringify({ type: command, match, seq: ++this.seq, ...fields }),
    )
  }

  // Starts or continues the rejoin window, with backoff between attempts.
  rejoin(windowMs: number) {
    const { clock } = this.options
    if (!this.retryUntil) {
      this.retryUntil = clock.now() + windowMs
      this.deadline = clock.setTimeout(
        () => this.options.events.expired(),
        windowMs,
      )
    }
    clock.clearTimeout(this.retry)
    if (this.options.online())
      this.retry = clock.setTimeout(
        () => this.open(true),
        Math.min(1000 * 2 ** this.attempts++, MAX_RETRY_MS),
      )
  }

  // Closes the link on purpose: no event is reported for it.
  unlink() {
    this.clearRetry()
    this.options.clock.clearInterval(this.monitor)
    const old = this.socket
    this.socket = undefined
    old?.close()
  }

  forget() {
    this.options.ticket.clear()
  }

  // The browser went offline: the link is interrupted at once.
  offline() {
    this.options.clock.clearTimeout(this.retry)
    const socket = this.socket
    if (socket) this.interrupt(socket)
  }

  // The browser is back: a pending rejoin runs without waiting for its backoff.
  online() {
    if (this.retryUntil && !this.socket) {
      this.options.clock.clearTimeout(this.retry)
      this.open(true)
    }
  }

  private clearRetry() {
    this.options.clock.clearTimeout(this.retry)
    this.options.clock.clearTimeout(this.deadline)
    this.retryUntil = this.attempts = 0
  }

  private interrupt(socket: RoomSocket) {
    if (socket !== this.socket) return
    this.socket = undefined
    this.options.clock.clearInterval(this.monitor)
    socket.close(4001)
    this.options.events.interrupted()
  }

  private open(rejoining: boolean, create?: RoomCreate): boolean {
    const { clock, profile } = this.options
    if (
      this.socket ||
      (rejoining && (!this.retryUntil || clock.now() >= this.retryUntil))
    )
      return false
    if (!rejoining)
      this.token = Array.from(
        crypto.getRandomValues(new Uint8Array(16)),
        (b) => b.toString(16).padStart(2, '0'),
      ).join('')
    const page = new URL(this.options.base)
    const url = new URL('/api/room', page)
    url.protocol = page.protocol === 'https:' ? 'wss:' : 'ws:'
    url.searchParams.set('room', this.room)
    for (const [key, value] of Object.entries(DUO_PARAMS))
      url.searchParams.set(key, value)
    const identity = profile()
    if (rejoining) url.searchParams.set('resume', '1')
    else {
      url.searchParams.set('animal', String(identity.animal))
      url.searchParams.set('costume', String(identity.equipped))
    }
    if (create) {
      url.searchParams.set('style', create.style)
      url.searchParams.set('create', String(create.mode))
      url.searchParams.set('theme', String(identity.theme))
      if (identity.theme === automatic && this.options.lastTheme() >= 0)
        url.searchParams.set('lastTheme', String(this.options.lastTheme()))
      url.searchParams.set('night', identity.night ? '1' : '0')
    }
    const socket = this.options.socket(url, ['raton', this.token])
    this.socket = socket
    let renewAt = 0
    let live = false
    let lastReply = clock.now()
    this.monitor = clock.setInterval(() => {
      if (socket !== this.socket) return
      if (clock.now() - lastReply >= SILENCE_MS) return this.interrupt(socket)
      if (live && socket.readyState === OPEN) socket.send('ping')
    }, PING_MS)
    socket.onmessage = (event) => {
      if (socket !== this.socket) return
      const msg = parseServerMessage(event.data)
      if (!msg) return
      if (msg.kind === 'event' && msg.event === 'pong') {
        lastReply = clock.now()
        if (this.options.renewable() && lastReply >= renewAt) {
          this.options.ticket.keep(this.room, this.token)
          renewAt = lastReply + RENEW_MS
        }
        return
      }
      if (msg.kind === 'seat') {
        const rejoined = this.retryUntil !== 0
        this.clearRetry()
        this.seq = 0
        if (msg.style === 'duel') {
          this.options.ticket.keep(this.room, this.token)
          renewAt = clock.now() + RENEW_MS
        }
        live = msg.live
        lastReply = clock.now()
        if (!live) clock.clearInterval(this.monitor)
        this.options.events.message(msg, rejoined)
        return
      }
      this.options.events.message(msg, false)
    }
    socket.onclose = (event) => {
      if (socket !== this.socket) return
      clock.clearInterval(this.monitor)
      this.socket = undefined
      this.options.events.closed(event.code)
    }
    return true
  }
}
