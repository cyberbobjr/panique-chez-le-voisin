import { Power, type PowerId } from '../../domain/supplies.ts'

// Storage keys stay fixed even if the artwork changes.
export const powerIcon: Record<PowerId, string> = {
  [Power.speed]: '⚡',
  [Power.disguise]: '🕶️',
  [Power.magnet]: '🧲',
  [Power.clock]: '⏰',
  [Power.feather]: '🪶',
}
export const effectIcons = [
  Power.speed,
  Power.disguise,
  Power.magnet,
  Power.feather,
].map((id) => powerIcon[id])
