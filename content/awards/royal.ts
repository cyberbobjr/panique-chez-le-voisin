import type { Entry } from '../schema.ts'

export default {
  id: 'royal',
  slot: 23,
  game: { signal: 'royal', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.royal', tip: 'award.tip.royal' },
} as const satisfies Entry<'awards'>
