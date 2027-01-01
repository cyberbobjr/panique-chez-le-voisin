import { badges } from './catalog.generated.ts'
import type { Game } from './game.ts'
type Badge = (typeof badges)[keyof typeof badges]
export type HouseSignal = Extract<Badge, { scope: 'house' }>['signal']
type ProfileSignal = Extract<Badge, { scope: 'profile' }>['signal']
const all = Object.values(badges)
export const houseBadges = all.filter((b) => b.scope === 'house')
export const milestones = all.filter((b) => b.scope === 'feat')
const permanent = all.filter((b) => b.scope === 'profile')

export function unlocks(signal: ProfileSignal, count = 1) {
  return permanent
    .filter(
      (b) =>
        b.signal === signal &&
        (signal === 'night' ? count === b.threshold : count >= b.threshold),
    )
    .map((b) => b.id)
}

// Pay the object only once even when several badges observe the same action.
export function grant(g: Game, signal: ProfileSignal, amount = 0, count = 1) {
  const ids = unlocks(signal, count)
  if (!ids.length && amount) g.onReward('', amount)
  ids.forEach((id, i) => g.onReward(id, i ? 0 : amount))
}
