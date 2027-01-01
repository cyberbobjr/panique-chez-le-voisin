import type { Entry } from '../schema.ts'

export default {
  id: 'tiptoe',
  slot: 12,
  game: { signal: 'tiptoe', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.tiptoe', tip: 'award.tip.tiptoe' },
} as const satisfies Entry<'awards'>
