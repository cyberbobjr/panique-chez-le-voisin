import { encodeFrame } from '../shared/application/feedback-codec.ts'
import type { Command } from '../shared/application/duo-protocol.ts'
import { Duo, still } from '../shared/domain/duo.ts'
import { Game } from '../shared/domain/game.ts'
import { daily } from '../shared/domain/mischief.ts'
import { duelSettings } from '../shared/domain/rules.ts'
import { chooseTheme } from '../shared/domain/settings.ts'
import type { HousePlan } from './room-admission.ts'
import {
  accepts,
  enter,
  type Clock,
  type Live,
  type Peer,
} from './room-state.ts'

// The room's rules: seats, timers, results and messages. No Cloudflare and no
// globals: time and randomness come in through `Clock`.
export type Outcome = 'open' | 'closed'

const IDLE_MS = 300_000
const SILENT_MS = 7_000
const HELD_MS = 1_000
const COOP_RETURN_S = 60

export function openRoom(plan: HousePlan, clock: Clock, now: number): Live {
  const game = house(plan, undefined, clock)
  const live: Live = {
    phase: 'introducing',
    game,
    match: '',
    theme: plan.theme,
    seats: [],
    peers: [null, null],
    inputs: [still(), still()],
    heartbeat: [0, 0],
    lastMove: [0, 0],
    ready: [false, false],
    rematch: [false, false],
    left: [false, false],
    frameNo: 0,
    idleUntil: Infinity,
    reconnectBy: new Map(),
  }
  installHouse(live, game, clock, now)
  return live
}

// Reserves the next seat for a secret and dresses it when asked.
export function seatPlayer(
  live: Live,
  secret: string,
  dress?: { animal: number; costume: number },
): number {
  live.seats.push(secret)
  const seat = live.seats.length - 1
  if (dress) live.game.dress(seat, dress.animal, dress.costume)
  return seat
}

// Replaces a seat's socket. The previous one is closed after the new one is
// in place, so its close event cannot drop the new seat.
export function attach(live: Live, seat: number, peer: Peer, now: number) {
  const previous = live.peers[seat]
  live.peers[seat] = peer
  live.heartbeat[seat] = now
  live.reconnectBy.delete(seat)
  if (previous) {
    live.inputs = [still(), still()]
    previous.close(1000)
  }
}

// What a newly attached seat hears, then the state it needs.
export function welcome(live: Live, seat: number, now: number, clock: Clock) {
  send(live, seat, { seat, mode: live.game.mode, live: true })
  if (live.phase === 'result') return showResult(live, clock, now)
  if (connected(live)) {
    live.idleUntil =
      live.phase === 'introducing' || live.phase === 'paused'
        ? now + IDLE_MS
        : Infinity
    if (live.phase === 'introducing') present(live)
    else sendFrames(live)
    if (live.phase === 'paused' && !live.game.players[0].cleared)
      notify(live, 'pause')
  } else if (live.seats.length === 2) {
    if (live.phase !== 'introducing') sendFrames(live)
    notify(live, 'lost')
  } else live.idleUntil = now + IDLE_MS
}

// Applies the idle and reconnect deadlines against the given time.
export function expire(live: Live, now: number): Outcome {
  if (now >= live.idleUntil) return 'closed'
  for (const [seat, deadline] of live.reconnectBy) {
    if (now < deadline) continue
    if (!live.game.duel || live.phase === 'introducing') return 'closed'
    live.game.forfeit(seat)
    settle(live, now)
    return 'open'
  }
  return 'open'
}

// One seat's command. The caller has already checked match and order.
export function command(
  live: Live,
  seat: number,
  intent: Command,
  now: number,
  clock: Clock,
): Outcome {
  if (!accepts(live.phase, intent.type, connected(live))) return 'open'
  switch (intent.type) {
    case 'leave':
      return leave(live, seat, now)
    case 'rematch':
      if (!live.left.some(Boolean) && !live.rematch[seat]) {
        live.rematch[seat] = true
        showResult(live, clock, now)
      }
      return 'open'
    case 'begin':
      live.ready[seat] = true
      if (live.ready.every(Boolean)) {
        enter(live, 'playing')
        live.idleUntil = Infinity
        sendFrames(live)
      }
      return 'open'
    case 'pause':
      enter(live, 'paused')
      live.idleUntil = now + IDLE_MS
      live.inputs = [still(), still()]
      notify(live, 'pause')
      return 'open'
    case 'resume':
      if (live.game.players[0].cleared) {
        const next = live.game.next()
        enter(live, 'introducing')
        installHouse(live, next, clock, now)
        present(live)
      } else {
        enter(live, 'playing')
        live.idleUntil = Infinity
        sendFrames(live)
      }
      return 'open'
    case 'input':
      if (!live.game.captured[seat]) {
        live.lastMove[seat] = now
        live.inputs[seat] = {
          x: intent.x,
          y: intent.y,
          action: live.inputs[seat].action || intent.action,
        }
      }
      return 'open'
  }
}

