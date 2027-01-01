import type { Entry } from '../schema.ts'

export default {
  id: 'dog',
  slot: 2,
  game: {
    effect: 'dog',
    firstTier: 3,
    duration: 'duration',
    reward: false,
    sound: 'bonus',
    excludeFast: true,
    maxOwners: 2,
  },
  art: { style: 'dog' },
  text: { name: 'ev.dog', tip: 'ev.tip.dog' },
} as const satisfies Entry<'events'>
