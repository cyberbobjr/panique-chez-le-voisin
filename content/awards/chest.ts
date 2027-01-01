import type { Entry } from '../schema.ts'

export default {
  id: 'chest',
  slot: 4,
  game: { signal: 'chest', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.chest', tip: 'award.tip.chest' },
} as const satisfies Entry<'awards'>
