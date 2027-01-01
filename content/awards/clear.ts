import type { Entry } from '../schema.ts'

export default {
  id: 'clear',
  slot: 6,
  game: { signal: 'clear', threshold: 1, scope: 'profile' },
  art: {},
  text: { name: 'award.clear', tip: 'award.tip.clear' },
} as const satisfies Entry<'awards'>
