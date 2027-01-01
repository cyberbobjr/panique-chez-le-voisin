import { encodeFrame } from '../frontend/application/feedback-codec.ts'
import { isChoice, isHouse } from '../frontend/domain/houses.ts'
import { daily } from '../frontend/domain/mischief.ts'
import {
  Duo,
  still,
  type Input,
  type PlayStyle,
} from '../frontend/domain/duo.ts'
import { Game } from '../frontend/domain/game.ts'
import { chooseTheme } from '../frontend/domain/settings.ts'
import {
  duelSettings,
  validRules,
  type Rules,
} from '../frontend/domain/rules.ts'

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

const idleMs = 300_000
type Command = {
  seq: number
  match: string
} & (
  | { type: 'begin' | 'pause' | 'resume' | 'leave' | 'rematch' }
  | ({ type: 'input' } & Input)
)

function command(raw: string): Command | undefined {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return
  }
  if (!data || typeof data !== 'object') return
  const {
    type,
    seq,
    match,
    x,
    y,
    action = false,
  } = data as Record<string, unknown>
  if (
    typeof seq !== 'number' ||
    !Number.isSafeInteger(seq) ||
    seq < 0 ||
    typeof match !== 'string'
  )
    return
  const keys = Object.keys(data)
  if (type === 'input') {
    if (
      keys.some(
        (k) => !['seq', 'match', 'type', 'x', 'y', 'action'].includes(k),
      ) ||
      typeof x !== 'number' ||
      !Number.isFinite(x) ||
      Math.abs(x) > 2 ||
      typeof y !== 'number' ||
      !Number.isFinite(y) ||
      Math.abs(y) > 2 ||
      typeof action !== 'boolean'
    )
      return
    return { type, seq, match, x, y, action }
  }
  if (
    keys.length === 3 &&
    (type === 'begin' ||
      type === 'pause' ||
      type === 'resume' ||
      type === 'leave' ||
      type === 'rematch')
  )
    return { type, seq, match }
}

export class Room {
  private game?: Duo
  private seats: string[] = []
  private sockets: (WebSocket | null)[] = [null, null]
  private inputs = [still(), still()]
  private heartbeat = [0, 0]
  private lastMove = [0, 0]
  private ready = [false, false]
  private rematch = [false, false]
  private left = [false, false]
  private match = ''
  private theme = 0
  private paused = false
  private timer?: number
  private idleUntil = Infinity
  // Both seats share one reservation duration. Insertion order also resolves
  // two disconnects observed during the same millisecond.
  private reconnectBy = new Map<number, number>()
  private frameNo = 0

  private get introducing() {
    return !this.ready.every(Boolean)
  }

  private get connected() {
    return this.sockets.every((s) => s?.readyState === 1)
  }

  private house(
    mode: number,
    style: PlayStyle,
    rules: Rules,
    night: boolean,
    lastTheme: number,
    previousSeed?: number,
  ) {
    let seed = Math.floor(Math.random() * 4294967296)
    if (seed === previousSeed) seed = (seed + 1) >>> 0
    const theme = chooseTheme(rules, mode, this.theme, seed, lastTheme)
    const lead = new Game(mode, seed, 1, 0, rules, [], theme)
    lead.night = night
    return new Duo(mode, rules, lead, style)
  }

  private prepare(game: Duo) {
    this.game = game
    this.match = crypto.randomUUID()
    game.players[0].feats.mission = daily(Date.now())
    this.frameNo = 0
    this.ready = [false, false]
    this.rematch = [false, false]
    this.left = [false, false]
    this.paused = false
    this.inputs = [still(), still()]
    this.reconnectBy.clear()
    this.idleUntil = Date.now() + idleMs
  }

