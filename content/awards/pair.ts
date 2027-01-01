import type { Entry } from '../schema.ts'

export default {
  id: 'pair',
  slot: 19,
  game: { signal: 'pair', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.pair', tip: 'award.tip.pair' },
} as const satisfies Entry<'awards'>
