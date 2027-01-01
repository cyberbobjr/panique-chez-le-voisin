import type { Entry } from '../schema.ts'

export default {
  id: 'armor',
  slot: 24,
  game: { signal: 'armor', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.armor', tip: 'award.tip.armor' },
} as const satisfies Entry<'awards'>
