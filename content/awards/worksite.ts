import type { Entry } from '../schema.ts'

export default {
  id: 'worksite',
  slot: 16,
  game: { signal: 'worksite', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.worksite', tip: 'award.tip.worksite' },
} as const satisfies Entry<'awards'>
