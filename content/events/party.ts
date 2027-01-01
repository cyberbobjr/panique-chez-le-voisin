import type { Entry } from '../schema.ts'

export default {
  id: 'party',
  slot: 4,
  game: {
    effect: 'party',
    firstTier: 1,
    duration: 'duration',
    reward: true,
    sound: 'pop',
    excludeFast: false,
    maxOwners: 8,
  },
  art: { style: 'party' },
  text: { name: 'ev.party', tip: 'ev.tip.party' },
} as const satisfies Entry<'events'>
