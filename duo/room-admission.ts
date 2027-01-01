import {
  DUO_PARAMS,
  parseCommand,
  type Command,
} from '../shared/application/duo-protocol.ts'
import type { PlayStyle } from '../shared/domain/duo.ts'
import { isChoice, isHouse } from '../shared/domain/houses.ts'
import { traitsOf } from '../shared/domain/modes.ts'
import { validRules, type Rules } from '../shared/domain/rules.ts'
import type { Live } from './room-state.ts'

// Who may join, rejoin or send to a room. Pure: the Worker passes the headers
// and the clock-checked room, and gets back a status or a plan.
export type Refusal = 403 | 404 | 409 | 503
export type Checked<T> = { ok: true; value: T } | { ok: false; status: Refusal }

export interface Envelope {
  secret: string
  params: URLSearchParams
}

export interface HousePlan {
  mode: number
  style: PlayStyle
  rules: Rules
  night: boolean
  theme: number
  lastTheme: number
}

export interface Entry {
  // Present only when this request opens a new room.
  plan?: HousePlan
  seat: number
  fresh: boolean
  dress?: { animal: number; costume: number }
}

const refuse = (status: Refusal) => ({ ok: false as const, status })

// Reads the reserved seat secret and rejects stale or repeated parameters.
export function readEnvelope(
  protocol: string | null,
  params: URLSearchParams,
): Checked<Envelope> {
  const secret = protocol?.match(/^raton,\s*([0-9a-f]{32})$/)?.[1]
  if (!secret) return refuse(403)
  const keys = [...params.keys()]
  if (
    Object.entries(DUO_PARAMS).some(
      ([key, value]) => params.get(key) !== value,
    ) ||
    new Set(keys).size !== keys.length
  )
    return refuse(409)
  return { ok: true, value: { secret, params } }
}

const SEED_PATTERN = /^(0|[1-9]\d*)$/

// Decides the seat for one request. `room` is the room after expiry, if any.
export function decide(
  { secret, params }: Envelope,
  room: Pick<Live, 'seats' | 'left'> | undefined,
  rulesHeader: string | null,
): Checked<Entry> {
  const resume = params.has('resume')
  const mode = params.get('create')
  const style = params.get('style')
  const seats = room?.seats ?? []
  const seat = seats.indexOf(secret)
  if (resume !== (seat >= 0)) return refuse(409)
  if (resume && (params.get('resume') !== '1' || room?.left[seat]))
    return refuse(409)

  let plan: HousePlan | undefined
  if (!room) {
    const theme = params.get('theme') ?? '0'
    const last = params.get('lastTheme') ?? ''
    if (
      mode === null ||
      !/^[0-4]$/.test(mode) ||
      !SEED_PATTERN.test(theme) ||
      !isChoice(Number(theme)) ||
      (style !== 'coop' && style !== 'duel') ||
      (style === 'duel' && !traitsOf(Number(mode))?.duel)
    )
      return refuse(404)
    let rules: unknown
    try {
      rules = JSON.parse(rulesHeader || 'null')
    } catch {
      return refuse(503)
    }
    if (!validRules(rules)) return refuse(503)
    plan = {
      mode: Number(mode),
      style,
      rules,
      night: params.get('night') === '1',
      theme: Number(theme),
      lastTheme:
        SEED_PATTERN.test(last) && isHouse(Number(last)) ? Number(last) : -1,
    }
  } else if (mode !== null || style !== null) return refuse(409)

  if (seat >= 0) return { ok: true, value: { seat, fresh: false } }
  if (seats.length >= 2) return refuse(409)
  const dress =
    params.has('animal') && params.has('costume')
      ? {
          animal: Number(params.get('animal')),
          costume: Number(params.get('costume')),
        }
      : undefined
  return {
    ok: true,
    value: { plan, seat: seats.length, fresh: true, dress },
  }
}

// One socket's inbound gate: at most 60 frames a second, text of at most 256
// characters, and commands that carry the room match and an increasing seq.
export class Pace {
  private count = 0
  private seq = -1
  private windowStart: number

  constructor(windowStart: number) {
    this.windowStart = windowStart
  }

  admits(data: unknown, now: number): boolean {
    if (now - this.windowStart >= 1000) {
      this.count = 0
      this.windowStart = now
    }
    return (
      ++this.count <= 60 &&
      typeof data === 'string' &&
      data.length <= 256
    )
  }

  command(raw: string, match: string): Command | undefined {
    const intent = parseCommand(raw)
    if (!intent || intent.match !== match || intent.seq <= this.seq)
      return undefined
    this.seq = intent.seq
    return intent
  }
}
