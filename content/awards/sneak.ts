import type { Entry } from '../schema.ts'

export default {
  id: 'sneak',
  slot: 8,
  game: { signal: 'hides', threshold: 2, scope: 'feat' },
  art: {},
  text: { name: 'award.sneak', tip: 'award.tip.sneak' },
} as const satisfies Entry<'awards'>
