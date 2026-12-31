import { daily } from '../frontend/domain/mischief.ts'
import { Duo, still } from '../frontend/domain/duo.ts'
import { Game } from '../frontend/domain/game.ts'
import { chooseTheme } from '../frontend/domain/settings.ts'
import { validRules } from '../frontend/domain/rules.ts'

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
export class Room {
  private game?: Duo
  private seats: string[] = []
  private sockets: (WebSocket | null)[] = [null, null]
  private inputs = [still(), still()]
  private heartbeat = [0, 0]
  private lastMove = [0, 0]
  private ready = [false, false]
  private get introducing() {
    return !this.ready.every(Boolean)
  }
  private paused = false
  private timer?: number
  private deadline = 0
  private frameNo = 0

  fetch(request: Request) {
    const now = Date.now()
    const secret = request.headers
      .get('Sec-WebSocket-Protocol')
      ?.split(',')[1]
      ?.trim()
    if (!secret || !/^[0-9a-f]{32}$/.test(secret))
      return new Response(null, { status: 403 })
    const params = new URL(request.url).searchParams
    const mode = params.get('create')
    const live = params.has('live')
    // A cached client without a briefing cannot acknowledge a start.
    // Reject it before it can reserve a seat and strand the other child.
    if (!live || params.get('intro') !== '1' || params.get('houses') !== '1')
      return new Response(null, { status: 409 })
    if (params.has('resume') && !this.seats.includes(secret))
      return new Response(null, { status: 409 })
    if (!this.game) {
      const theme = params.get('theme') ?? '0'
      const last = params.get('lastTheme') ?? ''
      if (mode === null || !/^[0-4]$/.test(mode) || !/^[0-6]$/.test(theme))
        return new Response(null, { status: 404 })
      const rules = JSON.parse(request.headers.get('X-Game-Rules') || 'null')
      if (!validRules(rules)) return new Response(null, { status: 503 })
      const seed = Math.floor(Math.random() * 4294967296)
      const lead = new Game(Number(mode), seed, 1, 0, rules, [],
        chooseTheme(rules, Number(mode), Number(theme), seed, /^[0-5]$/.test(last) ? Number(last) : -1))
      lead.night = params.get('night') === '1'
      this.game = new Duo(Number(mode), rules, lead)
      this.game.players[0].feats.mission = daily(Date.now())
      this.deadline = now + 300000
    } else if (mode !== null || (this.deadline && now > this.deadline))
      return new Response(null, { status: 409 })
    let i = this.seats.indexOf(secret)
    if (i === -1) {
      if (this.seats.length >= 2) return new Response(null, { status: 409 })
      i = this.seats.push(secret) - 1
      if (params.has('animal') && params.has('costume'))
        this.game.dress(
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
    if (previous) {
      this.inputs = [still(), still()]
      previous.close(1000)
    }
    let windowStart = now,
      count = 0
    socket.addEventListener('message', (e) => {
      if (this.sockets[i] !== socket || !this.game) return
      if (Date.now() - windowStart > 1000) {
        count = 0
        windowStart = Date.now()
      }
      if (++count > 60 || typeof e.data !== 'string' || e.data.length > 150) {
        socket.close(1008)
        return
      }
      this.heartbeat[i] = Date.now()
      if (e.data === 'ping') {
        socket.send('{"event":"pong"}')
        return
      }
      if (e.data === 'leave') {
        this.close()
        return
      }
      if (!this.sockets.every(Boolean)) return
      if (this.introducing) {
        if (e.data === 'begin') {
          this.ready[i] = true
          if (!this.introducing) {
            this.deadline = 0
            this.sendFrames()
          }
        }
        return
      }
      if (e.data === 'begin') return
      if (e.data === 'pause') {
        this.paused = true
        this.deadline = Date.now() + 300000
        this.inputs = [still(), still()]
        this.notify('pause')
      } else if (e.data === 'resume') {
        if (!this.paused) return
        if (this.game.players[0].cleared) {
          this.game = this.game.next()
          this.game.players[0].feats.mission = daily(Date.now())
          this.ready = [false, false]
          this.paused = false
          this.present()
          return
        }
        this.paused = false
        this.deadline = 0
      } else if (!this.paused) {
        try {
          const { x, y, action } = JSON.parse(e.data)
          if (
            Number.isFinite(x) &&
            Number.isFinite(y) &&
            Math.abs(x) <= 2 &&
            Math.abs(y) <= 2
          ) {
            this.lastMove[i] = Date.now()
            this.inputs[i] = {
              x,
              y,
              action: this.inputs[i].action || action === true,
            }
          }
        } catch {
          socket.close(1008)
        }
      }
    })
    const disconnect = () => {
      if (this.sockets[i] !== socket) return
      this.lost(i)
    }
    socket.addEventListener('close', disconnect)
    socket.addEventListener('error', disconnect)
    socket.send(JSON.stringify({ seat: i, mode: this.game.mode, live }))
    if (this.sockets.every(Boolean)) {
      if (this.introducing) this.present()
      else this.deadline = this.paused ? now + 300000 : 0
      if (this.paused) this.notify('pause')
    } else if (this.seats.length === 2) this.notify('lost')
    else this.deadline = now + 300000
    this.timer ??= setInterval(() => this.tick(), 50)
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { 'Sec-WebSocket-Protocol': 'raton' },
    })
  }
  private present() {
    this.deadline = Date.now() + 300000
    this.sockets.forEach((s, i) =>
      s?.send(
        JSON.stringify({
          preview: this.game!.frame(i,true),
          ready: this.ready[i],
        }),
      ),
    )
  }
  private sendFrames() {
    this.sockets.forEach((s, i) =>
      s?.send(JSON.stringify({ frame: this.game!.frame(i) })),
    )
  }
  private lost(i: number) {
    this.sockets[i] = null
    this.heartbeat[i] = 0
    this.inputs = [still(), still()]
    this.deadline = Math.min(this.deadline || Infinity, Date.now() + 60000)
    this.notify('lost')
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
    this.ready = [false, false]
    this.heartbeat = [0, 0]
    this.inputs = [still(), still()]
    this.paused = false
    for (const s of sockets) if (s?.readyState === 1) s.close(1000, 'end')
  }
  private tick() {
    if (this.deadline && Date.now() > this.deadline) {
      this.close()
      return
    }
    const now = Date.now()
    for (let i = 0; i < 2; i++) {
      const socket = this.sockets[i]
      // Held directions are repeated every 500 ms. Stop before a lost link can
      // carry a raccoon across the house.
      const input = this.inputs[i]
      if ((input.x || input.y || input.action) && now - this.lastMove[i] > 1000)
        this.inputs[i] = still()
      if (socket && this.heartbeat[i] && now - this.heartbeat[i] > 7000) {
        this.lost(i)
        socket.close(4001, 'timeout')
      }
    }
    const game = this.game
    if (
      !game ||
      this.introducing ||
      this.paused ||
      !this.sockets.every((s) => s?.readyState === 1)
    )
      return
    for (let i = 0; i < 3; i++) {
      game.tick(1 / 60, this.inputs)
      for (const input of this.inputs) input.action = false
    }
    const lead = game.players[0]
    if (++this.frameNo % 2 === 0 || lead.result) this.sendFrames()
    if (lead.result) {
      if (!lead.cleared) {
        this.close()
        return
      }
      this.paused = true
      this.inputs = [still(), still()]
      this.deadline = Date.now() + 300000
    }
  }
}
