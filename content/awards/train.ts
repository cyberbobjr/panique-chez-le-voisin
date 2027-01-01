import type { Entry } from '../schema.ts'

export default {
  id: 'train',
  slot: 28,
  game: { signal: 'train', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.train', tip: 'award.tip.train' },
} as const satisfies Entry<'awards'>
