import type { Entry } from '../schema.ts'

export default {
  id: 'secret',
  slot: 11,
  game: { signal: 'treasures', threshold: 1, scope: 'feat' },
  art: {},
  text: { name: 'award.secret', tip: 'award.tip.secret' },
} as const satisfies Entry<'awards'>
