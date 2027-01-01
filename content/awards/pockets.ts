import type { Entry } from '../schema.ts'

export default {
  id: 'pockets',
  slot: 31,
  game: { signal: 'pockets', threshold: 3, scope: 'house' },
  art: {},
  text: { name: 'award.pockets', tip: 'award.tip.pockets' },
} as const satisfies Entry<'awards'>
