import type { Entry } from '../schema.ts'

export default {
  id: 'jump',
  slot: 29,
  game: { signal: 'jump', threshold: 1, scope: 'house' },
  art: {},
  text: { name: 'award.jump', tip: 'award.tip.jump' },
} as const satisfies Entry<'awards'>
