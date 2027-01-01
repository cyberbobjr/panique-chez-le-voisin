import type { powers, objects, traps } from './catalog.generated.ts'
export const GameResult = {
  victory: 'result.victory',
  caught: 'result.caught',
  timeout: 'result.timeout',
} as const
export type Result = '' | (typeof GameResult)[keyof typeof GameResult]
export const MessageId = {
  thanks: 'message.thanks',
  placed: 'message.placed',
  seen: 'message.seen',
  slip: 'message.slip',
  found: 'message.found',
  occupied: 'message.occupied',
  ground: 'floor.short',
  floor: 'floor.title',
} as const
type ObjectItem = (typeof objects)[keyof typeof objects]
type Trap = (typeof traps)[keyof typeof traps]
export type Message =
  | ''
  | (typeof MessageId)[keyof typeof MessageId]
  | `power.${keyof typeof powers}`
  | `trap.${Exclude<Trap, { source: 'soap' }>['id']}`
  | `object.${Exclude<ObjectItem, { effect: 'stairs' | 'hide' }>['id']}`
  | `object.locked.${Extract<ObjectItem, { effect: 'chest' }>['id']}`

// Usage event reported when a run ends.
export function resultOutcome(result: Result): 'caught' | 'timeout' | 'win' {
  if (result === GameResult.caught) return 'caught'
  if (result === GameResult.timeout) return 'timeout'
  return 'win'
}

// Plays a named sound cue. The browser adapter maps the names to audio.
export type Cue = (name: string) => void

// What a player shows and plays: the message line, its flash and the cues.
export interface Feedback {
  sound: Cue
  flash: number
  message: Message
  notify: (message: Message) => void
}
