import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { parentPort } from 'node:worker_threads'
import { distance, pos } from '../../frontend/domain/grid.ts'
import { defaults } from '../../frontend/domain/rules.ts'
import { Power } from '../../frontend/domain/supplies.ts'
import { roomFixture } from './room.mjs'

// Keep the fake Cloudflare WebSocketPair and timer inside this worker. The
// browser supplies the actual URL and packets. Only its seat secret is synthetic.
const { room, step, advance } = roomFixture({ mock, after() {} })
let starts
let seed = 38
mock.method(Math, 'random', () => seed++ / 2 ** 32)

function open(seat, url) {
  const response = room.fetch(
    new Request(url.replace(/^ws:/, 'http:'), {
      headers: {
        'Sec-WebSocket-Protocol': 'raton, ' + (seat ? 'b' : 'a').repeat(32),
        'X-Game-Rules': JSON.stringify(defaults),
      },
    }),
  )
  assert.equal(response.status, 101)
  if (!seat) starts = room.game.players.map((g) => ({ ...g.p }))
}

// Advance real Room ticks, leaving the connection clock independent. A long
// fast-forward must not turn into a missed heartbeat on a real-time browser.
function play(tenths = 1) {
  for (let i = 0; i < tenths * 2; i++) step(0)
}

function target(floor, kind) {
  const item = [...floor.items].find(([, value]) => value === kind)
  assert.ok(item, 'Missing ' + kind)
  return item[0]
}

function scenario(name, seat) {
  const { players, captured, duel } = room.game
  const [a, b] = players
  const owner = a.owners[0]
  const park = () => {
    owner.enemy = pos(
      a.floor.tiles.findIndex(
        (tile, n) => !tile && players.every((g) => distance(g.p, pos(n)) > 6),
      ),
    )
    owner.ez = 0
    owner.waypoint = -1
  }
  const pickup = (player) => {
    const n = target(player.floor, 'coin')
    player.p = pos(n)
    park()
    play()
    assert.ok(!player.floor.items.has(n))
  }
  switch (name) {
    case 'opening':
      // Start 2–1. The second player can catch up while the first is out.
      pickup(a)
      pickup(a)
      pickup(b)
      break
    case 'capture':
      if (!captured.some(Boolean) && !duel?.immunity[seat])
        players.forEach((g, i) => {
          g.p = { ...starts[i] }
        })
      owner.enemy = { ...players[seat].p }
      owner.waypoint = -1
      play()
      break
    case 'catch-up':
      pickup(b)
      break
    case 'return':
      play(50)
      break
    case 'timeout':
      for (const g of players) g.time = 1 / 60
      play()
      break
    case 'power': {
      const n = target(a.floor, Power.feather)
      for (const g of players) g.p = pos(n)
      park()
      play()
      assert.ok(!a.floor.items.has(n))
      break
    }
    case 'all-but-one':
      // Consume actual generated coins. No forced scores, decisions or receipts.
      for (let i = 0; i < a.total - 1; i++) pickup(i < 11 ? a : b)
      break
    case 'last':
      for (const g of players) g.p = pos(target(g.floor, 'coin'))
      park()
      play()
      break
    case 'stairs':
      park()
      players[seat].p = pos(a.floor.up)
      play()
      break
    case 'state':
    case 'replay':
      break
    default:
      throw Error(name)
  }
  return {
    seed: a.seed,
    match: room.match,
    positions: players.map((g) => g.p),
    bank: a.bank,
    round: a.round,
    floors: players.map((g) => g.z),
    feathers: players.map((g) => g.silence > 0),
    scores: players.map((g) => g.score),
    time: a.time,
    captured,
    result: duel?.result,
    immunity: duel?.immunity,
  }
}

const settled = []
let last = performance.now()
parentPort.on('message', ({ id, name, seat, data }) => {
  try {
    const now = performance.now()
    advance(now - last)
    last = now
    let state
    if (name === 'open') open(seat, data)
    else if (name === 'input') {
      room.sockets[seat].raw(data)
      if (room.inputs[seat].action) play()
    } else state = scenario(name, seat)
    const packets = room.sockets.map((socket, i) => {
      const batch = socket?.messages.splice(0) ?? []
      // Only deliver the latest board after fast-forwarding. Keep all handshake
      // and command responses. Re-send the exact final frame on request.
      if (name === 'open' || name === 'input') return batch
      if (batch.at(-1)?.frame?.duel?.result) settled[i] = batch.at(-1)
      return name === 'replay' ? [settled[i]] : batch.slice(-1)
    })
    parentPort.postMessage({ id, state, packets })
  } catch (error) {
    parentPort.postMessage({ id, error: error.stack })
  }
})
