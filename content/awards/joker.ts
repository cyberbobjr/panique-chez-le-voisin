import type { Entry } from '../schema.ts'

export default {
  id: 'joker',
  slot: 10,
  game: { signal: 'tricks', threshold: 3, scope: 'feat' },
  art: {},
  text: { name: 'award.joker', tip: 'award.tip.joker' },
} as const satisfies Entry<'awards'>
