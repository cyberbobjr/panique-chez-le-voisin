import type { Command } from '../shared/application/duo-protocol.ts'
import type { Duo, Input } from '../shared/domain/duo.ts'

// Room lifecycle and the single table that says which seat commands a phase
// accepts. Anything not listed here is refused and ignored, as before.
export type Phase = 'introducing' | 'playing' | 'paused' | 'result'
export type CommandType = Command['type']

// The part of a WebSocket the room uses. Tests pass plain objects.
export interface Peer {
  readonly readyState: number
  send(data: string): void
  close(code?: number, reason?: string): void
}

// Time and randomness are injected so the room can be run without Cloudflare.
export interface Clock {
  now(): number
  random(): number
  uuid(): string
}

// A live room. Seats, sockets and timers are mutated in place by the
// simulation, as the tick loop always did.
export interface Live {
  phase: Phase
  game: Duo
  match: string
  theme: number
  seats: string[]
  peers: (Peer | null)[]
  inputs: Input[]
  heartbeat: number[]
  lastMove: number[]
  ready: boolean[]
  rematch: boolean[]
  left: boolean[]
  frameNo: number
  idleUntil: number
  reconnectBy: Map<number, number>
}

export type RoomState = { phase: 'empty' } | Live

const ACCEPTED: Record<Phase, readonly CommandType[]> = {
  introducing: ['begin', 'leave'],
  playing: ['pause', 'input', 'leave'],
  paused: ['resume', 'leave'],
  result: ['rematch', 'leave'],
}

// Commands that need both seats connected. Leave and rematch never do.
const NEEDS_LINK: readonly CommandType[] = ['begin', 'pause', 'resume', 'input']

export function accepts(
  phase: Phase,
  type: CommandType,
  linked: boolean,
): boolean {
  return (
    ACCEPTED[phase].includes(type) && (linked || !NEEDS_LINK.includes(type))
  )
}

const MOVES: Record<Phase, readonly Phase[]> = {
  introducing: ['playing'],
  playing: ['paused', 'result'],
  paused: ['playing', 'introducing', 'result'],
  result: ['introducing'],
}

export function canMove(from: Phase, to: Phase): boolean {
  return MOVES[from].includes(to)
}

export function enter(live: Pick<Live, 'phase'>, to: Phase): void {
  if (!canMove(live.phase, to))
    throw new Error(`Illegal room transition: ${live.phase} to ${to}`)
  live.phase = to
}
