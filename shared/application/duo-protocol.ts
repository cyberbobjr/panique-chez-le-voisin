import { decodeFrame, encodeFrame } from './feedback-codec.ts'
import type { DuoFrame, Input, Partner, PlayStyle } from '../domain/duo.ts'
import type { Game } from '../domain/game.ts'
import { validRules } from '../domain/rules.ts'

// Shared by the browser client and the room Worker. The wire format is the v2
// protocol: changing a field or a constant here changes what old clients send.
export const DUO_PARAMS = {
  live: '1',
  v: '2',
  intro: '1',
  houses: '1',
} as const

export type WireFrame = ReturnType<typeof encodeFrame>
export type Command = {
  seq: number
  match: string
} & (
  | { type: 'begin' | 'pause' | 'resume' | 'leave' | 'rematch' }
  | ({ type: 'input' } & Input)
)

export type ServerMessage =
  | { kind: 'event'; event: 'pong' | 'pause' | 'lost' }
  | {
      kind: 'seat'
      match: string
      style: PlayStyle
      seat: number
      mode: number
      live: boolean
    }
  | {
      kind: 'preview'
      match: string
      style: PlayStyle
      frame: DuoFrame
      ready: boolean
    }
  | {
      kind: 'frame'
      match: string
      frame: DuoFrame
      rematch: boolean
      closed: boolean
    }

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v)
const int = (v: unknown, min: number, max = Infinity): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max
const bool = (v: unknown): v is boolean => typeof v === 'boolean'
const point = (v: unknown) => isRecord(v) && num(v.x) && num(v.y)
const pair = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(num)
const styles = ['coop', 'duel']
const events = ['pong', 'pause', 'lost']
const reasons = ['coins', 'timeout', 'forfeit']

// Hand-written checks of the fields the client reads. Extra fields are allowed
// so that a newer server can add data; the game only reads the fields below.
// Nested simulation records are checked for their container type only.
function validDuel(d: unknown) {
  return (
    isRecord(d) &&
    Array.isArray(d.scores) &&
    d.scores.length === 2 &&
    d.scores.every(num) &&
    num(d.earned) &&
    pair(d.respawn) &&
    pair(d.immunity) &&
    (d.result === null ||
      (isRecord(d.result) &&
        (d.result.winner === null ||
          d.result.winner === 0 ||
          d.result.winner === 1) &&
        typeof d.result.reason === 'string' &&
        reasons.includes(d.result.reason)))
  )
}

function validPartner(o: unknown) {
  return (
    isRecord(o) &&
    point(o.p) &&
    int(o.z, 0) &&
    int(o.animal, 0) &&
    int(o.costume, 0) &&
    bool(o.boxed) &&
    bool(o.hidden) &&
    bool(o.captured) &&
    (o.respawn === undefined || num(o.respawn)) &&
    (o.jump === undefined || num(o.jump)) &&
    (o.sticky === undefined || num(o.sticky)) &&
    (o.sheltered === undefined || bool(o.sheltered))
  )
}

function validOwner(o: unknown) {
  return (
    isRecord(o) &&
    typeof o.kind === 'string' &&
    isRecord(o.special) &&
    point(o.enemy) &&
    int(o.ez, 0) &&
    ['angle', 'hunt', 'slip', 'notice', 'heard'].every((k) => num(o[k]))
  )
}

function validFloor(f: unknown) {
  return (
    isRecord(f) &&
    isRecord(f.fun) &&
    bool(f.unlocked) &&
    num(f.key) &&
    num(f.banana) &&
    Array.isArray(f.items) &&
    f.items.every(
      (e) =>
        Array.isArray(e) &&
        e.length === 2 &&
        num(e[0]) &&
        typeof e[1] === 'string',
    ) &&
    Array.isArray(f.webs) &&
    f.webs.every(num) &&
    Array.isArray(f.peels) &&
    f.peels.every(num)
  )
}

function validSelf(s: unknown) {
  return (
    isRecord(s) &&
    point(s.p) &&
    int(s.z, 0) &&
    int(s.animal, 0) &&
    int(s.costume, 0) &&
    int(s.theme, 0) &&
    [
      'score',
      'time',
      'bananas',
      'ghost',
      'elapsed',
      'magnet',
      'speed',
      'slow',
      'silence',
      'flash',
      'hidingSpot',
      'facing',
    ].every((k) => num(s[k])) &&
    ['hidden', 'moving', 'quiet', 'night'].every((k) => bool(s[k])) &&
    typeof s.result === 'string' &&
    typeof s.message === 'string' &&
    ['kit', 'feats', 'neighborhood', 'motion', 'calendar'].every((k) =>
      isRecord(s[k]),
    ) &&
    Array.isArray(s.mechanisms) &&
    (s.powerSources === undefined || isRecord(s.powerSources))
  )
}

