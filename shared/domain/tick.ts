// One tick of a house. Every play style runs the same steps in the same order:
// clock, mechanisms, moves, events, an early outcome, patrols, captures and
// the end of events. A strategy supplies only what differs per style.
import type { Scene } from './house-state.ts'
import { advanceEvents, endEvents } from './events.ts'
import { advanceMechanisms } from './mechanics.ts'
import type { Decide } from './pickups.ts'

export type Input = { x: number; y: number; action: boolean }

export interface TickStrategy {
  readonly players: Scene[]
  readonly captured?: boolean[]
  readonly decide?: Decide
  // False when the step must not run, because the house already has an outcome.
  begin(dt: number): boolean
  // False when the clock ends the house; the strategy has settled it then.
  clock(dt: number): boolean
  move(dt: number, inputs: Input[]): void
  // True when the outcome was settled before the patrols move.
  settledEarly(): boolean
  // The player whose patrols move this tick.
  patroller(): number
  settle(): void
  finished(): boolean
}

export function tickHouse(s: TickStrategy, dt: number, inputs: Input[]) {
  if (!s.begin(dt) || !s.clock(dt)) return
  advanceMechanisms(s.players, dt)
  s.move(dt, inputs)
  advanceEvents(s.players, dt, s.captured, s.decide)
  if (s.settledEarly()) return
  const i = s.patroller()
  const other = s.captured?.[1 - i] ? undefined : s.players[1 - i]
  s.players[i].advancePatrols(dt, other)
  s.settle()
  if (s.finished()) endEvents(s.players)
}