// One tick: expiry, silence, held inputs, fixed simulation steps, frame
// cadence. Expiry runs first, against the given time.
export function step(live: Live, now: number): Outcome {
  if (expire(live, now) === 'closed') return 'closed'
  const game = live.game
  for (let i = 0; i < 2; i++) {
    const peer = live.peers[i]
    const input = live.inputs[i]
    // Held directions are repeated every 500 ms. Stop before a lost link can
    // carry a raccoon across the house.
    if (
      game.captured[i] ||
      ((input.x || input.y || input.action) &&
        now - live.lastMove[i] > HELD_MS)
    )
      live.inputs[i] = still()
    if (peer && now - live.heartbeat[i] >= SILENT_MS) {
      lost(live, i, now)
      peer.close(4001, 'timeout')
    }
  }
  if (live.phase !== 'playing' || !connected(live)) return 'open'
  for (let i = 0; i < 3; i++) {
    game.tick(1 / 60, live.inputs)
    for (const input of live.inputs) input.action = false
  }
  if (game.duel?.result) {
    settle(live, now)
    return 'open'
  }
  const lead = game.players[0]
  if (++live.frameNo % 2 === 0 || lead.result) sendFrames(live)
  if (lead.result) {
    if (!lead.cleared) return 'closed'
    enter(live, 'paused')
    live.inputs = [still(), still()]
    live.idleUntil = now + IDLE_MS
  }
  return 'open'
}

// A seat lost its socket: the room waits for it, or moves on when it cannot.
export function lost(live: Live, seat: number, now: number) {
  live.peers[seat] = null
  live.heartbeat[seat] = 0
  live.inputs = [still(), still()]
  if (live.phase === 'result') return
  const seconds = live.game.duel
    ? duelSettings(live.game.players[0].rules).reconnect
    : COOP_RETURN_S
  live.reconnectBy.set(seat, now + seconds * 1000)
  live.idleUntil = Infinity
  notify(live, 'lost')
}

function leave(live: Live, seat: number, now: number): Outcome {
  if (live.phase === 'result') {
    live.left[seat] = true
    live.rematch = [false, false]
    const peer = live.peers[seat]
    live.peers[seat] = null
    peer?.close(1000, 'end')
    if (live.left.every(Boolean)) return 'closed'
    sendFrames(live)
    return 'open'
  }
  if (live.game.duel && live.phase !== 'introducing') {
    live.game.forfeit(seat)
    settle(live, now)
    return 'open'
  }
  return 'closed'
}

function settle(live: Live, now: number) {
  enter(live, 'result')
  live.inputs = [still(), still()]
  live.reconnectBy.clear()
  live.idleUntil = now + IDLE_MS
  sendFrames(live)
}

function showResult(live: Live, clock: Clock, now: number) {
  if (!connected(live) || !live.rematch.every(Boolean)) {
    sendFrames(live)
    return
  }
  const game = live.game
  const [lead] = game.players
  const next = house(
    {
      mode: game.mode,
      style: game.style,
      rules: lead.rules,
      night: lead.night,
      theme: live.theme,
      lastTheme: lead.theme,
    },
    lead.seed,
    clock,
  )
  game.players.forEach((g, i) => next.dress(i, g.animal, g.costume))
  enter(live, 'introducing')
  installHouse(live, next, clock, now)
  present(live)
}

// Builds a house from its plan. The random draw comes first, as always.
function house(
  plan: HousePlan,
  previousSeed: number | undefined,
  clock: Clock,
): Duo {
  let seed = Math.floor(clock.random() * 4294967296)
  if (seed === previousSeed) seed = (seed + 1) >>> 0
  const theme = chooseTheme(
    plan.rules,
    plan.mode,
    plan.theme,
    seed,
    plan.lastTheme,
  )
  const lead = new Game({
    difficulty: plan.mode,
    seed,
    round: 1,
    bank: 0,
    rules: plan.rules,
    previous: [],
    theme,
  })
  lead.night = plan.night
  return new Duo(plan.mode, plan.rules, lead, plan.style)
}

// Makes a house the current one and resets the per-house state. Seats,
// sockets and the heartbeat carry over.
function installHouse(live: Live, game: Duo, clock: Clock, now: number) {
  live.game = game
  live.match = clock.uuid()
  game.players[0].feats.mission = daily(now)
  live.frameNo = 0
  live.ready = [false, false]
  live.rematch = [false, false]
  live.left = [false, false]
  live.inputs = [still(), still()]
  live.reconnectBy.clear()
  live.idleUntil = now + IDLE_MS
}

function connected(live: Live): boolean {
  return live.peers.every((p) => p?.readyState === 1)
}

function send(live: Live, seat: number, payload: object) {
  const peer = live.peers[seat]
  if (peer?.readyState === 1)
    peer.send(
      JSON.stringify({ match: live.match, style: live.game.style, ...payload }),
    )
}

function notify(live: Live, event: string) {
  for (const peer of live.peers)
    if (peer?.readyState === 1) peer.send(JSON.stringify({ event }))
}

function present(live: Live) {
  for (let i = 0; i < 2; i++)
    send(live, i, {
      preview: encodeFrame(live.game.frame(i, true)),
      ready: live.ready[i],
    })
}

function sendFrames(live: Live) {
  const game = live.game
  live.peers.forEach((peer, i) => {
    if (peer?.readyState !== 1) return
    const frame = encodeFrame(game.frame(i))
    send(
      live,
      i,
      game.duel?.result
        ? { frame, rematch: live.rematch[i], closed: live.left.some(Boolean) }
        : { frame },
    )
  })
}
