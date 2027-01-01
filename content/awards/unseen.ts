import type { Entry } from '../schema.ts'

export default {
  id: 'unseen',
  slot: 15,
  game: { signal: 'unseen', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.unseen', tip: 'award.tip.unseen' },
} as const satisfies Entry<'awards'>
