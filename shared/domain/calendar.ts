// The house's event calendar: the running event, its phase and its items.
import { events } from './catalog.generated.ts'

export type EventKind = (typeof events)[keyof typeof events]['id']
export type Calendar = {
  kind: EventKind
  phase: 'off' | 'calm' | 'warning' | 'active'
  left: number
  duration: number
  serial: number
  earned: number
  collected: number
  lived: boolean
  darkFinish: boolean
  items: { z: number; n: number; taken: boolean; pop: number }[]
}
