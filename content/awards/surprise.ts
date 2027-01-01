import type { Entry } from '../schema.ts'

export default {
  id: 'surprise',
  slot: 34,
  game: { signal: 'surprise', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.surprise', tip: 'award.tip.surprise' },
} as const satisfies Entry<'awards'>
