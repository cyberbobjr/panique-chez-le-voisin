import type { Entry } from '../schema.ts'

export default {
  id: 'rain',
  slot: 1,
  game: {
    effect: 'rain',
    firstTier: 1,
    duration: 15,
    reward: true,
    sound: 'bonus',
    excludeFast: false,
    maxOwners: 8,
  },
  art: { style: 'rain' },
  text: { name: 'ev.rain', tip: 'ev.tip.rain' },
} as const satisfies Entry<'events'>