export function validWireFrame(value: unknown): value is WireFrame {
  return (
    isRecord(value) &&
    int(value.seed, 0, 4294967295) &&
    int(value.mode, 0, 4) &&
    int(value.round, 0) &&
    num(value.bank) &&
    validRules(value.rules) &&
    (value.duel === undefined || validDuel(value.duel)) &&
    Array.isArray(value.sounds) &&
    value.sounds.every((s) => typeof s === 'string') &&
    bool(value.captured) &&
    validPartner(value.partner) &&
    Array.isArray(value.owners) &&
    value.owners.length >= 1 &&
    value.owners.length <= 8 &&
    value.owners.every(validOwner) &&
    validFloor(value.floor) &&
    validSelf(value.self)
  )
}

const styleOf = (v: unknown): v is PlayStyle =>
  typeof v === 'string' && styles.includes(v)

// Parses one message from the room. Returns undefined for anything the client
// must not act on, so a refused frame never reaches the displayed game.
export function parseServerMessage(raw: string): ServerMessage | undefined {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return
  }
  if (!isRecord(data)) return
  const { event } = data
  if (typeof event === 'string') {
    if (events.includes(event))
      return { kind: 'event', event: event as 'pong' | 'pause' | 'lost' }
    return
  }
  const { match, style } = data
  if (typeof match !== 'string') return
  if ('seat' in data) {
    if (
      !styleOf(style) ||
      !int(data.seat, 0, 1) ||
      !int(data.mode, 0, 4) ||
      !bool(data.live)
    )
      return
    return {
      kind: 'seat',
      match,
      style,
      seat: data.seat,
      mode: data.mode,
      live: data.live,
    }
  }
  if ('preview' in data) {
    if (
      !styleOf(style) ||
      !bool(data.ready) ||
      !validWireFrame(data.preview)
    )
      return
    return {
      kind: 'preview',
      match,
      style,
      frame: decodeFrame(data.preview),
      ready: data.ready,
    }
  }
  if ('frame' in data) {
    if (
      !styleOf(style) ||
      !validWireFrame(data.frame) ||
      (data.rematch !== undefined && !bool(data.rematch)) ||
      (data.closed !== undefined && !bool(data.closed))
    )
      return
    return {
      kind: 'frame',
      match,
      frame: decodeFrame(data.frame),
      rematch: data.rematch === true,
      closed: data.closed === true,
    }
  }
}

// Parses one command from a seat. Unknown keys are refused here: the Room
// keeps its strict v2 command checks.
export function parseCommand(raw: string): Command | undefined {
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

// The displayed game takes the frame's own fields, copied one by one.
export function applyFrame(g: Game, frame: DuoFrame) {
  const s = frame.self
  g.calendar = s.calendar
  g.mechanisms = s.mechanisms
  g.motion = s.motion
  g.night = s.night
  g.feats = s.feats
  g.kit = s.kit
  g.quiet = s.quiet
  g.neighborhood = s.neighborhood
  g.p = { x: s.p.x, y: s.p.y }
  g.z = s.z
  g.score = s.score
  g.time = s.time
  g.result = s.result
  g.hidden = s.hidden
  g.hidingSpot = s.hidingSpot
  g.bananas = s.bananas
  g.ghost = s.ghost
  g.moving = s.moving
  g.facing = s.facing
  g.elapsed = s.elapsed
  g.animal = s.animal
  g.costume = s.costume
  g.magnet = s.magnet
  g.speed = s.speed
  g.slow = s.slow
  g.silence = s.silence
  g.theme = s.theme
  g.flash = s.flash
  g.message = s.message
  if (s.powerSources !== undefined) g.powerSources = s.powerSources
  const f = frame.floor
  g.floor.fun = f.fun
  g.floor.unlocked = f.unlocked
  g.floor.key = f.key
  g.floor.banana = f.banana
  g.floor.items = new Map(f.items)
  g.floor.peels = new Set(f.peels)
  g.floor.webs = new Set(f.webs)
  frame.owners.forEach((o, i) => {
    const owner = g.owners[i]
    owner.kind = o.kind
    owner.special = o.special
    owner.enemy = { x: o.enemy.x, y: o.enemy.y }
    owner.ez = o.ez
    owner.angle = o.angle
    owner.hunt = o.hunt
    owner.slip = o.slip
    owner.notice = o.notice
    owner.heard = o.heard
  })
}

export function partnerOf(frame: DuoFrame): Partner {
  const o = frame.partner
  return {
    respawn: o.respawn,
    jump: o.jump,
    sticky: o.sticky,
    sheltered: o.sheltered,
    p: { x: o.p.x, y: o.p.y },
    z: o.z,
    animal: o.animal,
    costume: o.costume,
    boxed: o.boxed,
    hidden: o.hidden,
    captured: o.captured,
  }
}
