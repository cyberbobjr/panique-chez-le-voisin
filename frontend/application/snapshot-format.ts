import type { Layout } from '../../shared/domain/layout.ts'
import type { Rules } from '../../shared/domain/rules.ts'
import type { Kind } from '../../shared/domain/neighbors.ts'
import type { Result } from '../../shared/domain/feedback.ts'
import type { Pickup, Sources } from '../../shared/domain/supplies.ts'
import type { Device, Mechanism } from '../../shared/domain/mechanism.ts'
import type { EventKind } from '../../shared/domain/calendar.ts'

// Shape of a schema 5 save, as written to storage. Field order follows 1.9.1.
export const SCHEMA = 5

export type Point = { x: number; y: number }

export type SaveFile = {
  schema: typeof SCHEMA
  game: SaveGame
  layout?: Layout
}

export type SaveGame = {
  started: boolean
  wonRecorded: boolean
  feats: SaveFeats
  neighborhood: SaveNeighborhood
  kit: SaveKit
  night: boolean
  theme: number
  mode: number
  generator: number
  mechanisms: SaveMechanism[][]
  motion: SaveMotion
  calendar: SaveCalendar
  animal: number
  costume: number
  bananas: number
  slow: number
  bonusCoins: number
  owners: SaveOwner[]
  hidingSpot: number
  difficulty: number
  seed: number
  floors: SaveFloor[]
  z: number
  p: Point
  score: number
  rules: Rules
  time: number
  speed: number
  ghost: number
  magnet: number
  silence: number
  flash: number
  message: string
  hidden: boolean
  facing: number
  moving: boolean
  quiet: boolean
  pulse: number
  round: number
  bank: number
  stride: number
  elapsed: number
  result: Result
  grace: number
  randomState: number
  powerSources?: Sources
}

export type SaveFeats = {
  hides: number
  escapes: number
  traps: number
  tricks: number
  treasures: number
  mission: number
}

export type SaveKit = {
  box: boolean
  toy: boolean
  soap: boolean
  treat: boolean
}

export type SaveTrace = {
  x: number
  y: number
  z: number
  id: number
  left: number
  life: number
  flour?: boolean
}

export type SaveDog = {
  p: Point
  z: number
  angle: number
  phase: string
  left: number
  cooldown: number
  target: number
  waypoint: number
  trail: number
}

export type SaveNeighborhood = {
  dog: SaveDog | null
  tracks: SaveTrace[]
  scents: SaveTrace[]
  treat: number
  awards: string[]
  serial: number
}

export type SaveSpecial = {
  phase: string
  left: number
  cooldown: number
  focus: number
  job: string
  trail: number
  escaped: boolean
}

export type SaveOwner = {
  kind: Kind
  special: SaveSpecial
  enemy: Point
  angle: number
  target: number
  ez: number
  goalZ: number
  hunt: number
  notice: number
  heard: number
  destination: number
  waypoint: number
  slip: number
  second: boolean
}

export type SaveProps = {
  tv: number
  alarm: number
  box: number
  toy: number
  soap: number
  gold: number
  door: number
  mate: number
  screen: number
  ring: number
  closed: number
  decoy: number
  puddle: number
  bubbles: number
  victims: number
}

export type SaveFloor = {
  fun: SaveProps
  items: [number, Pickup][]
  up: number
  down: number
  vents: [number, number]
  chest: number
  key: number
  banana: number
  webs: number[]
  peels: number[]
  unlocked: boolean
}

export type SaveMechanism = {
  kind: Device
  n: number
  cells: number[]
  p: Point
  angle: number
  phase: Mechanism['phase']
  t: number
  pulse: number
  temporary?: boolean
  trips?: number
}

export type SaveMotion = {
  vx: number
  vy: number
  bump: number
  immunity: number
  sticky: number
  chocolate: boolean
  flour: number
  floured: boolean
  jet: number
  jump: number
  from: number
  to: number
  entry: number
  crossing: number
  noisy: boolean
  scan: number
  spotted: boolean
  patch: number
}

export type SaveCalendar = {
  phase: 'off' | 'calm' | 'warning' | 'active'
  kind: EventKind
  left: number
  duration: number
  serial: number
  earned: number
  collected: number
  items: { z: number; n: number; taken: boolean; pop: number }[]
  lived: boolean
  darkFinish: boolean
}
