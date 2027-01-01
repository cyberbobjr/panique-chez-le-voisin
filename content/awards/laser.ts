import type { Entry } from '../schema.ts'

export default {
  id: 'laser',
  slot: 22,
  game: { signal: 'laser', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.laser', tip: 'award.tip.laser' },
} as const satisfies Entry<'awards'>
