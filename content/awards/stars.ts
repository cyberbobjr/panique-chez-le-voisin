import type { Entry } from '../schema.ts'

export default {
  id: 'stars',
  slot: 30,
  game: { signal: 'stars', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.stars', tip: 'award.tip.stars' },
} as const satisfies Entry<'awards'>
