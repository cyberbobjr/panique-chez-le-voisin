import type { Entry } from '../schema.ts'

export default {
  id: 'clean',
  slot: 3,
  game: {
    effect: 'clean',
    firstTier: 2,
    duration: 'duration',
    reward: false,
    sound: 'bonus',
    excludeFast: false,
    maxOwners: 8,
  },
  art: { style: 'clean' },
  text: { name: 'ev.clean', tip: 'ev.tip.clean' },
} as const satisfies Entry<'events'>
