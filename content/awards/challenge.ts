import type { Entry } from '../schema.ts'

export default {
  id: 'challenge',
  slot: 7,
  game: { signal: 'challenge', threshold: 3, scope: 'profile' },
  art: {},
  text: { name: 'award.challenge', tip: 'award.tip.challenge' },
} as const satisfies Entry<'awards'>
