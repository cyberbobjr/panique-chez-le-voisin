import type { Entry } from '../schema.ts'

export default {
  id: 'escape',
  slot: 9,
  game: { signal: 'escapes', threshold: 1, scope: 'feat' },
  art: {},
  text: { name: 'award.escape', tip: 'award.tip.escape' },
} as const satisfies Entry<'awards'>
