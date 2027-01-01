import type { Entry } from '../schema.ts'

export default {
  id: 'blackout',
  slot: 0,
  game: {
    effect: 'blackout',
    firstTier: 2,
    duration: 'duration',
    reward: false,
    sound: 'bonus',
    excludeFast: false,
    maxOwners: 8,
  },
  art: { style: 'blackout' },
  text: { name: 'ev.blackout', tip: 'ev.tip.blackout' },
} as const satisfies Entry<'events'>
