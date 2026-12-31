import { Room } from '../../duo/worker.ts'
import { defaults } from '../../frontend/domain/rules.ts'

// Exercise the actual room, changing only the clock and the transport.
export function roomFixture(t, rules = defaults) {
  let now = Date.UTC(2026, 11, 31)
  let tick
  t.mock.method(Date, 'now', () => now)
  class Socket extends EventTarget {
    readyState = 1
    messages = []
    seq = 0
    accept() {}
    send(data) {
      const message = JSON.parse(data)
      if (message.match) this.match = message.match
      this.messages.push(message)
    }
    input(type, fields = {}) {
      this.raw(
        JSON.stringify({ type, match: this.match, seq: ++this.seq, ...fields }),
      )
    }
    raw(data) {
      this.dispatchEvent(new MessageEvent('message', { data }))
    }
    close(code, reason) {
      this.code = code
      this.reason = reason
      this.readyState = 3
      this.dispatchEvent(new Event('close'))
    }
  }
  const old = globalThis.WebSocketPair
  globalThis.WebSocketPair = class {
    client = new Socket()
    server = new Socket()
  }
  t.after(() => {
    globalThis.WebSocketPair = old
  })
  t.mock.method(globalThis, 'setInterval', (fn) => {
    tick = fn
    return 5
  })
  t.mock.method(globalThis, 'clearInterval', () => {
    tick = undefined
  })
  const RealResponse = globalThis.Response
  t.mock.method(globalThis, 'Response', function (body, options) {
    return options.status === 101 ? options : new RealResponse(body, options)
  })
  const room = new Room()
  function connect(id, suffix = '', version = '2') {
    return room.fetch(
      new Request(
        'https://local/api/room?live=1&intro=1&houses=1&v=' + version + suffix,
        {
          headers: {
            'Sec-WebSocket-Protocol': 'raton, ' + id.repeat(32),
            'X-Game-Rules': JSON.stringify(rules),
          },
        },
      ),
    )
  }
  function advance(ms) {
    now += ms
  }
  function step(ms = 50) {
    advance(ms)
    tick?.()
  }
  return { room, connect, step, advance }
}
