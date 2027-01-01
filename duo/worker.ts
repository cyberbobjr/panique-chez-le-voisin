import {
  decide,
  Pace,
  readEnvelope,
  type HousePlan,
} from './room-admission.ts'
import {
  attach,
  command,
  expire,
  lost,
  openRoom,
  seatPlayer,
  step,
  welcome,
  type Outcome,
} from './room-simulation.ts'
import type { Clock, Live, RoomState } from './room-state.ts'

// Only the Pages binding can open a room. No public Worker endpoint.
export default {
  async fetch(request: Request, env: { LIMIT?: RateLimit }) {
    const url = new URL(request.url)
    const client = request.headers.get('X-Client')
    if (url.hostname !== 'internal' || !client || !env.LIMIT)
      return new Response(null, { status: 404 })
    const { success } = await env.LIMIT.limit({
      key: 'raton' + url.pathname + '/' + client,
    })
    return new Response(null, { status: success ? 204 : 429 })
  },
}

const systemClock: Clock = {
  now: () => Date.now(),
  random: () => Math.random(),
  uuid: () => crypto.randomUUID(),
}

// The Durable Object adapter: WebSocket pairs, listeners and the tick timer.
// Every rule lives in room-admission.ts, room-state.ts and room-simulation.ts.
// Cloudflare calls the constructor with (state, env); the clock is a third
// argument so tests can drive the room without Date or Math.random.
export class Room {
  private state: RoomState = { phase: 'empty' }
  private timer?: number
  private readonly clock: Clock

  constructor(_state?: unknown, _env?: unknown, clock: Clock = systemClock) {
    this.clock = clock
  }

  // Read-only views of the live room, for tests and diagnostics.
  get game() {
    return this.live()?.game
  }
  get match() {
    return this.live()?.match
  }
  get sockets() {
    return this.live()?.peers ?? [null, null]
  }
  get inputs() {
    return this.live()?.inputs
  }
  get ready() {
    return this.live()?.ready
  }
  get paused() {
    return this.live()?.phase === 'paused'
  }

  fetch(request: Request) {
    const now = this.clock.now()
    const screened = readEnvelope(
      request.headers.get('Sec-WebSocket-Protocol'),
      new URL(request.url).searchParams,
    )
    if (!screened.ok) return new Response(null, { status: screened.status })
    this.expireAt(now)
    const decided = decide(
      screened.value,
      this.live(),
      request.headers.get('X-Game-Rules'),
    )
    if (!decided.ok) return new Response(null, { status: decided.status })
    const entry = decided.value
    const live = entry.plan ? this.open(entry.plan, now) : this.live()
    if (!live) return new Response(null, { status: 409 })
    const seat = entry.fresh
      ? seatPlayer(live, screened.value.secret, entry.dress)
      : entry.seat
    const [client, socket] = Object.values(new WebSocketPair())
    socket.accept()
    attach(live, seat, socket, now)
    this.listen(seat, socket, now)
    welcome(live, seat, now, this.clock)
    this.timer ??= setInterval(() => this.tick(), 50)
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { 'Sec-WebSocket-Protocol': 'raton' },
    })
  }

  private live(): Live | undefined {
    return this.state.phase === 'empty' ? undefined : this.state
  }

  // The live room, but only while this socket still holds the seat.
  private attached(seat: number, socket: WebSocket): Live | undefined {
    const live = this.live()
    return live?.peers[seat] === socket ? live : undefined
  }

  private open(plan: HousePlan, now: number): Live {
    const live = openRoom(plan, this.clock, now)
    this.state = live
    return live
  }

  private expireAt(now: number) {
    const live = this.live()
    if (live) this.finish(live, expire(live, now))
  }

  // Ends the room: the timer stops and the state clears, then open sockets
  // close with 1000 'end'. Returns true when the room has ended.
  private finish(live: Live, outcome: Outcome): boolean {
    if (outcome === 'open') return false
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    this.state = { phase: 'empty' }
    for (const peer of live.peers)
      if (peer?.readyState === 1) peer.close(1000, 'end')
    return true
  }

  private listen(seat: number, socket: WebSocket, windowStart: number) {
    const pace = new Pace(windowStart)
    socket.addEventListener('message', (e) => {
      const live = this.attached(seat, socket)
      if (!live) return
      const now = this.clock.now()
      if (this.finish(live, expire(live, now))) return
      if (!pace.admits(e.data, now)) {
        lost(live, seat, now)
        socket.close(1008)
        return
      }
      live.heartbeat[seat] = now
      if (e.data === 'ping') {
        socket.send('{"event":"pong"}')
        return
      }
      const intent = pace.command(e.data, live.match)
      if (intent)
        this.finish(live, command(live, seat, intent, now, this.clock))
    })
    const disconnect = () => {
      const live = this.attached(seat, socket)
      if (live) lost(live, seat, this.clock.now())
    }
    socket.addEventListener('close', disconnect)
    socket.addEventListener('error', disconnect)
  }

  private tick() {
    const live = this.live()
    if (live) this.finish(live, step(live, this.clock.now()))
  }
}
