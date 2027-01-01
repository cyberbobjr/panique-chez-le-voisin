import type { Entry } from '../schema.ts'

export default {
  id: 'flour',
  slot: 27,
  game: { signal: 'flour', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.flour', tip: 'award.tip.flour' },
} as const satisfies Entry<'awards'>
