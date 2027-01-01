import type { Entry } from '../schema.ts'

export default {
  id: 'chocolate',
  slot: 26,
  game: { signal: 'chocolate', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.chocolate', tip: 'award.tip.chocolate' },
} as const satisfies Entry<'awards'>