  fetch(request: Request) {
    const now = Date.now()
    const secret = request.headers
      .get('Sec-WebSocket-Protocol')
      ?.match(/^raton,\s*([0-9a-f]{32})$/)?.[1]
    if (!secret) return new Response(null, { status: 403 })
    const params = new URL(request.url).searchParams
    const mode = params.get('create')
    const style = params.get('style')
    const resume = params.has('resume')
    const keys = [...params.keys()]
    // Reject stale clients before reserving a seat.
    if (
      params.get('v') !== '2' ||
      params.get('live') !== '1' ||
      params.get('intro') !== '1' ||
      params.get('houses') !== '1' ||
      new Set(keys).size !== keys.length
    )
      return new Response(null, { status: 409 })
    this.expire(now)
    let i = this.seats.indexOf(secret)
    if (
      resume !== i >= 0 ||
      (resume && (params.get('resume') !== '1' || this.left[i]))
    )
      return new Response(null, { status: 409 })
    if (!this.game) {
      const theme = params.get('theme') ?? '0'
      const last = params.get('lastTheme') ?? ''
      if (
        mode === null ||
        !/^[0-4]$/.test(mode) ||
        !/^(0|[1-9]\d*)$/.test(theme) ||
        !isChoice(Number(theme)) ||
        (style !== 'coop' && style !== 'duel') ||
        (style === 'duel' && mode === '3')
      )
        return new Response(null, { status: 404 })
      let rules: unknown
      try {
        rules = JSON.parse(request.headers.get('X-Game-Rules') || 'null')
      } catch {
        return new Response(null, { status: 503 })
      }
      if (!validRules(rules)) return new Response(null, { status: 503 })
      this.theme = Number(theme)
      this.prepare(
        this.house(
          Number(mode),
          style,
          rules,
          params.get('night') === '1',
          /^(0|[1-9]\d*)$/.test(last) && isHouse(Number(last))
            ? Number(last)
            : -1,
        ),
      )
    } else if (mode !== null || style !== null)
      return new Response(null, { status: 409 })
    const game = this.game!
    if (i === -1) {
      if (this.seats.length >= 2) return new Response(null, { status: 409 })
      i = this.seats.push(secret) - 1
      if (params.has('animal') && params.has('costume'))
        game.dress(
          i,
          Number(params.get('animal')),
          Number(params.get('costume')),
        )
    }
    const [client, socket] = Object.values(new WebSocketPair())
    socket.accept()
    const previous = this.sockets[i]
    this.sockets[i] = socket
    this.heartbeat[i] = now
    this.reconnectBy.delete(i)
    if (previous) {
      this.inputs = [still(), still()]
      previous.close(1000)
    }
    this.listen(i, socket, now)
    this.send(i, { seat: i, mode: game.mode, live: true })
    if (game.duel?.result) this.showResult(game)
    else if (this.connected) {
      this.idleUntil = this.introducing || this.paused ? now + idleMs : Infinity
      if (this.introducing) this.present()
      else this.sendFrames()
      if (this.paused && !game.players[0].cleared) this.notify('pause')
    } else if (this.seats.length === 2) {
      if (!this.introducing) this.sendFrames()
      this.notify('lost')
    } else this.idleUntil = now + idleMs
    this.timer ??= setInterval(() => this.tick(), 50)
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { 'Sec-WebSocket-Protocol': 'raton' },
    })
  }

  private listen(i: number, socket: WebSocket, windowStart: number) {
    let count = 0,
      seq = -1
    socket.addEventListener('message', (e) => {
      if (this.sockets[i] !== socket) return
      const now = Date.now()
      this.expire(now)
      if (!this.game) return
      if (now - windowStart >= 1000) {
        count = 0
        windowStart = now
      }
      if (++count > 60 || typeof e.data !== 'string' || e.data.length > 256) {
        this.lost(i)
        socket.close(1008)
        return
      }
      this.heartbeat[i] = now
      if (e.data === 'ping') {
        socket.send('{"event":"pong"}')
        return
      }
      const intent = command(e.data)
      if (!intent || intent.match !== this.match || intent.seq <= seq) return
      seq = intent.seq
      this.act(this.game, i, intent, now)
    })
    const disconnect = () => {
      if (this.sockets[i] === socket) this.lost(i)
    }
    socket.addEventListener('close', disconnect)
    socket.addEventListener('error', disconnect)
  }

  private act(game: Duo, i: number, intent: Command, now: number) {
    if (game.duel?.result) {
      if (intent.type === 'leave') {
        this.left[i] = true
        this.rematch = [false, false]
        const socket = this.sockets[i]
        this.sockets[i] = null
        socket?.close(1000, 'end')
        if (this.left.every(Boolean)) this.close()
        else this.sendFrames()
      } else if (
        intent.type === 'rematch' &&
        !this.left.some(Boolean) &&
        !this.rematch[i]
      ) {
        this.rematch[i] = true
        this.showResult(game)
      }
      return
    }
    if (intent.type === 'leave') {
      if (game.duel && !this.introducing) {
        game.forfeit(i)
        this.settle()
      } else this.close()
      return
    }
    if (!this.connected) return
    if (this.introducing) {
      if (intent.type === 'begin') {
        this.ready[i] = true
        if (!this.introducing) {
          this.idleUntil = Infinity
          this.sendFrames()
        }
      }
      return
    }
    if (intent.type === 'pause' && !this.paused) {
      this.paused = true
      this.idleUntil = now + idleMs
      this.inputs = [still(), still()]
      this.notify('pause')
    } else if (intent.type === 'resume' && this.paused) {
      if (game.players[0].cleared) {
        this.prepare(game.next())
        this.present()
      } else {
        this.paused = false
        this.idleUntil = Infinity
        this.sendFrames()
      }
    } else if (intent.type === 'input' && !this.paused && !game.captured[i]) {
      this.lastMove[i] = now
      this.inputs[i] = {
        x: intent.x,
        y: intent.y,
        action: this.inputs[i].action || intent.action,
      }
    }
  }

  private showResult(game: Duo) {
    if (!this.connected || !this.rematch.every(Boolean)) {
      this.sendFrames()
      return
    }
    const [lead] = game.players
    const next = this.house(
      game.mode,
      game.style,
      lead.rules,
      lead.night,
      lead.theme,
      lead.seed,
    )
    game.players.forEach((g, i) => next.dress(i, g.animal, g.costume))
    this.prepare(next)
    this.present()
  }

  private settle() {
    this.inputs = [still(), still()]
    this.paused = false
    this.reconnectBy.clear()
    this.idleUntil = Date.now() + idleMs
    this.sendFrames()
  }

  private send(i: number, payload: object) {
    const socket = this.sockets[i]
    if (socket?.readyState === 1)
      socket.send(
        JSON.stringify({
          match: this.match,
          style: this.game!.style,
          ...payload,
        }),
      )
  }

  private present() {
    for (let i = 0; i < 2; i++)
      this.send(i, {
        preview: encodeFrame(this.game!.frame(i, true)),
        ready: this.ready[i],
      })
  }

  private sendFrames() {
    const game = this.game!
    this.sockets.forEach((s, i) => {
      if (s?.readyState !== 1) return
      const frame = encodeFrame(game.frame(i))
      this.send(
        i,
        game.duel?.result
          ? { frame, rematch: this.rematch[i], closed: this.left.some(Boolean) }
          : { frame },
      )
    })
  }

  private lost(i: number) {
    this.sockets[i] = null
    this.heartbeat[i] = 0
    this.inputs = [still(), still()]
    const game = this.game
    if (!game || game.duel?.result) return
    const seconds = game.duel
      ? duelSettings(game.players[0].rules).reconnect
      : 60
    this.reconnectBy.set(i, Date.now() + seconds * 1000)
    this.idleUntil = Infinity
    this.notify('lost')
  }

  // Check real time on admission and messages too. A delayed interval must not
  // let a late reconnect or a leave overtake the original disconnection.
  private expire(now: number) {
    if (!this.game) return
    if (now >= this.idleUntil) return this.close()
    if (!this.reconnectBy.size) return
    for (const [seat, deadline] of this.reconnectBy) {
      if (now < deadline) continue
      if (!this.game.duel || this.introducing) return this.close()
      this.game.forfeit(seat)
      return this.settle()
    }
  }

  private notify(event: string) {
    for (const s of this.sockets)
      if (s?.readyState === 1) s.send(JSON.stringify({ event }))
  }

  private close() {
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    const sockets = this.sockets
    this.sockets = [null, null]
    this.game = undefined
    this.seats = []
    this.heartbeat = [0, 0]
    for (const s of sockets) if (s?.readyState === 1) s.close(1000, 'end')
  }

  private tick() {
    const now = Date.now()
    this.expire(now)
    const game = this.game
    if (!game) return
    for (let i = 0; i < 2; i++) {
      const socket = this.sockets[i]
      // Held directions are repeated every 500 ms. Stop before a lost link can
      // carry a raccoon across the house.
      const input = this.inputs[i]
      if (
        game.captured[i] ||
        ((input.x || input.y || input.action) && now - this.lastMove[i] > 1000)
      )
        this.inputs[i] = still()
      if (socket && now - this.heartbeat[i] >= 7000) {
        this.lost(i)
        socket.close(4001, 'timeout')
      }
    }
    if (this.introducing || this.paused || game.duel?.result || !this.connected)
      return
    for (let i = 0; i < 3; i++) {
      game.tick(1 / 60, this.inputs)
      for (const input of this.inputs) input.action = false
    }
    if (game.duel?.result) return this.settle()
    const lead = game.players[0]
    if (++this.frameNo % 2 === 0 || lead.result) this.sendFrames()
    if (lead.result) {
      if (!lead.cleared) return this.close()
      this.paused = true
      this.inputs = [still(), still()]
      this.idleUntil = now + idleMs
    }
  }
}
